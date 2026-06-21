# Trained model (optional)

SignSpeak ships with a **heuristic mock classifier** so it works immediately
without any model files. To upgrade to a trained neural network, drop a
TensorFlow.js model here.

## Expected files

```
public/models/
  model.json          <- the model topology + weights manifest
  group1-shard1of1.bin <- weight shards referenced by model.json
```

The app fetches `/models/model.json` on startup. If it exists, the trained
model is used automatically — **no code changes required**. If it is missing,
the mock pipeline is used instead.

## Expected model signature

- **Input:** a single tensor of shape `[1, 63]` — the 21 hand landmarks as
  `[x, y, z]` triplets, each translated relative to the wrist (landmark 0).
  See `toFeatureVector()` in `lib/classifier.ts`.
- **Output:** a softmax tensor of shape `[1, 5]` over the labels, in this
  exact order:

  ```
  ["HELLO", "YES", "NO", "THANK YOU", "HELP"]
  ```

## Converting a Keras / TF model

```bash
pip install tensorflowjs
tensorflowjs_converter \
  --input_format=keras \
  path/to/model.h5 \
  public/models
```
