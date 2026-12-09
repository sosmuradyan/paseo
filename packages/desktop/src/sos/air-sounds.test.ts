import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { airSoundName, findAirJar, isRepeatPlay } from "./air-sounds";

const JAR = path.join("plugins", "air-plugin", "lib", "modules", "intellij.air.frontend.core.jar");

function ide(root: string, name: string, mtime: number): string {
  const jar = path.join(root, name, JAR);
  mkdirSync(path.dirname(jar), { recursive: true });
  writeFileSync(jar, "");
  utimesSync(jar, mtime, mtime);
  return jar;
}

describe("air sounds", () => {
  it("maps each notification reason to Air's sound", () => {
    expect(airSoundName("finished")).toBe("airTaskComplete");
    expect(airSoundName("error")).toBe("airTaskError");
    expect(airSoundName("permission")).toBe("airInputRequired");
    expect(airSoundName("terminal")).toBeNull();
    expect(airSoundName(undefined)).toBeNull();
  });

  it("picks the most recently updated IDE with the Air plugin", () => {
    const root = mkdtempSync(path.join(os.tmpdir(), "air-jar-"));
    ide(root, "WebStorm2026.1", 1_000);
    const newest = ide(root, "WebStorm2026.2", 2_000);
    mkdirSync(path.join(root, "IntelliJIdea2026.2"));
    expect(findAirJar(root)).toBe(newest);
  });

  it("finds nothing without a JetBrains folder", () => {
    expect(findAirJar(path.join(os.tmpdir(), "no-jetbrains-here"))).toBeNull();
  });

  it("plays the same sound once when several windows report one turn end", () => {
    const played = new Map<string, number>();
    expect(isRepeatPlay("airTaskComplete", 10_000, played)).toBe(false);
    expect(isRepeatPlay("airTaskComplete", 10_400, played)).toBe(true);
    expect(isRepeatPlay("airInputRequired", 10_400, played)).toBe(false);
    expect(isRepeatPlay("airTaskComplete", 11_500, played)).toBe(false);
  });
});
