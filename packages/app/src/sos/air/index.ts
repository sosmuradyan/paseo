import type { PluginCleanup } from "@getpaseo/plugin";
import type { PluginClientContext } from "@getpaseo/plugin/client";
import { addAirItems } from "./air-items";
import { addAirChat } from "./chat";

/** SOS: the JetBrains Air chat — agent steps as flat rows, prompt cards, Plan, error lines. */
export default function contributeAir(client: PluginClientContext): PluginCleanup {
  const cleanups = [...addAirChat(client), ...addAirItems(client)];
  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}
