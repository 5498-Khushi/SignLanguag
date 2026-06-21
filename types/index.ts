/**
 * Shared types for the SignSpeak recognition pipeline.
 */

/** A single normalized hand landmark as produced by MediaPipe Hands (values 0..1). */
export interface Landmark {
  x: number
  y: number
  z: number
}

/** The set of signs the MVP can recognize. */
export type SignLabel = "HELLO" | "YES" | "NO" | "THANK YOU" | "HELP"

/** A confidence-scored prediction returned by the classifier. */
export interface Prediction {
  label: SignLabel
  confidence: number
  /** Probability for every known sign, keyed by label. */
  probabilities: Record<SignLabel, number>
}

/** High-level status of the recognition engine, used to drive UI states. */
export type EngineStatus =
  | "idle" // camera not started
  | "loading-model" // MediaPipe / classifier loading
  | "requesting-camera" // waiting on getUserMedia
  | "permission-denied" // user blocked the camera
  | "no-hand" // running, but no hand in frame
  | "detecting" // running, hand detected, predicting
  | "error" // unrecoverable error

/** A committed recognition added to the translation history. */
export interface HistoryEntry {
  id: string
  label: SignLabel
  confidence: number
  timestamp: number
}
