// Nova Drift — hand-off entrypoint.
//
// This program takes the finished game out of this repository and lays it
// out for the grader: game/ and screenshots/ are mirrored into the output
// directory, and a dossier is written beside them describing what is there.
// Nothing here plays the game or changes it; the game stays exactly as its
// makers left it under game/ and screenshots/.
//
// Run it with `node main.ts`. Outside the grader, MAKEFUN_OUTPUT_DIR picks
// where the output goes; inside the grader it defaults to /output.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { buildDossier } from "./vendor/makefun-game.ts";

// Where the finished entry lands. The grader passes /output through the
// environment; a local run can point it anywhere writable.
const TARGET_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// The two trees this repository hands in, and where each one lands.
const HAND_IN = [
  { from: "game", to: "game" },
  { from: "screenshots", to: "screenshots" },
] as const;

// The caps the kit's dossier builder is held to for this bounty.
const DOSSIER_LIMITS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
} as const;

// Count the image files a directory holds, skipping dotfiles the gate
// skips too. Anything that is not a plain file does not count as a shot.
function countShots(shotsDir: string): number {
  let found = 0;
  for (const name of readdirSync(shotsDir)) {
    if (name.startsWith(".")) continue;
    if (statSync(join(shotsDir, name)).isFile()) found++;
  }
  return found;
}

// Fail loudly, before anything is copied, when the repository is missing
// the pieces the gate needs. A half-handed entry helps nobody, so the
// checks run first and a failure stops the run with a non-zero exit.
function checkRepoReady(repoRoot: string): void {
  const page = resolve(repoRoot, "game", "index.html");
  if (!existsSync(page) || !statSync(page).isFile()) {
    throw new Error(`missing game/index.html at ${page}: the game needs its entry page`);
  }
  const shotsDir = resolve(repoRoot, "screenshots");
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
    throw new Error(`missing screenshots/ at ${shotsDir}: the entry needs its screenshots`);
  }
  const shots = countShots(shotsDir);
  if (shots < 3 || shots > 4) {
    throw new Error(`screenshots/ holds ${shots} images, but the gate needs 3 or 4`);
  }
}

// Copy one source tree into the output directory, replacing whatever was
// there from an earlier run so a stale file can never survive.
function mirrorTree(sourceDir: string, destDir: string): void {
  mkdirSync(destDir, { recursive: true });
  cpSync(sourceDir, destDir, { recursive: true, force: true });
}

// The dossier describes the entry directory as a whole, so it is built
// after both trees are in place and written next to them.
function writeDossier(entryDir: string): void {
  const bytes = buildDossier(entryDir, DOSSIER_LIMITS);
  writeFileSync(join(entryDir, "dossier.json"), bytes);
}

function handIn(repoRoot: string, entryDir: string): void {
  checkRepoReady(repoRoot);
  mkdirSync(entryDir, { recursive: true });
  for (const pair of HAND_IN) {
    mirrorTree(resolve(repoRoot, pair.from), join(entryDir, pair.to));
    console.log(`copied ${pair.from}/ -> ${join(entryDir, pair.to)}/`);
  }
  writeDossier(entryDir);
  console.log(`wrote ${join(entryDir, "dossier.json")} (${countShots(resolve(repoRoot, "screenshots"))} screenshots)`);
}

try {
  handIn(process.cwd(), TARGET_DIR);
  console.log(`Nova Drift handed in to ${TARGET_DIR}`);
} catch (err) {
  console.error(`hand-in failed: ${(err as Error).message}`);
  process.exit(1);
}
