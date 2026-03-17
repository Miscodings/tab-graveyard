/**
 * Generates PNG icons from an SVG source using sharp.
 * Run: node scripts/generate-icons.mjs
 *
 * Requires: npm install -D sharp
 */
import { createRequire } from 'module';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ICONS_DIR = join(__dirname, '..', 'public', 'icons');

if (!existsSync(ICONS_DIR)) mkdirSync(ICONS_DIR, { recursive: true });

// SVG source for the skull/graveyard icon
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <defs>
    <radialGradient id="bg" cx="50%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#1a0a3a"/>
      <stop offset="100%" stop-color="#0a0516"/>
    </radialGradient>
    <radialGradient id="skull-grad" cx="50%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#d4c5ff"/>
      <stop offset="100%" stop-color="#8b5cf6"/>
    </radialGradient>
  </defs>
  <!-- Background -->
  <rect width="128" height="128" rx="28" fill="url(#bg)"/>
  <!-- Subtle glow -->
  <ellipse cx="64" cy="55" rx="38" ry="32" fill="#8b5cf6" opacity="0.12"/>
  <!-- Skull shape -->
  <ellipse cx="64" cy="52" rx="30" ry="28" fill="url(#skull-grad)"/>
  <!-- Jaw -->
  <rect x="44" y="72" width="40" height="16" rx="4" fill="url(#skull-grad)"/>
  <!-- Teeth gaps -->
  <rect x="50" y="80" width="6" height="10" rx="2" fill="#0a0516"/>
  <rect x="61" y="80" width="6" height="10" rx="2" fill="#0a0516"/>
  <rect x="72" y="80" width="6" height="10" rx="2" fill="#0a0516"/>
  <!-- Left eye -->
  <ellipse cx="52" cy="50" rx="9" ry="10" fill="#0a0516"/>
  <ellipse cx="52" cy="50" rx="4" ry="5" fill="#8b5cf6" opacity="0.6"/>
  <!-- Right eye -->
  <ellipse cx="76" cy="50" rx="9" ry="10" fill="#0a0516"/>
  <ellipse cx="76" cy="50" rx="4" ry="5" fill="#8b5cf6" opacity="0.6"/>
  <!-- Nose -->
  <path d="M60 65 L64 58 L68 65 Z" fill="#0a0516" opacity="0.7"/>
  <!-- Ground line -->
  <rect x="20" y="98" width="88" height="3" rx="1.5" fill="#8b5cf6" opacity="0.3"/>
</svg>`;

const SIZES = [16, 32, 48, 128];

let sharp;
try {
  const require = createRequire(import.meta.url);
  sharp = require('sharp');
} catch {
  console.error('❌ sharp is not installed. Run: npm install -D sharp');
  process.exit(1);
}

console.log('\n🦴 Tab Graveyard — Icon Generator\n');

for (const size of SIZES) {
  const outPath = join(ICONS_DIR, `icon${size}.png`);
  await sharp(Buffer.from(SVG)).resize(size, size).png().toFile(outPath);
  console.log(`  ✓ Generated icon${size}.png`);
}

console.log('\n✅ Icons generated in public/icons/\n');
