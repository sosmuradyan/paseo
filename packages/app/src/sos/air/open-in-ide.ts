import { listDesktopOpenTargets, openDesktopTarget } from "@/workspace/desktop-open-targets";

// SOS: Air's file links open the file in a JetBrains IDE. The retired paseo-sos plugin ran
// `open -a` on the daemon; Paseo Sos asks its own desktop editor bridge instead.
const JETBRAINS = /webstorm|intellij|pycharm|goland|rustrover|phpstorm|clion|rider|rubymine|fleet/i;

function parentDirectory(path: string): string {
  const index = path.lastIndexOf("/");
  return index > 0 ? path.slice(0, index) : path;
}

/** Opens `path` in the first JetBrains editor found, else the first editor. Returns its name. */
export async function openInJetBrains(path: string): Promise<string> {
  const workspacePath = parentDirectory(path);
  const editors = (await listDesktopOpenTargets({ workspacePath })).filter(
    (target) => target.kind === "editor",
  );
  const editor = editors.find((target) => JETBRAINS.test(target.label)) ?? editors[0];
  if (!editor) throw new Error("No editor found to open this file");
  await openDesktopTarget({ editorId: editor.id, workspacePath, filePath: path });
  return editor.label;
}
