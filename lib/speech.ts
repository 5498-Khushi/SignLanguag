/**
 * Thin wrapper around the browser SpeechSynthesis API.
 * Safe to call on the server (all methods are guarded).
 */

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window
}

/** Speak the given text aloud, cancelling any in-progress utterance. */
export function speak(text: string): void {
  if (!isSpeechSupported()) return
  const synth = window.speechSynthesis
  // Cancel queued speech so recognitions don't stack up and lag behind.
  synth.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.rate = 1
  utterance.pitch = 1
  utterance.volume = 1
  utterance.lang = "en-US"
  synth.speak(utterance)
}
