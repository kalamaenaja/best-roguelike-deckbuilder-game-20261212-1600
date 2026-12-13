// EMBERDECK staging entrypoint.
//
// The grader runs this file once, in a read-only checkout, and collects
// whatever lands in the output directory. Two trees are staged verbatim —
// the playable game and its four screenshots — and then the kit's dossier
// builder seals the result into dossier.json under a fixed set of caps.
// A dossier refusal is a clean, explained exit 1; anything else is a bug
// and is allowed to crash loudly.

import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

/** Caps the dossier is sealed under. Frozen: these are the gate's numbers. */
const CAPS: Readonly<DossierCaps> = Object.freeze({
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

interface StagingJob {
  /** Directory beside this file to mirror into the output. */
  source: string;
  /** Name the mirror gets inside the output directory. */
  target: string;
  /** Whether a missing source directory is tolerated. */
  optional: boolean;
}

/**
 * Mirrors directory trees into the output directory.
 *
 * The walk is iterative — an explicit stack of pending directories — so
 * arbitrarily deep trees cannot blow the call stack, and every file is
 * copied byte for byte with its permission bits carried across.
 */
class Publisher {
  private readonly root: string;
  private readonly destination: string;

  constructor(root: string, destination: string) {
    this.root = root;
    this.destination = destination;
  }

  /** Stage every job, then seal the dossier. Returns the exit code. */
  run(jobs: readonly StagingJob[]): number {
    mkdirSync(this.destination, { recursive: true });
    for (const job of jobs) {
      this.stage(job);
    }
    writeFileSync(
      join(this.destination, 'dossier.json'),
      buildDossier(this.destination, CAPS),
    );
    return 0;
  }

  private stage(job: StagingJob): void {
    const from = join(this.root, job.source);
    const to = join(this.destination, job.target);
    // The target directory always exists in the output, even when an
    // optional source is absent — the dossier builder expects to find it.
    mkdirSync(to, { recursive: true });
    if (!existsSync(from)) {
      if (job.optional) return;
      throw new Error(`staging source missing: ${job.source}`);
    }
    this.mirror(from, to);
  }

  private mirror(from: string, to: string): void {
    const pending: Array<readonly [string, string]> = [[from, to]];
    while (pending.length > 0) {
      const [srcDir, dstDir] = pending.pop() as readonly [string, string];
      for (const name of readdirSync(srcDir)) {
        const src = join(srcDir, name);
        const dst = join(dstDir, name);
        const info = statSync(src);
        if (info.isDirectory()) {
          mkdirSync(dst, { recursive: true });
          pending.push([src, dst] as const);
        } else {
          writeFileSync(dst, readFileSync(src));
          chmodSync(dst, info.mode);
        }
      }
    }
  }
}

function main(): number {
  const root = fileURLToPath(new URL('.', import.meta.url));
  const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  const publisher = new Publisher(root, destination);
  try {
    return publisher.run([
      { source: 'game', target: 'game', optional: false },
      { source: 'screenshots', target: 'screenshots', optional: true },
    ]);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier refused: ${err.message}`);
      return 1;
    }
    throw err;
  }
}

process.exitCode = main();
