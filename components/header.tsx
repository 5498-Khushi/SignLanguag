import { Hand } from "lucide-react"

export function Header({ usingModel }: { usingModel: boolean }) {
  return (
    <header className="flex items-center justify-between border-b border-border px-4 py-4 sm:px-6">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Hand className="size-5" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-lg font-semibold leading-tight tracking-tight text-foreground">
            SignSpeak
          </h1>
          <p className="text-xs text-muted-foreground">Real-time sign → text → speech</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
          {usingModel ? "Trained model" : "Mock pipeline"}
        </span>
      </div>
    </header>
  )
}
