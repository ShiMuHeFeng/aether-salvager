// Entry hand-in script for Aether Salvager (Node 22, standard library only).
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const scriptDir = fileURLToPath(new URL('.', import.meta.url));
const botDir = process.env.MAKEFUN_BOT_DIR ? resolve(process.env.MAKEFUN_BOT_DIR) : scriptDir;
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryAssets(srcRoot: string, destRoot: string): void {
  mkdirSync(destRoot, { recursive: true });
  const gameDest = join(destRoot, 'game');
  rmSync(gameDest, { recursive: true, force: true });
  cpSync(join(srcRoot, 'game'), gameDest, { recursive: true });

  const shotsDest = join(destRoot, 'screenshots');
  rmSync(shotsDest, { recursive: true, force: true });
  mkdirSync(shotsDest, { recursive: true });
  const shotsSrc = join(srcRoot, 'screenshots');
  if (existsSync(shotsSrc)) {
    cpSync(shotsSrc, shotsDest, { recursive: true });
  }
}

copyEntryAssets(botDir, outDir);

try {
  const dossierBytes = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossierBytes);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Dossier validation failed: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
