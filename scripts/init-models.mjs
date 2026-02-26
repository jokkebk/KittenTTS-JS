#!/usr/bin/env node

import { createRequire } from "node:module";
import { access, mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MODELS_DIR = path.join(ROOT_DIR, "demo", "assets", "models");
const VENDOR_DIR = path.join(ROOT_DIR, "demo", "assets", "vendor");
const MANIFEST_PATH = path.join(ROOT_DIR, "demo", "assets", "manifest.json");
const LOCAL_PHONEMIZER_WRAPPER = path.join(VENDOR_DIR, "phonemizer-local.js");
const HF_BASE_URL = "https://huggingface.co";
const RETRY_COUNT = 2;

const DEFAULT_MODEL_REPOS = [
  "KittenML/kitten-tts-nano-0.8-int8",
  "KittenML/kitten-tts-nano-0.8-fp32"
];

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printHelp();
    return;
  }

  const repos = args.repos.length ? args.repos : DEFAULT_MODEL_REPOS;

  await mkdir(MODELS_DIR, { recursive: true });
  await mkdir(VENDOR_DIR, { recursive: true });

  const repoResults = [];

  for (const repo of repos) {
    const slug = repoToSlug(repo);
    const outDir = path.join(MODELS_DIR, slug);
    await mkdir(outDir, { recursive: true });

    const configUrl = buildResolveUrl(repo, "config.json");
    console.log(`[models] fetching config: ${configUrl}`);
    const config = await fetchJson(configUrl);

    const files = unique(["config.json", config.model_file, config.voices]);
    for (const filename of files) {
      const sourceUrl = buildResolveUrl(repo, filename);
      const destination = path.join(outDir, filename);
      await downloadFile(sourceUrl, destination, args.force);
    }

    repoResults.push({
      repo,
      slug,
      baseUrl: `/demo/assets/models/${slug}`,
      files
    });
  }

  const phonemizerModuleUrl = await writeLocalPhonemizerWrapper();

  const manifest = {
    generatedAt: new Date().toISOString(),
    repos: repoResults,
    phonemizerModuleUrl
  };

  await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

  console.log(`[done] initialized ${repoResults.length} model repo(s).`);
  console.log(`[done] manifest: ${path.relative(ROOT_DIR, MANIFEST_PATH)}`);
  console.log(`[done] phonemizer wrapper: ${phonemizerModuleUrl}`);
}

function parseArgs(argv) {
  const options = {
    repos: [],
    force: false,
    help: false
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (arg === "--help" || arg === "-h") {
      options.help = true;
      continue;
    }

    if (arg === "--force") {
      options.force = true;
      continue;
    }

    if (arg === "--repo") {
      const value = argv[i + 1];
      if (!value) {
        throw new Error("--repo requires a value.");
      }
      options.repos.push(value);
      i += 1;
      continue;
    }

    if (arg.startsWith("--repo=")) {
      options.repos.push(arg.slice("--repo=".length));
      continue;
    }

    throw new Error(`Unknown argument: ${arg}`);
  }

  return options;
}

function printHelp() {
  console.log(`Initialize local demo assets for KittenTTS web demo.

Usage:
  pnpm init:models [--repo <hf-repo>] [--force]

Examples:
  pnpm init:models
  pnpm init:models --repo KittenML/kitten-tts-nano-0.8-int8 --force
`);
}

function buildResolveUrl(repo, filename) {
  return `${HF_BASE_URL}/${repo}/resolve/main/${filename}`;
}

async function downloadFile(url, destination, force) {
  if (!force && (await fileExists(destination))) {
    console.log(`[skip] ${path.relative(ROOT_DIR, destination)}`);
    return;
  }

  await mkdir(path.dirname(destination), { recursive: true });

  const response = await fetchWithRetries(url, RETRY_COUNT);
  const buffer = Buffer.from(await response.arrayBuffer());
  const tmpPath = `${destination}.tmp`;

  await writeFile(tmpPath, buffer);
  await rename(tmpPath, destination);

  const info = await stat(destination);
  console.log(`[save] ${path.relative(ROOT_DIR, destination)} (${formatBytes(info.size)})`);
}

