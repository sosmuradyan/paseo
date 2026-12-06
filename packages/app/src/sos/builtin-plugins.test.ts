import { describe, expect, it, vi } from "vitest";

vi.mock("./air", () => ({ default: () => () => undefined }));

const { withSosBuiltinPlugins } = await import("./builtin-plugins");

describe("withSosBuiltinPlugins", () => {
  it("adds the built-in Air chat with a current Paseo requirement", () => {
    const bots: { id: string; clientBundle: string; requirements?: { paseo?: string } } = {
      id: "bots",
      clientBundle: "x",
    };
    const catalog = withSosBuiltinPlugins([bots], true);
    expect(catalog.map((entry) => entry.id)).toEqual(["bots", "sos-air"]);
    expect(catalog[1]?.requirements?.paseo).toBe(">=0.19.0");
  });

  it("leaves phones and the browser build stock", () => {
    expect(withSosBuiltinPlugins([{ id: "sos", clientBundle: "old" }], false)).toHaveLength(1);
  });

  it("drops the retired sos plugin so its rows never draw twice", () => {
    const catalog = withSosBuiltinPlugins([{ id: "sos", clientBundle: "old" }], true);
    expect(catalog.map((entry) => entry.id)).toEqual(["sos-air"]);
  });
});
