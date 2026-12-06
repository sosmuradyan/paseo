import type { PluginCleanup } from "@getpaseo/plugin";
import type { PluginClientContext } from "@getpaseo/plugin/client";
import { getIsElectron } from "@/constants/platform";
import contributeAir from "./air";

/**
 * SOS: plugin code built into Paseo Sos. The JetBrains Air chat used to be the separately
 * installed `sos` plugin; it now runs through the same plugin registry on every host, with no
 * daemon install, bundle download or execution approval.
 */
export const SOS_BUILTIN_PLUGINS: ReadonlyMap<
  string,
  (client: PluginClientContext) => PluginCleanup
> = new Map([["sos-air", contributeAir]]);

/** The retired daemon plugin; its catalog entry is ignored so its rows never draw twice. */
const RETIRED_PLUGIN_IDS = new Set(["sos"]);

/** Bumped when the built-in code changes shape, so cached timeline projections refresh. */
const BUILTIN_BUNDLE = "sos-builtin:2";

export function withSosBuiltinPlugins<
  T extends { id: string; clientBundle?: string; requirements?: { paseo?: string } },
>(catalog: T[], desktop: boolean = getIsElectron()): T[] {
  // The Air chat belongs to the desktop shell; phones and the browser build stay stock.
  if (!desktop) return catalog;
  const entries = catalog.filter(
    (entry) => !RETIRED_PLUGIN_IDS.has(entry.id) && !SOS_BUILTIN_PLUGINS.has(entry.id),
  );
  for (const id of SOS_BUILTIN_PLUGINS.keys()) {
    // A catalog entry without `requirements.paseo` counts as a pre-0.8 plugin and is refused.
    entries.push({ id, clientBundle: BUILTIN_BUNDLE, requirements: { paseo: ">=0.19.0" } } as T);
  }
  return entries;
}
