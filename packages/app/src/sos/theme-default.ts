import type { PluginThemeOption } from "@/plugins/themes";
import { PLUGIN_THEME_PREFERENCE } from "@/styles/theme";
import { SOS_DEFAULT_THEME_ID } from "./themes";

const SOS_DEFAULT_OPTION_ID = `sos/theme/${SOS_DEFAULT_THEME_ID}`;

/**
 * SOS: the theme Paseo Sos paints. A contributed theme the user picked wins; an explicit built-in
 * Light or Dark wins; everything else, including the default "auto" and a picked theme that no
 * longer exists, is Air Dark. Upstream follows the OS here, which made every launch light.
 */
export function resolveSosTheme(
  options: readonly PluginThemeOption[],
  preference: string,
  pluginThemeId: string | null,
): PluginThemeOption | null {
  const fallback = options.find((option) => option.id === SOS_DEFAULT_OPTION_ID) ?? null;
  if (preference === PLUGIN_THEME_PREFERENCE) {
    return options.find((option) => option.id === pluginThemeId) ?? fallback;
  }
  if (preference === "auto") return fallback;
  return null;
}
