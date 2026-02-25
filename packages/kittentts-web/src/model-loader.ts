import { parseVoicesNpz } from "./npz";
import type { CreateOptions, ModelConfig, VoiceTable } from "./types";

const DEFAULT_REPO = "KittenML/kitten-tts-nano-0.8-int8";
const HF_BASE_URL = "https://huggingface.co";

export type ModelArtifacts = {
  repo: string;
  config: ModelConfig;
  modelUrl: string;
  modelData: ArrayBuffer;
  voicesUrl: string;
  voices: VoiceTable;
};

function buildResolveUrl(repo: string, filename: string): string {
  return `${HF_BASE_URL}/${repo}/resolve/main/${filename}`;
}

export async function loadModelArtifacts(opts: CreateOptions = {}): Promise<ModelArtifacts> {
  const repo = opts.modelRepo ?? DEFAULT_REPO;
  const configUrl = buildResolveUrl(repo, "config.json");
  const config = await fetchJson<ModelConfig>(configUrl, opts.cache);

  if (config.type !== "ONNX1" && config.type !== "ONNX2") {
    throw new Error(`Unsupported model type: ${String(config.type)}`);
  }

  const modelUrl = buildResolveUrl(repo, config.model_file);
  const voicesUrl = buildResolveUrl(repo, config.voices);

  const [modelData, voicesData] = await Promise.all([
    fetchArrayBuffer(modelUrl, opts.cache),
    fetchArrayBuffer(voicesUrl, opts.cache)
  ]);

  return {
    repo,
    config,
    modelUrl,
    modelData,
    voicesUrl,
    voices: parseVoicesNpz(voicesData)
  };
}

async function fetchJson<T>(url: string, cache?: Cache): Promise<T> {
  const response = await fetchWithCache(url, cache);
  return (await response.json()) as T;
}

async function fetchArrayBuffer(url: string, cache?: Cache): Promise<ArrayBuffer> {
  const response = await fetchWithCache(url, cache);
  return await response.arrayBuffer();
}

async function fetchWithCache(url: string, cache?: Cache): Promise<Response> {
  if (cache) {
    const cached = await cache.match(url);
    if (cached) {
      return cached;
    }
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url} (${response.status})`);
  }

  if (cache) {
    await cache.put(url, response.clone());
  }

  return response;
}
