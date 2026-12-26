# KittenTTS JS (Experimental)

This is an experimental JavaScript/Web port of KittenTTS, built with Codex assistance.

**Status:** finished experiment, no longer maintained. For background, see the blog post
[KittenTTS browser port with Codex](https://codeandlife.com/2026/02/26/kittentts-browser-port-with-codex/).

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

- Code in this repository is licensed under Apache-2.0. See [LICENSE](./LICENSE).
- Attribution and derivative-work notice: see [NOTICE](./NOTICE).

## Local Development

```bash
pnpm install
pnpm -r test
pnpm -r build
pnpm -r typecheck
```

## Initialize Local Demo Assets

```bash
pnpm init:models
```

This downloads selected model artifacts into `demo/assets/models/*` and creates a local phonemizer wrapper at `demo/assets/vendor/phonemizer-local.js`.

## Run Demo

```bash
pnpm demo
```

Then open <http://localhost:5173/demo/index.html>.

One-shot setup + run:

```bash
pnpm demo:local
```
