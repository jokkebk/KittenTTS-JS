import { KittenTTSWeb, downloadWav, playAudioPcm, wavBlobFromPcm } from "/packages/kittentts-web/dist/index.js";

const SAMPLE_RATE = 24_000;
const LOCAL_MODEL_ROOT = "/demo/assets/models";
const LOCAL_PHONEMIZER_MODULE_URL = "/demo/assets/vendor/phonemizer-local.js";

const modelSelect = document.querySelector("#model-select");
const providerSelect = document.querySelector("#provider-select");
const voiceSelect = document.querySelector("#voice-select");
const textInput = document.querySelector("#text-input");
const speedInput = document.querySelector("#speed-input");
const speedValue = document.querySelector("#speed-value");
const cleanTextInput = document.querySelector("#clean-text-input");

const loadButton = document.querySelector("#load-btn");
const generateButton = document.querySelector("#generate-btn");
const playButton = document.querySelector("#play-btn");
const downloadButton = document.querySelector("#download-btn");

const statusEl = document.querySelector("#status");
const samplesValue = document.querySelector("#samples-value");
const durationValue = document.querySelector("#duration-value");
const generatedAtValue = document.querySelector("#generated-at-value");

let instance = null;
let activeModelKey = "";
let currentPcm = null;
let currentWav = null;

const modelCache = typeof caches !== "undefined" ? await caches.open("kittentts-web-demo-v1") : undefined;

speedInput.addEventListener("input", () => {
  speedValue.textContent = `${Number(speedInput.value).toFixed(2)}x`;
});

loadButton.addEventListener("click", async () => {
  await ensureModelLoaded({ forceReload: true });
});

generateButton.addEventListener("click", async () => {
  const text = textInput.value.trim();
  if (!text) {
    setStatus("Enter some text first.", true);
    return;
  }

  try {
    const tts = await ensureModelLoaded();

    setBusy(true, "Generating audio...");

    const generationOptions = {
      voice: voiceSelect.value,
      speed: Number(speedInput.value),
      cleanText: cleanTextInput.checked
    };

    currentPcm = await tts.generate(text, generationOptions);
    currentWav = wavBlobFromPcm(currentPcm, SAMPLE_RATE);

    samplesValue.textContent = String(currentPcm.length);
    durationValue.textContent = `${(currentPcm.length / SAMPLE_RATE).toFixed(2)} s`;
    generatedAtValue.textContent = new Date().toLocaleTimeString();

    playButton.disabled = currentPcm.length === 0;
    downloadButton.disabled = currentPcm.length === 0;
    setStatus(`Generated ${currentPcm.length} samples.`);
  } catch (err) {
    setStatus(renderError(err), true);
  } finally {
    setBusy(false);
  }
});

playButton.addEventListener("click", async () => {
  if (!currentPcm || currentPcm.length === 0) {
    return;
  }

  try {
    setBusy(true, "Playing audio...");
    await playAudioPcm(currentPcm, SAMPLE_RATE);
    setStatus("Playback finished.");
  } catch (err) {
    setStatus(renderError(err), true);
  } finally {
    setBusy(false);
  }
});

downloadButton.addEventListener("click", () => {
  if (!currentWav) {
    return;
  }
  downloadWav(currentWav, "kittentts-demo.wav");
  setStatus("Downloaded WAV file.");
});

async function ensureModelLoaded({ forceReload = false } = {}) {
  const modelRepo = modelSelect.value;
  const modelBaseUrl = `${LOCAL_MODEL_ROOT}/${repoToSlug(modelRepo)}`;
  const provider = providerSelect.value;
  const modelKey = `${modelRepo}:${provider}`;

  if (instance && !forceReload && activeModelKey === modelKey) {
    return instance;
  }

  setBusy(true, "Loading model artifacts...");

  let tts;
  try {
    tts = await KittenTTSWeb.create({
      modelRepo,
      modelBaseUrl,
      executionProvider: provider,
      cache: modelCache,
      phonemizerMode: "espeak",
      phonemizerLanguage: "en-us",
      phonemizerModuleUrl: LOCAL_PHONEMIZER_MODULE_URL,
      retryCount: 2
    });
  } catch (err) {
    throw new Error(`${renderError(err)}. Run 'pnpm init:models' in the js/ repo to download local model assets.`);
  }

  hydrateVoiceSelect(tts.getVoices());
  instance = tts;
  activeModelKey = modelKey;
  currentPcm = null;
  currentWav = null;
  playButton.disabled = true;
  downloadButton.disabled = true;

  setBusy(false);
  setStatus(`Loaded ${modelRepo} (${provider})`);
  return tts;
}

function hydrateVoiceSelect(voices) {
  voiceSelect.innerHTML = "";

  for (const voice of voices) {
    const option = document.createElement("option");
    option.value = voice;
    option.textContent = voice;
    voiceSelect.append(option);
  }

  voiceSelect.disabled = voices.length === 0;
  generateButton.disabled = voices.length === 0;
}

function setBusy(isBusy, message = "") {
  loadButton.disabled = isBusy;
  generateButton.disabled = isBusy || voiceSelect.disabled;
  playButton.disabled = isBusy || !currentPcm;
  downloadButton.disabled = isBusy || !currentWav;
  if (message) {
    setStatus(message);
  }
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("status-error", isError);
}

function renderError(err) {
  if (err instanceof Error) {
    return err.message;
  }
  return String(err);
}

function repoToSlug(repo) {
  return repo.replace(/\//g, "--").replace(/[^a-zA-Z0-9._-]/g, "_");
}
