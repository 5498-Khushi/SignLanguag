import type { Landmark, Prediction, SignLabel } from "@/types"
import { SIGN_LABELS, SIGN_TEMPLATES } from "@/lib/signs"
import { distance2D } from "@/lib/landmarks"

/**
 * SignSpeak classifier.
 *
 * The classifier is intentionally pluggable:
 *
 *  1. If a trained TensorFlow.js model exists at `/models/model.json`, it is
 *     loaded lazily and used for inference. The model is expected to take a
 *     63-value feature vector (21 landmarks x [x, y, z], wrist-normalized)
 *     and output a softmax over SIGN_LABELS.
 *
 *  2. If no model is present (the default for this MVP), a deterministic
 *     heuristic "mock" classifier based on finger geometry is used so the app
 *     is fully functional out of the box.
 *
 * Drop a trained model into `public/models/` and the upgrade is automatic —
 * no code changes required.
 */

const MODEL_URL = "/models/model.json"

// Landmark indices grouped per finger: [mcp, pip, tip] (thumb uses [cmc, ip, tip]).
const FINGERS: { name: string; mcp: number; pip: number; tip: number }[] = [
  { name: "thumb", mcp: 2, pip: 3, tip: 4 },
  { name: "index", mcp: 5, pip: 6, tip: 8 },
  { name: "middle", mcp: 9, pip: 10, tip: 12 },
  { name: "ring", mcp: 13, pip: 14, tip: 16 },
  { name: "pinky", mcp: 17, pip: 18, tip: 20 },
]

/**
 * Returns a continuous "extension" value in [0, 1] for each finger.
 * 1 = fully extended, 0 = fully curled. Computed from the ratio of the
 * tip-to-wrist distance vs the pip-to-wrist distance, which is robust to
 * the hand's overall orientation and scale.
 */
function fingerExtensions(landmarks: Landmark[]): number[] {
  const wrist = landmarks[0]
  return FINGERS.map(({ pip, tip }) => {
    const tipDist = distance2D(landmarks[tip], wrist)
    const pipDist = distance2D(landmarks[pip], wrist)
    if (pipDist === 0) return 0
    const ratio = tipDist / pipDist
    // Map ratio ~1.0 (curled) .. ~1.4 (extended) into a smooth 0..1 range.
    const value = (ratio - 1.05) / 0.35
    return Math.max(0, Math.min(1, value))
  })
}

/** Heuristic, model-free prediction based on finger-state templates. */
function heuristicPredict(landmarks: Landmark[]): Prediction {
  const ext = fingerExtensions(landmarks)

  const probabilities = {} as Record<SignLabel, number>
  let best: SignLabel = SIGN_LABELS[0]
  let bestScore = -1

  for (const label of SIGN_LABELS) {
    const template = SIGN_TEMPLATES[label]
    // Agreement = how well the continuous extensions match the boolean template.
    let agreement = 0
    for (let i = 0; i < 5; i++) {
      const target = template[i] ? 1 : 0
      agreement += 1 - Math.abs(target - ext[i])
    }
    const score = agreement / 5
    probabilities[label] = score
    if (score > bestScore) {
      bestScore = score
      best = label
    }
  }

  // Sharpen scores into a softmax-like distribution so a clean match
  // produces a high, decisive confidence.
  const temperature = 12
  let sum = 0
  for (const label of SIGN_LABELS) {
    const sharpened = Math.exp(probabilities[label] * temperature)
    probabilities[label] = sharpened
    sum += sharpened
  }
  for (const label of SIGN_LABELS) {
    probabilities[label] = probabilities[label] / sum
  }

  return {
    label: best,
    confidence: probabilities[best],
    probabilities,
  }
}

/** Builds the 63-value wrist-normalized feature vector for the TF.js model. */
function toFeatureVector(landmarks: Landmark[]): number[] {
  const wrist = landmarks[0]
  const features: number[] = []
  for (const lm of landmarks) {
    features.push(lm.x - wrist.x, lm.y - wrist.y, lm.z - wrist.z)
  }
  return features
}

export interface SignClassifier {
  /** True when a trained TF.js model is backing predictions. */
  readonly usingModel: boolean
  predict(landmarks: Landmark[]): Prediction
  dispose(): void
}

/**
 * Creates the classifier, attempting to load a trained model first and
 * gracefully falling back to the heuristic pipeline.
 */
export async function createClassifier(): Promise<SignClassifier> {
  // Attempt to lazily load a trained TensorFlow.js model. We import tfjs
  // dynamically so it is only pulled in when a model is actually present.
  try {
    const head = await fetch(MODEL_URL, { method: "HEAD" })
    if (head.ok) {
      const tf = await import("@tensorflow/tfjs")
      const model = await tf.loadLayersModel(MODEL_URL)

      return {
        usingModel: true,
        predict(landmarks: Landmark[]): Prediction {
          const input = tf.tensor2d([toFeatureVector(landmarks)])
          const output = model.predict(input) as import("@tensorflow/tfjs").Tensor
          const data = output.dataSync()
          input.dispose()
          output.dispose()

          const probabilities = {} as Record<SignLabel, number>
          let best: SignLabel = SIGN_LABELS[0]
          let bestScore = -1
          SIGN_LABELS.forEach((label, i) => {
            const score = data[i] ?? 0
            probabilities[label] = score
            if (score > bestScore) {
              bestScore = score
              best = label
            }
          })

          return { label: best, confidence: bestScore, probabilities }
        },
        dispose() {
          model.dispose()
        },
      }
    }
  } catch {
    // Ignore and fall through to the heuristic classifier.
  }

  return {
    usingModel: false,
    predict: heuristicPredict,
    dispose() {},
  }
}