async function fetchWithRetries(url, retryCount) {
  let attempt = 0;
  let lastError;

  while (attempt < retryCount + 1) {
    attempt += 1;

    try {
      const response = await fetch(url);
      if (response.ok) {
        return response;
      }
      lastError = new Error(`Failed to fetch ${url} (${response.status})`);
    } catch (error) {
      lastError = error;
    }
  }

  if (lastError instanceof Error) {
    throw lastError;
  }

  throw new Error(`Failed to fetch ${url}`);
}

async function fetchJson(url) {
  const response = await fetchWithRetries(url, RETRY_COUNT);
  return await response.json();
}

async function fileExists(targetPath) {
  try {
    await access(targetPath);
    return true;
  } catch {
    return false;
  }
}

async function writeLocalPhonemizerWrapper() {
  const sourceWebPath = await resolvePhonemizerWebPath();
  const output = `export { phonemize } from "${sourceWebPath}";\n`;

  await writeFile(LOCAL_PHONEMIZER_WRAPPER, output, "utf8");
  return "/demo/assets/vendor/phonemizer-local.js";
}

async function resolvePhonemizerWebPath() {
  const webPackageJson = path.join(ROOT_DIR, "packages", "kittentts-web", "package.json");
  const requireFromWebPackage = createRequire(webPackageJson);
  const resolvedEntry = requireFromWebPackage.resolve("phonemizer");

  const packageRoot = findNodeModulePackageRoot(resolvedEntry, "phonemizer");
  const packageJson = JSON.parse(await readFile(path.join(packageRoot, "package.json"), "utf8"));
  const preferredEntry = pickBrowserModuleEntry(packageJson) ?? path.relative(packageRoot, resolvedEntry);
  const normalizedEntry = preferredEntry.replace(/^\.\/+/, "");

  // Prefer stable symlink path over pnpm internal store paths.
  return `/packages/kittentts-web/node_modules/phonemizer/${toPosix(normalizedEntry)}`;
}

function findNodeModulePackageRoot(entryPath, packageName) {
  let cursor = path.dirname(entryPath);

  while (true) {
    if (path.basename(cursor) === packageName && path.basename(path.dirname(cursor)) === "node_modules") {
      return cursor;
    }

    const parent = path.dirname(cursor);
    if (parent === cursor) {
      throw new Error(`Could not find package root for '${packageName}' from '${entryPath}'.`);
    }
    cursor = parent;
  }
}

function pickBrowserModuleEntry(packageJson) {
  const fromExports = pickExportPath(packageJson.exports);
  if (fromExports) {
    return fromExports;
  }

  if (typeof packageJson.module === "string") {
    return packageJson.module;
  }

  if (typeof packageJson.browser === "string") {
    return packageJson.browser;
  }

  if (typeof packageJson.main === "string") {
    return packageJson.main;
  }

  return null;
}

function pickExportPath(value) {
  if (!value) {
    return null;
  }

  if (typeof value === "string") {
    return value;
  }

  if (typeof value !== "object") {
    return null;
  }

  for (const key of ["browser", "import", "default", "node"]) {
    if (!(key in value)) {
      continue;
    }
    const nested = pickExportPath(value[key]);
    if (nested) {
      return nested;
    }
  }

  return null;
}

function repoToSlug(repo) {
  return repo.replace(/\//g, "--").replace(/[^a-zA-Z0-9._-]/g, "_");
}

function formatBytes(size) {
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KiB`;
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MiB`;
}

function toPosix(filePath) {
  return filePath.split(path.sep).join("/");
}

function unique(items) {
  return [...new Set(items)];
}

await main();
