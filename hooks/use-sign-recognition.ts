"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { EngineStatus, HistoryEntry, Landmark, Prediction, SignLabel } from "@/types"
import { CONFIDENCE_THRESHOLD, STABLE_FRAMES } from "@/lib/signs"
import { drawLandmarks } from "@/lib/landmarks"
import { createClassifier, type SignClassifier } from "@/lib/classifier"
import { speak } from "@/lib/speech"

// MediaPipe assets served from the official CDN so no model files are bundled.
const WASM_PATH = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm"
const HAND_MODEL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task"

interface UseSignRecognitionOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  speechEnabled: boolean
}

interface UseSignRecognitionResult {
  status: EngineStatus
  prediction: Prediction | null
  history: HistoryEntry[]
  usingModel: boolean
  fps: number
  isActive: boolean
  start: () => void
  stop: () => void
  clearHistory: () => void
}

export function useSignRecognition({
  videoRef,
  canvasRef,
  speechEnabled,
}: UseSignRecognitionOptions): UseSignRecognitionResult {
  const [status, setStatus] = useState<EngineStatus>("idle")
  const [prediction, setPrediction] = useState<Prediction | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [usingModel, setUsingModel] = useState(false)
  const [fps, setFps] = useState(0)
  const [isActive, setIsActive] = useState(false)

  // Refs hold mutable engine state without triggering re-renders.
  const landmarkerRef = useRef<import("@mediapipe/tasks-vision").HandLandmarker | null>(null)
  const classifierRef = useRef<SignClassifier | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const runningRef = useRef(false)

  // Stabilization bookkeeping.
  const stableLabelRef = useRef<SignLabel | null>(null)
  const stableCountRef = useRef(0)
  const lastCommittedRef = useRef<SignLabel | null>(null)

  // Throttling helpers for state updates (perf).
  const lastPredictionRef = useRef<Prediction | null>(null)
  const frameTimesRef = useRef<number[]>([])
  const speechEnabledRef = useRef(speechEnabled)

  useEffect(() => {
    speechEnabledRef.current = speechEnabled
  }, [speechEnabled])

  /** Push a prediction to state only when it changes meaningfully. */
  const maybeUpdatePrediction = useCallback((next: Prediction | null) => {
    const prev = lastPredictionRef.current
    if (next === null) {
      if (prev !== null) {
        lastPredictionRef.current = null
        setPrediction(null)
      }
      return
    }
    if (
      !prev ||
      prev.label !== next.label ||
      Math.abs(prev.confidence - next.confidence) >= 0.02
    ) {
      lastPredictionRef.current = next
      setPrediction(next)
    }
  }, [])

  const commitSign = useCallback((label: SignLabel, confidence: number) => {
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      label,
      confidence,
      timestamp: Date.now(),
    }
    setHistory((prev) => [entry, ...prev].slice(0, 50))
    if (speechEnabledRef.current) {
      speak(label)
    }
  }, [])

  const renderLoop = useCallback(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    const landmarker = landmarkerRef.current
    const classifier = classifierRef.current

    if (!runningRef.current || !video || !canvas || !landmarker || !classifier) {
      return
    }

    if (video.readyState < 2) {
      rafRef.current = requestAnimationFrame(renderLoop)
      return
    }

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
    }

    const now = performance.now()
    const results = landmarker.detectForVideo(video, now)

    // FPS measurement (sampled, updated ~1x/sec).
    const times = frameTimesRef.current
    times.push(now)
    while (times.length > 0 && times[0] <= now - 1000) times.shift()

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    const hands = results.landmarks
    if (hands && hands.length > 0) {
      const landmarks = hands[0] as Landmark[]
      drawLandmarks(ctx, landmarks, canvas.width, canvas.height, "#34d8d8", "#ffffff")

      const result = classifier.predict(landmarks)
      maybeUpdatePrediction(result)
      setStatus("detecting")

      // Stabilization: same label for STABLE_FRAMES consecutive frames
      // above the confidence threshold before committing.
      if (result.confidence >= CONFIDENCE_THRESHOLD) {
        if (stableLabelRef.current === result.label) {
          stableCountRef.current += 1
        } else {
          stableLabelRef.current = result.label
          stableCountRef.current = 1
        }

        if (
          stableCountRef.current === STABLE_FRAMES &&
          lastCommittedRef.current !== result.label
        ) {
          lastCommittedRef.current = result.label
          commitSign(result.label, result.confidence)
        }
      } else {
        stableLabelRef.current = null
        stableCountRef.current = 0
      }
    } else {
      // No hand: reset stabilization and allow the next sign to re-commit.
      stableLabelRef.current = null
      stableCountRef.current = 0
      lastCommittedRef.current = null
      maybeUpdatePrediction(null)
      setStatus("no-hand")
    }

    setFps(times.length)
    rafRef.current = requestAnimationFrame(renderLoop)
  }, [videoRef, canvasRef, maybeUpdatePrediction, commitSign])

  const start = useCallback(async () => {
    if (runningRef.current) return
    setIsActive(true)

    try {
      // 1. Load MediaPipe + classifier (lazy).
      if (!landmarkerRef.current) {
        setStatus("loading-model")
        const vision = await import("@mediapipe/tasks-vision")
        const fileset = await vision.FilesetResolver.forVisionTasks(WASM_PATH)
        landmarkerRef.current = await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: HAND_MODEL, delegate: "GPU" },
          runningMode: "VIDEO",
          numHands: 1,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        })
      }
      if (!classifierRef.current) {
        classifierRef.current = await createClassifier()
        setUsingModel(classifierRef.current.usingModel)
      }

      // 2. Request the webcam.
      setStatus("requesting-camera")
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
        audio: false,
      })
      streamRef.current = stream

      const video = videoRef.current
      if (!video) return
      video.srcObject = stream
      await video.play()

      // 3. Start the detection loop.
      runningRef.current = true
      setStatus("detecting")
      rafRef.current = requestAnimationFrame(renderLoop)
    } catch (err) {
      console.log("[v0] camera/model start error:", (err as Error)?.name, (err as Error)?.message)
      if ((err as Error)?.name === "NotAllowedError" || (err as Error)?.name === "SecurityError") {
        setStatus("permission-denied")
      } else {
        setStatus("error")
      }
      setIsActive(false)
      runningRef.current = false
    }
  }, [videoRef, renderLoop])

  const stop = useCallback(() => {
    runningRef.current = false
    setIsActive(false)
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    const video = videoRef.current
    if (video) video.srcObject = null
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)

    stableLabelRef.current = null
    stableCountRef.current = 0
    lastCommittedRef.current = null
    lastPredictionRef.current = null
    setPrediction(null)
    setFps(0)
    setStatus("idle")
  }, [videoRef, canvasRef])

  const clearHistory = useCallback(() => setHistory([]), [])

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      runningRef.current = false
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      streamRef.current?.getTracks().forEach((track) => track.stop())
      classifierRef.current?.dispose()
      landmarkerRef.current?.close()
    }
  }, [])

  return {
    status,
    prediction,
    history,
    usingModel,
    fps,
    isActive,
    start,
    stop,
    clearHistory,
  }
}
