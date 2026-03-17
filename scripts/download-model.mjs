/**
 * Downloads the quantized all-MiniLM-L6-v2 ONNX model from Hugging Face
 * and places it in public/models/ so it's bundled with the extension.
 *
 * Run: node scripts/download-model.mjs
 */
import { createWriteStream, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { pipeline } from 'stream/promises';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MODEL_DIR = join(__dirname, '..', 'public', 'models', 'Xenova', 'all-MiniLM-L6-v2');
const ONNX_DIR = join(MODEL_DIR, 'onnx');

const BASE_URL = 'https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/main';

const FILES = [
  { url: `${BASE_URL}/tokenizer.json`,                   path: join(MODEL_DIR, 'tokenizer.json') },
  { url: `${BASE_URL}/tokenizer_config.json`,            path: join(MODEL_DIR, 'tokenizer_config.json') },
  { url: `${BASE_URL}/config.json`,                      path: join(MODEL_DIR, 'config.json') },
  { url: `${BASE_URL}/special_tokens_map.json`,          path: join(MODEL_DIR, 'special_tokens_map.json') },
  { url: `${BASE_URL}/onnx/model_quantized.onnx`,        path: join(ONNX_DIR, 'model_quantized.onnx') },
];

async function downloadFile(url, destPath) {
  const dir = dirname(destPath);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

  if (existsSync(destPath)) {
    console.log(`  ✓ Already exists: ${destPath.split('public')[1]}`);
    return;
  }

  console.log(`  ↓ Downloading ${url.split('/').pop()}...`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);

  await pipeline(response.body, createWriteStream(destPath));
  console.log(`  ✓ Saved: ${destPath.split('public')[1]}`);
}

console.log('\n🦴 Tab Graveyard — Model Downloader\n');
console.log('Downloading Xenova/all-MiniLM-L6-v2 (quantized) from Hugging Face...\n');

try {
  for (const file of FILES) {
    await downloadFile(file.url, file.path);
  }
  console.log('\n✅ Model downloaded successfully!');
  console.log('   You can now run: npm run build\n');
} catch (err) {
  console.error('\n❌ Download failed:', err.message);
  console.error('   Check your internet connection and try again.\n');
  process.exit(1);
}
