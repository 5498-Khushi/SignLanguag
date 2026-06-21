"use client"

import type { RefObject } from "react"
import { CameraOff, Loader2, VideoOff, Hand } from "lucide-react"
import type { EngineStatus } from "@/types"

interface CameraViewProps {
  videoRef: RefObject<HTMLVideoElement | null>
  canvasRef: RefObject<HTMLCanvasElement | null>
  status: EngineStatus
  fps: number
  isActive: boolean
}

function StatusOverlay({ status }: { status: EngineStatus }) {
  if (status === "loading-model") {
    return (
      <Overlay>
        <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
        <p className="font-medium">Loading recognition model…</p>
        <p className="text-sm text-muted-foreground">Downloading MediaPipe Hands</p>
      </Overlay>
    )
  }
  if (status === "requesting-camera") {
    return (
      <Overlay>
        <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
        <p className="font-medium">Waiting for camera permission…</p>
        <p className="text-sm text-muted-foreground">Allow access to start translating</p>
      </Overlay>
    )
  }
  if (status === "permission-denied") {
    return (
      <Overlay>
        <CameraOff className="size-8 text-destructive" aria-hidden="true" />
        <p className="font-medium">Camera access denied</p>
        <p className="max-w-xs text-sm text-muted-foreground">
          Enable camera permission in your browser settings, then start the camera again.
        </p>
      </Overlay>
    )
  }
  if (status === "error") {
    return (
      <Overlay>
        <VideoOff className="size-8 text-destructive" aria-hidden="true" />
        <p className="font-medium">Something went wrong</p>
        <p className="text-sm text-muted-foreground">Could not start the camera or model.</p>
      </Overlay>
    )
  }
  if (status === "idle") {
    return (
      <Overlay>
        <Hand className="size-8 text-primary" aria-hidden="true" />
        <p className="font-medium">Camera is off</p>
        <p className="text-sm text-muted-foreground">Start the camera to begin recognition.</p>
      </Overlay>
    )
  }
  return null
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background/80 px-6 text-center backdrop-blur-sm">
      {children}
    </div>
  )
}

export function CameraView({ videoRef, canvasRef, status, fps, isActive }: CameraViewProps) {
  const noHand = isActive && status === "no-hand"

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-card">
      {/* Mirrored so the user sees a natural reflection. */}
      <video
        ref={videoRef}
        playsInline
        muted
        className="absolute inset-0 size-full -scale-x-100 object-cover"
      />
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 size-full -scale-x-100 object-cover"
      />

      <StatusOverlay status={status} />

      {/* Live indicators */}
      {isActive && status !== "permission-denied" && status !== "error" && (
        <div className="absolute left-3 top-3 z-20 flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-background/70 px-2.5 py-1 text-xs font-medium backdrop-blur-sm">
            <span className="size-1.5 animate-pulse rounded-full bg-destructive" aria-hidden="true" />
            LIVE
          </span>
          <span className="rounded-full bg-background/70 px-2.5 py-1 text-xs font-medium tabular-nums backdrop-blur-sm">
            {fps} FPS
          </span>
        </div>
      )}

      {noHand && (
        <div className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2">
          <span className="rounded-full bg-background/70 px-3 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm">
            No hand detected — show your hand to the camera
          </span>
        </div>
      )}
    </div>
  )
}
