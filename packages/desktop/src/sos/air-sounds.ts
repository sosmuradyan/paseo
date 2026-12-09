import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

/**
 * SOS: JetBrains Air's own sounds for agent attention (finished, failed, needs input). They play on
 * every turn end and question, even while the agent is on screen or its notification is off.
 *
 * The WAV files ship inside the Air plugin of an installed JetBrains IDE. They are read from that
 * install at runtime and cached in the app's data folder, never copied into this repo. Without a
 * JetBrains IDE with the Air plugin, notifications keep the default macOS sound.
 */

const run = promisify(execFile);

const AIR_JAR = path.join(
  "plugins",
  "air-plugin",
  "lib",
  "modules",
  "intellij.air.frontend.core.jar",
);

const SOUND_BY_REASON: Record<string, string> = {
  finished: "airTaskComplete",
  error: "airTaskError",
  permission: "airInputRequired",
};

export function airSoundName(reason: unknown): string | null {
  return typeof reason === "string" ? (SOUND_BY_REASON[reason] ?? null) : null;
}

/** The Air plugin jar of the most recently updated JetBrains IDE that has one. */
export function findAirJar(jetbrainsDir: string): string | null {
  if (!existsSync(jetbrainsDir)) return null;
  const jars = readdirSync(jetbrainsDir)
    .map((ide) => path.join(jetbrainsDir, ide, AIR_JAR))
    .filter((jar) => existsSync(jar))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  return jars[0] ?? null;
}

async function soundFile(name: string, cacheDir: string): Promise<string | null> {
  const file = path.join(cacheDir, `${name}.wav`);
  if (existsSync(file)) return file;
  const jar = findAirJar(path.join(os.homedir(), "Library", "Application Support", "JetBrains"));
  if (!jar) return null;
  mkdirSync(cacheDir, { recursive: true });
  await run("unzip", ["-o", "-j", jar, `sounds/${name}.wav`, "-d", cacheDir]);
  return existsSync(file) ? file : null;
}

/** Air's sound file for this notification reason, or null without a JetBrains IDE with Air. */
export async function airSoundFile(reason: unknown, cacheDir: string): Promise<string | null> {
  if (process.platform !== "darwin") return null;
  const name = airSoundName(reason);
  if (!name) return null;
  try {
    return await soundFile(name, cacheDir);
  } catch {
    return null;
  }
}

const REPEAT_WINDOW_MS = 1_000;
const lastPlayedAt = new Map<string, number>();

/**
 * Whether a sound played at nowMs repeats one already playing. Several windows or hosts can
 * report the same turn end; the user hears it once.
 */
export function isRepeatPlay(name: string, nowMs: number, played = lastPlayedAt): boolean {
  const last = played.get(name);
  if (last !== undefined && nowMs - last < REPEAT_WINDOW_MS) return true;
  played.set(name, nowMs);
  return false;
}

/**
 * Plays Air's sound for this reason (finished, error, permission). The app calls it on every
 * turn end and question, whether or not a notification is shown, so notifications for these
 * reasons stay silent. Returns true when it started.
 */
export async function playAirSound(reason: unknown, cacheDir: string): Promise<boolean> {
  const file = await airSoundFile(reason, cacheDir);
  const name = airSoundName(reason);
  if (!file || !name) return false;
  if (isRepeatPlay(name, Date.now())) return true;
  execFile("afplay", [file], () => {});
  return true;
}
