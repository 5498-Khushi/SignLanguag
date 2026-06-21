import type { SignLabel } from "@/types"

/**
 * Recognition configuration constants.
 *
 * These thresholds implement the recognition rules from the spec:
 *  - only output when confidence >= CONFIDENCE_THRESHOLD
 *  - require STABLE_FRAMES consecutive identical predictions
 */
export const CONFIDENCE_THRESHOLD = 0.9
export const STABLE_FRAMES = 10

/** The ordered list of recognizable signs. Order matters for model output vectors. */
export const SIGN_LABELS: SignLabel[] = ["HELLO", "YES", "NO", "THANK YOU", "HELP"]

/**
 * Finger-state templates used by the heuristic (mock) classifier.
 *
 * Each template is a 5-tuple of booleans describing whether
 * [thumb, index, middle, ring, pinky] are extended.
 *
 * These templates also document the gesture each sign maps to so the
 * app is usable out-of-the-box before a trained model is dropped in.
 */
export const SIGN_TEMPLATES: Record<SignLabel, [boolean, boolean, boolean, boolean, boolean]> = {
  // Open palm (the classic wave) — all fingers extended.
  HELLO: [true, true, true, true, true],
  // Closed fist — no fingers extended.
  YES: [false, false, false, false, false],
  // Index + middle extended (a "two finger" point).
  NO: [false, true, true, false, false],
  // Four fingers extended, thumb tucked (flat hand from the chin).
  "THANK YOU": [false, true, true, true, true],
  // Thumbs up — only the thumb extended.
  HELP: [true, false, false, false, false],
}

/** Human-readable hint describing how to perform each sign. */
export const SIGN_HINTS: Record<SignLabel, string> = {
  HELLO: "Open palm facing the camera",
  YES: "Make a closed fist",
  NO: "Extend index + middle fingers",
  "THANK YOU": "Flat hand, thumb tucked in",
  HELP: "Thumbs up",
}
