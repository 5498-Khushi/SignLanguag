"use client"

import { Trash2, History as HistoryIcon, Volume2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { HistoryEntry } from "@/types"
import { speak } from "@/lib/speech"

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
}

export function TranslationHistory({
  history,
  onClear,
}: {
  history: HistoryEntry[]
  onClear: () => void
}) {
  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HistoryIcon className="size-4 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-foreground">Translation history</h2>
          {history.length > 0 && (
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs tabular-nums text-muted-foreground">
              {history.length}
            </span>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          disabled={history.length === 0}
          className="text-muted-foreground"
        >
          <Trash2 className="size-4" aria-hidden="true" />
          Clear
        </Button>
      </div>

      {history.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Recognized signs will appear here.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {history.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                onClick={() => speak(entry.label)}
                className="group flex items-center gap-2 rounded-lg border border-border bg-background/50 px-3 py-2 text-left transition-colors hover:border-primary/50 hover:bg-accent"
                aria-label={`Replay ${entry.label}`}
              >
                <Volume2
                  className="size-3.5 text-muted-foreground transition-colors group-hover:text-primary"
                  aria-hidden="true"
                />
                <span className="text-sm font-medium text-foreground">{entry.label}</span>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {formatTime(entry.timestamp)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
