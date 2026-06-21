"use client"

import { useRef, useState } from "react"
import { Header } from "@/components/header"
import { CameraView } from "@/components/camera-view"
import { RecognitionPanel } from "@/components/recognition-panel"
import { TranslationHistory } from "@/components/translation-history"
import { useSignRecognition } from "@/hooks/use-sign-recognition"

export function SignSpeakApp() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [speechEnabled, setSpeechEnabled] = useState(true)

  const {
    status,
    prediction,
    history,
    usingModel,
    fps,
    isActive,
    start,
    stop,
    clearHistory,
  } = useSignRecognition({ videoRef, canvasRef, speechEnabled })

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <Header usingModel={usingModel} />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
        <div className="grid flex-1 gap-5 lg:grid-cols-[1.6fr_1fr]">
          <CameraView
            videoRef={videoRef}
            canvasRef={canvasRef}
            status={status}
            fps={fps}
            isActive={isActive}
          />
          <RecognitionPanel
            prediction={prediction}
            status={status}
            isActive={isActive}
            speechEnabled={speechEnabled}
            onToggleSpeech={setSpeechEnabled}
            onStart={start}
            onStop={stop}
          />
        </div>

        <TranslationHistory history={history} onClear={clearHistory} />
      </main>
    </div>
  )
}
