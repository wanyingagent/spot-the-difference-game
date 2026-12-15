// Twin Postcards — make.fun entry program (Node 22, standard library only).
//
// The game itself is the static site in game/ (index.html + two plain script
// files, no build step, no network requests, plays offline from file://).
// This program hands the entry in: it copies game/ and screenshots/ into the
// output directory and writes dossier.json there with the vendored make.fun
// library, which is the summary the judge reads.
//
// Run it locally the way the grader does:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play the game by opening game/index.html in a desktop browser.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this competition: at most 4 screenshots of 256 KiB,
// the game tree bounded well above anything Twin Postcards ships.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): number {
  const src = join(here, name);
  if (!existsSync(src)) throw new Error(`${name}/ is missing beside main.ts`);
  cpSync(src, join(out, name), { recursive: true });
  let files = 0;
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name));
      else if (entry.isFile()) files += 1;
    }
  };
  walk(src);
  return files;
}

mkdirSync(out, { recursive: true });
const gameFiles = copyTree('game');
const shotFiles = copyTree('screenshots');

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = readdirSync(join(here, 'screenshots')).filter((f) => !f.startsWith('.')).sort();
  console.log('Twin Postcards entry written to ' + out);
  console.log('  game/        ' + gameFiles + ' files (index.html + src/scenes.js + src/main.js)');
  console.log('  screenshots/ ' + shotFiles + ' files: ' + shots.join(', '));
  console.log('  dossier.json ' + statSync(join(out, 'dossier.json')).size + ' bytes');
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: dossier refused: ' + err.message);
    console.error('Check screenshots/ holds 3-4 PNG/JPEG files under 256 KiB each.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
