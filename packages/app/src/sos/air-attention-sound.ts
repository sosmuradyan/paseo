import { getDesktopHost } from "@/desktop/host";

/**
 * SOS: JetBrains Air plays its sound every time an agent finishes a turn, fails or asks a question,
 * also while you are looking at that agent. Paseo only plays a sound with an OS notification,
 * which it skips for the agent on screen and, by default, for finished turns. The desktop app
 * plays Air's sound here for every such event instead; the notification itself is unchanged.
 */
export function playAirAttentionSound(reason: "finished" | "error" | "permission"): void {
  const play = getDesktopHost()?.notification?.playAirSound;
  if (typeof play !== "function") return;
  void play(reason).catch(() => {});
}
