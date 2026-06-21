# SignSpeak

Real-time **Sign Language → Text → Speech** web app. Point your webcam at your
hand and SignSpeak recognizes signs live, displays the text, and speaks it
aloud — entirely in the browser. No video upload, no recording, no backend.

## Features

- 🎥 **Live webcam only** — continuous detection, no uploads or recordings
- ✋ **MediaPipe Hands** — 21 hand landmarks tracked in real time
- 🧠 **TensorFlow.js classifier** — pluggable; ships with a working mock pipeline
- 🔊 **Speech output** — browser `SpeechSynthesis` reads recognitions aloud
- 🎯 **Stabilized output** — only commits at ≥ 90% confidence held for 10 frames
- 📝 **Translation history** — replay any recognized sign
- ⚡ **Client-side inference** — runs targeting 30 FPS, fully offline-capable

## Recognized signs (MVP)

| Sign      | Gesture                          |
| --------- | -------------------------------- |
| HELLO     | Open palm facing the camera      |
| YES       | Closed fist                      |
| NO        | Index + middle fingers extended  |
| THANK YOU | Flat hand, thumb tucked in       |
| HELP      | Thumbs up                        |

This is an MVP — it intentionally recognizes only these five signs, not full
sign language.

## Tech stack

- **Next.js (App Router)** + **TypeScript**
- **Tailwind CSS**
- **MediaPipe Hands** (`@mediapipe/tasks-vision`)
- **TensorFlow.js** (`@tensorflow/tfjs`)
- **Browser SpeechSynthesis API**

## Recognition pipeline

```
Webcam → MediaPipe Hands → 21 landmarks → TF.js classifier
       → stabilization (≥0.90, 10 frames) → text → speech
```

## Getting started

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000, click **Start camera**, allow webcam access, and
start signing. The first run downloads the MediaPipe Hands model from the CDN.

> Camera access requires a secure context. `localhost` and any HTTPS
> deployment (e.g. Vercel) work out of the box.

## Project structure

```
app/                  Next.js routes + layout
components/           UI components (camera, panel, history, header)
components/ui/         shadcn/ui primitives
hooks/                useSignRecognition — the engine
lib/                  classifier, landmarks, signs config, speech
public/models/        drop a trained TF.js model here (optional)
types/                shared TypeScript types
```

## Using a trained model

The app works immediately with a heuristic mock classifier. To use a real
trained model, drop a TensorFlow.js model into `public/models/`. The app
detects and uses it automatically. See `public/models/README.md` for the
expected input/output signature and conversion instructions.

## Deploying to Vercel

1. Push this repo to GitHub.
2. Import the project at [vercel.com/new](https://vercel.com/new).
3. Keep the defaults (Framework: **Next.js**) and click **Deploy**.

No environment variables or backend services are required. Because everything
runs client-side over HTTPS, the webcam works on the deployed URL automatically.

You can also deploy from the CLI:

```bash
npm i -g vercel
vercel
```
