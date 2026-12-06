import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

/**
 * SOS: JetBrains Air's own sounds for agent notifications (finished, failed, needs input).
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

/**
 * Plays Air's sound for this notification reason. Returns true when it started, so the caller
 * can show the notification silently instead of playing the default sound too.
 */
export async function playAirSound(reason: unknown, cacheDir: string): Promise<boolean> {
  if (process.platform !== "darwin") return false;
  const name = airSoundName(reason);
  if (!name) return false;
  try {
    const file = await soundFile(name, cacheDir);
    if (!file) return false;
    execFile("afplay", [file], () => {});
    return true;
  } catch {
    return false;
  }
}
