# Browser JS TTS Plan (KittenTTS)

## Progress Update (2026-02-25)
- Started implementation in-repo under `js/`.
- Completed:
  - Workspace scaffold: `js/package.json`, `js/pnpm-workspace.yaml`, `js/tsconfig.base.json`
  - Package scaffold: `js/packages/kittentts-web` with TypeScript/Vitest/tsup configs
  - Initial source modules matching planned layout:
    - `index.ts`, `model-loader.ts`, `inference.ts`, `preprocess.ts`, `phonemizer.ts`, `tokenizer.ts`, `voices.ts`, `wav.ts`, `audio.ts`, `types.ts`
  - Starter tests added:
    - `test/tokenizer.test.ts`, `test/preprocess.test.ts`, `test/wav.test.ts`
  - Runtime NPZ/NPY parser (`src/npz.ts`) wired to load `voices.npz`.
  - `KittenTTSWeb.create()` initializes ONNX session from downloaded model bytes and stores parsed voices/speed priors.
  - `getVoices()` reflects loaded voices from aliases + archive contents.
  - Robust model fetching with optional browser `Cache` and retry support (`retryCount`).
  - Explicit phonemizer mode option (`phonemizerMode`) with current grapheme fallback path.
  - Added eSpeak-WASM phonemizer path with configurable runtime module URL/language.
  - Added `modelBaseUrl` support so models can be loaded from local static assets (no runtime HF dependency after bootstrap).
  - Added local asset bootstrap script: `pnpm init:models` (`scripts/init-models.mjs`)
    - downloads model artifacts into `demo/assets/models/*`
    - creates local phonemizer wrapper in `demo/assets/vendor/phonemizer-local.js`
  - Added local `phonemizer` dependency in `@kittentts/web` for offline/local eSpeak runtime module loading.
  - Demo-ready helper export `wavBlobFromPcm`.
  - Demo app scaffold under `js/demo`:
    - `index.html`, `main.js`, `style.css`, `package.json`
    - includes model selector (`nano int8`/`nano fp32`), provider selector (`wasm`/`webgpu`), voice selector, speed control, generate/play/download flow, and status/error display.
  - Validation checks passing in `js/`:
    - `pnpm -r test`
    - `pnpm -r build`
    - `pnpm -r typecheck`

### Phase Status Snapshot
- Phase 1: Completed
- Phase 2: Completed
- Phase 3: In progress (eSpeak WASM path integrated; broader Python parity checks still pending)
- Phase 4: Completed
- Phase 5: Completed
- Phase 6: Completed
- Phase 7: Not started

## Objective
Build a browser-first JavaScript library that converts arbitrary text into an audio clip (PCM/WAV), and expose a simple API that can be imported into an HTML demo page for:
- Play audio in browser
- Download generated audio as `.wav`

No streaming support is required in V1.

## Scope
- In scope:
  - Fully client-side inference in browser
  - Text preprocessing, phonemization, tokenization, ONNX inference, waveform postprocessing
  - WAV encoding + playback/download helpers
  - Minimal demo page
- Out of scope (V1):
  - Real-time streaming playback
  - Fine-grained prosody controls
  - Multi-language support (start with English only)

## Constraints From Current Python Code
- Model and voice data are downloaded from Hugging Face (`config.json`, `model_file`, `voices`) at runtime.
- Inference is a single ONNX graph that outputs waveform directly (no separate vocoder file in repo).
- Input pipeline is:
  1. Optional text cleanup
  2. Sentence chunking
  3. Phonemization (eSpeak backend)
  4. Symbol-to-id mapping (`TextCleaner`)
  5. Add start/end tokens
  6. ONNX run per chunk, trim tail, concatenate

## Target JS API (V1)
```ts
type GenerateOptions = {
  voice?: string;          // default: "Jasper"
  speed?: number;          // default: 1.0
  cleanText?: boolean;     // default: true
  format?: "f32" | "wav";  // default: "f32"
};

class KittenTTSWeb {
  static async create(opts?: {
    modelRepo?: string;    // default: "KittenML/kitten-tts-nano-0.8-int8"
    modelBaseUrl?: string; // optional local asset base URL (config/model/voices)
    cache?: Cache;         // optional browser Cache API wrapper
    executionProvider?: "webgpu" | "wasm";
    retryCount?: number;   // optional fetch retry count
    phonemizerMode?: "auto" | "grapheme" | "espeak";
    phonemizerLanguage?: string;
    phonemizerModuleUrl?: string;
  }): Promise<KittenTTSWeb>;

  getVoices(): string[];
  async generate(text: string, opts?: GenerateOptions): Promise<Float32Array>;
  async generateWav(text: string, opts?: GenerateOptions): Promise<Blob>;
}

function playAudioPcm(samples: Float32Array, sampleRate?: number): Promise<void>;
function downloadWav(wavBlob: Blob, filename?: string): void;
function wavBlobFromPcm(samples: Float32Array, sampleRate?: number): Blob;
```

## Proposed Repo Layout
```text
/js
  /packages/kittentts-web
    /src
      index.ts
      model-loader.ts
      inference.ts
      preprocess.ts
      phonemizer.ts
      tokenizer.ts
      voices.ts
      wav.ts
      audio.ts
      types.ts
    /test
      tokenizer.test.ts
      preprocess.test.ts
      wav.test.ts
      integration.test.ts
    package.json
    tsconfig.json
    vite.config.ts
  /demo
    index.html
    main.js
    style.css
    package.json
```

