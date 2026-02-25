# KittenTTS Web (WIP)

## Run package checks

```bash
cd js
pnpm -r test
pnpm -r build
pnpm -r typecheck
```

## Run demo

```bash
cd js
pnpm demo
```

Then open <http://localhost:5173/demo/index.html>.

## Notes

- The demo imports the local build artifact at `packages/kittentts-web/dist/index.js`.
- `Load Model` fetches artifacts from Hugging Face and populates voices.
- The demo uses eSpeak phonemization via `https://cdn.jsdelivr.net/npm/phonemizer/+esm`.
- If the phonemizer CDN is blocked/unavailable, `phonemizerMode: "espeak"` will fail fast.
- `webgpu` provider is attempted when selected; runtime fallback to `wasm` exists in the library.
