# KittenTTS JS (Experimental)

This `js/` repository is an experimental JavaScript/Web port of KittenTTS, built with Codex assistance.

- Original project (official): <https://github.com/KittenML/KittenTTS>
- Product site: <https://kittenml.com>
- Model hub: <https://huggingface.co/KittenML>

## Scope

- This repo focuses on a browser-first JS runtime and local demo tooling.
- It is an experiment and should not be treated as the official product release channel.

## Model and Asset Details

- Model weights and voice assets are not re-licensed by this JS port.
- For model details, usage terms, and license information, see the relevant model cards under the KittenML Hugging Face organization and the upstream project docs.

## Licensing

- Code in this `js/` repo is licensed under Apache-2.0. See [LICENSE](./LICENSE).
- Attribution and derivative-work notice: see [NOTICE](./NOTICE).

## Local Development

```bash
cd /Users/joonas.pihlajamaa/koodi/KittenTTS/js
pnpm install
pnpm -r test
pnpm -r build
pnpm -r typecheck
```

## Initialize Local Demo Assets

```bash
cd /Users/joonas.pihlajamaa/koodi/KittenTTS/js
pnpm init:models
```

This downloads selected model artifacts into `demo/assets/models/*` and creates a local phonemizer wrapper at `demo/assets/vendor/phonemizer-local.js`.

## Run Demo

```bash
cd /Users/joonas.pihlajamaa/koodi/KittenTTS/js
pnpm demo
```

Then open <http://localhost:5173/demo/index.html>.

One-shot setup + run:

```bash
cd /Users/joonas.pihlajamaa/koodi/KittenTTS/js
pnpm demo:local
```
