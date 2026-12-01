// Lanternwild's hand-in program (Node 22, standard library only). It copies
// the playable game (game/) and its screenshots (screenshots/) from beside
// this file to /output, then writes /output/dossier.json, the summary the
// judge reads, with the kit's vendored make.fun library.
//
// Play locally: `node serve.ts`, then open http://localhost:8080.
// Hand in locally: `MAKEFUN_OUTPUT_DIR=out node main.ts`.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The scorer's own limits: four screenshots of at most 256 KiB, and a game
// folder of at most 993 entries and 48 MiB with paths up to 1000 bytes.
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyInto(name: string): void {
  const from = join(root, name);
  const to = join(output, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

mkdirSync(output, { recursive: true });
copyInto("game");
copyInto("screenshots");

try {
  writeFileSync(join(output, "dossier.json"), buildDossier(output, limits));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`main.ts: the dossier was refused: ${error.message}`);
  process.exitCode = 1;
}
