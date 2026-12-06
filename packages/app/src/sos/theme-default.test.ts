import { describe, expect, it } from "vitest";
import type { PluginThemeOption } from "@/plugins/themes";
import { resolveSosTheme } from "./theme-default";

const option = (id: string) => ({ id }) as PluginThemeOption;
const options = [option("sos/theme/jetbrains-air-dark"), option("other/theme/x")];

describe("resolveSosTheme", () => {
  it("opens in Air Dark when the theme follows the system", () => {
    expect(resolveSosTheme(options, "auto", null)?.id).toBe("sos/theme/jetbrains-air-dark");
  });

  it("keeps a contributed theme the user picked", () => {
    expect(resolveSosTheme(options, "plugin", "other/theme/x")?.id).toBe("other/theme/x");
  });

  it("falls back to Air Dark when the picked theme is gone", () => {
    expect(resolveSosTheme(options, "plugin", "gone/theme/y")?.id).toBe(
      "sos/theme/jetbrains-air-dark",
    );
  });

  it("leaves an explicit built-in Light or Dark alone", () => {
    expect(resolveSosTheme(options, "light", null)).toBeNull();
  });
});