## Implementation Phases

### Phase 0: Verify Browser Feasibility (1 day)
- Tasks:
  - Confirm model artifact names from HF `config.json` for target repo(s).
  - Check ONNX Runtime Web compatibility with selected model (start with `nano` int8, keep `nano fp32` fallback).
  - Capture baseline generation time in Chrome on current machine.
- Deliverable:
  - `docs/feasibility.md` with pass/fail and measured latency for a short sample.
- Exit criteria:
  - At least one model runs in browser and returns plausible waveform output.

### Phase 1: Project Bootstrap (0.5 day)
- Tasks:
  - Initialize `js/packages/kittentts-web` with TypeScript + build tooling (Vite or tsup).
  - Add `onnxruntime-web`.
  - Set up lint + test runner (Vitest).
- Deliverable:
  - Buildable npm package skeleton and test harness.
- Exit criteria:
  - `pnpm test` and `pnpm build` both pass.

### Phase 2: Model + Voice Asset Loader (1 day)
- Tasks:
  - Implement `model-loader.ts`:
    - Fetch HF `config.json`
    - Resolve model/voice URLs
    - Download and cache artifacts
  - Parse voice embeddings (`voices.npz`) in browser:
    - Preferred: convert NPZ once to compact JSON/bin during build/release
    - Fallback: runtime NPZ parser in JS
- Deliverable:
  - `KittenTTSWeb.create()` loads session + voice tables reliably.
- Exit criteria:
  - Can instantiate library and list voices without errors.

### Phase 3: Input Pipeline Port (2 days)
- Tasks:
  - Port `chunk_text` behavior and punctuation normalization.
  - Port minimal `TextPreprocessor` behavior needed for V1.
  - Implement phonemizer:
    - Preferred: eSpeak NG WASM package
    - Fallback: lightweight grapheme mode behind explicit option
  - Port `TextCleaner` symbol map + start/end token handling.
- Deliverable:
  - Deterministic text->token pipeline in JS.
- Exit criteria:
  - Pipeline unit tests pass and match Python behavior for fixture phrases.

### Phase 4: Inference + Waveform Assembly (1 day)
- Tasks:
  - Build ONNX inputs (`input_ids`, `style`, `speed`).
  - Run inference per chunk.
  - Apply trim rule and concatenate output chunks.
- Deliverable:
  - `generate()` returns playable `Float32Array`.
- Exit criteria:
  - End-to-end generation works for short and long text.

### Phase 5: WAV + Playback/Download Utilities (0.5 day)
- Tasks:
  - Implement PCM->WAV encoder (`16-bit PCM` WAV).
  - Implement browser audio playback helper via `AudioContext`.
  - Implement download helper (Object URL + anchor click).
- Deliverable:
  - `generateWav()`, `playAudioPcm()`, `downloadWav()`.
- Exit criteria:
  - User can click play and download in local demo.

### Phase 6: HTML Demo App (0.5 day)
- Tasks:
  - Build simple UI: text area, voice select, speed slider, generate, play, download.
  - Add loading/progress/error states.
  - Add model selection dropdown (`nano int8`/`nano fp32`).
- Deliverable:
  - `js/demo` runnable page importing local library package.
- Exit criteria:
  - Manual demo flow works start-to-finish in Chrome.

### Phase 7: Hardening + Cross-Browser (1.5 days)
- Tasks:
  - Chrome, Edge, Firefox, Safari smoke tests.
  - Graceful fallback for execution provider (`webgpu` -> `wasm`).
  - Improve cache handling and retries.
  - Document known limitations and performance expectations.
- Deliverable:
  - `README-web.md` + compatibility matrix.
- Exit criteria:
  - No critical failures on target browsers for short clips.

## Acceptance Criteria (Definition of Done)
- Library can be imported by a plain HTML/TS demo page.
- Given arbitrary input text (including punctuation and numbers), it generates a waveform clip client-side.
- Demo supports:
  - Play generated clip in browser
  - Download clip as WAV
- At least one supported model works without server-side inference.
- Errors are user-facing and actionable (model fetch, phonemizer init, inference failure).

## Risks and Mitigations
- Risk: `nano int8` instability (noted in current README).
  - Mitigation: expose `nano fp32` fallback and default-switch on repeated failures.
- Risk: Browser NPZ parsing complexity/perf.
  - Mitigation: pre-convert voices file into browser-friendly binary in release assets.
- Risk: eSpeak WASM size/startup delay.
  - Mitigation: lazy-load phonemizer and cache init promise.
- Risk: Safari/WebGPU variability.
  - Mitigation: default to WASM where needed and keep provider override option.

## Suggested Execution Order (Concrete Next Steps)
1. Create `js/packages/kittentts-web` package scaffold and add `onnxruntime-web`.
2. Implement `model-loader.ts` + config fetch from Hugging Face.
3. Add placeholder inference call with hardcoded tokens to validate session execution.
4. Port tokenizer/symbol map and chunking.
5. Integrate phonemizer (eSpeak WASM).
6. Implement WAV encoder and demo play/download controls.
7. Add tests and cross-browser smoke checks.

## Milestone Estimate
- Total: ~7-8 focused engineering days for a robust V1.
- First usable demo (generate + play + download): ~3-4 days.
