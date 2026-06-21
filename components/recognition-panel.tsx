"use client"

import { Play, Square, Volume2, VolumeX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Card } from "@/components/ui/card"
import type { EngineStatus, Prediction } from "@/types"
import { CONFIDENCE_THRESHOLD, SIGN_HINTS, SIGN_LABELS } from "@/lib/signs"
import { cn } from "@/lib/utils"

interface RecognitionPanelProps {
  prediction: Prediction | null
  status: EngineStatus
  isActive: boolean
  speechEnabled: boolean
  onToggleSpeech: (value: boolean) => void
  onStart: () => void
  onStop: () => void
}

export function RecognitionPanel({
  prediction,
  status,
  isActive,
  speechEnabled,
  onToggleSpeech,
  onStart,
  onStop,
}: RecognitionPanelProps) {
  const confidence = prediction?.confidence ?? 0
  const confidencePct = Math.round(confidence * 100)
  const isConfident = confidence >= CONFIDENCE_THRESHOLD
  const showSign = isActive && status === "detecting" && prediction !== null

  return (
    <Card className="flex flex-col gap-5 p-5">
      {/* Current detected sign */}
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-background/50 py-8 text-center">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Detected sign
        </span>
        <span
          className={cn(
            "text-4xl font-bold tracking-tight transition-colors sm:text-5xl",
            showSign && isConfident ? "text-primary" : "text-muted-foreground/40",
          )}
        >
          {showSign ? prediction.label : "—"}
        </span>
        {showSign && (
          <span className="text-xs text-muted-foreground">
            {isConfident ? "Confident" : "Hold steady…"}
          </span>
        )}
      </div>

      {/* Confidence score */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-foreground">Confidence</span>
          <span className="tabular-nums text-muted-foreground">{showSign ? `${confidencePct}%` : "—"}</span>
        </div>
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-secondary"
          role="progressbar"
          aria-valuenow={showSign ? confidencePct : 0}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={cn(
              "h-full rounded-full transition-[width,background-color] duration-150",
              isConfident ? "bg-primary" : "bg-muted-foreground/50",
            )}
            style={{ width: showSign ? `${confidencePct}%` : "0%" }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Commits at ≥ {Math.round(CONFIDENCE_THRESHOLD * 100)}% confidence, held steady.
        </p>
      </div>

      {/* Speak toggle */}
      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-background/50 px-4 py-3">
        <span className="flex items-center gap-2.5 text-sm font-medium">
          {speechEnabled ? (
            <Volume2 className="size-4 text-primary" aria-hidden="true" />
          ) : (
            <VolumeX className="size-4 text-muted-foreground" aria-hidden="true" />
          )}
          Speak translations aloud
        </span>
        <Switch checked={speechEnabled} onCheckedChange={onToggleSpeech} aria-label="Toggle speech" />
      </label>

      {/* Start / Stop */}
      {isActive ? (
        <Button onClick={onStop} variant="destructive" size="lg" className="w-full">
          <Square className="size-4" aria-hidden="true" />
          Stop camera
        </Button>
      ) : (
        <Button onClick={onStart} size="lg" className="w-full">
          <Play className="size-4" aria-hidden="true" />
          Start camera
        </Button>
      )}

      {/* Supported signs cheat-sheet */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Supported signs
        </span>
        <ul className="flex flex-col gap-1.5">
          {SIGN_LABELS.map((label) => (
            <li key={label} className="flex items-center justify-between text-sm">
              <span className="font-medium text-foreground">{label}</span>
              <span className="text-xs text-muted-foreground">{SIGN_HINTS[label]}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}
