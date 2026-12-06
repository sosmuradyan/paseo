import type { PluginClientContext, PluginTimelineItemProps } from "@getpaseo/plugin/client";
import { Icon, Markdown, useToast } from "@/plugins/react-native/ui";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Platform, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { PressHighlight } from "@/components/ui/press-highlight";
import { openInJetBrains } from "./open-in-ide";
import { z } from "zod";

// JetBrains Air shows agent work as flat, muted one-line rows ("Ran Run tests", "Edited
// validation.js") with no cards; a row opens to show the command output or the diff.
// Paseo hands each tool call and reasoning block to the transformers below, which turn them
// into "step" items drawn by StepRow.

const KIND = "air-step";
const VERSION = 1;
const MAX_BODY = 12_000;

const stepSchema = z.object({
  verb: z.string(),
  target: z.string(),
  status: z.enum(["running", "completed", "failed", "canceled"]),
  body: z.string().nullable(),
  bodyKind: z.enum(["code", "diff", "markdown"]),
  error: z.string().nullable(),
  /** Absolute path of the file a read, edit or write touched; opens in the JetBrains IDE. */
  path: z.string().nullable().default(null),
});
type Step = z.output<typeof stepSchema>;

type Transformer = Parameters<PluginClientContext["addTimelineTransformer"]>[0];
type ToolCall = Extract<
  Parameters<Extract<Transformer, { query: { itemType: "tool_call" } }>["transform"]>[0]["item"],
  { type: "tool_call" }
>;
type Detail = ToolCall["detail"];

function clip(text: string | undefined | null): string | null {
  if (!text) return null;
  return text.length > MAX_BODY
    ? `${text.slice(0, MAX_BODY)}\n… (${text.length - MAX_BODY} more characters)`
    : text;
}

function oneLine(text: string, max = 160): string {
  const line = text.trim().split("\n")[0] ?? "";
  return line.length > max ? `${line.slice(0, max)}…` : line;
}

function fileName(path: string): string {
  const trimmed = path.replace(/\/+$/, "");
  return trimmed.slice(trimmed.lastIndexOf("/") + 1) || path;
}

function shellBody(detail: Extract<Detail, { type: "shell" }>): string {
  return detail.output ? `$ ${detail.command}\n${detail.output}` : `$ ${detail.command}`;
}

function readTarget(detail: Extract<Detail, { type: "read" }>): string {
  const name = fileName(detail.filePath);
  return detail.offset == null ? name : `${name} (from line ${detail.offset})`;
}

function searchBody(detail: Extract<Detail, { type: "search" }>): string | undefined {
  if (detail.content) return detail.content;
  if (detail.filePaths?.length) return detail.filePaths.join("\n");
  return detail.webResults?.map((r) => `${r.title}\n${r.url}`).join("\n\n");
}

function subAgentBody(detail: Extract<Detail, { type: "sub_agent" }>): string | undefined {
  if (detail.log) return detail.log;
  return detail.actions
    ?.map((a) => (a.summary ? `${a.toolName}  ${a.summary}` : a.toolName))
    .join("\n");
}

function errorText(error: unknown): string | null {
  if (error == null) return null;
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

function editDiff(detail: Extract<Detail, { type: "edit" }>): string | null {
  if (detail.unifiedDiff) return detail.unifiedDiff;
  if (detail.oldString == null && detail.newString == null) return null;
  const minus = (detail.oldString ?? "").split("\n").map((line) => `-${line}`);
  const plus = (detail.newString ?? "").split("\n").map((line) => `+${line}`);
  return [...minus, ...plus].join("\n");
}

/** Air's verb, its target, and what opens under the row. */
function describe(
  detail: Detail,
  name: string,
  running: boolean,
): Pick<Step, "verb" | "target" | "body" | "bodyKind"> & { path?: string } {
  const verb = (done: string, doing: string) => (running ? doing : done);
  switch (detail.type) {
    case "shell":
      return {
        verb: verb("Ran", "Running"),
        target: oneLine(detail.command),
        body: clip(shellBody(detail)),
        bodyKind: "code",
      };
    case "read": {
      return {
        verb: verb("Read", "Reading"),
        target: readTarget(detail),
        body: clip(detail.content),
        bodyKind: "code",
        path: detail.filePath,
      };
    }
    case "edit":
      return {
        verb: verb("Edited", "Editing"),
        target: fileName(detail.filePath),
        body: clip(editDiff(detail)),
        bodyKind: "diff",
        path: detail.filePath,
      };
    case "write":
      return {
        verb: verb("Created", "Creating"),
        target: fileName(detail.filePath),
        body: clip(detail.content),
        bodyKind: "code",
        path: detail.filePath,
      };
    case "search": {
      return {
        verb: verb("Searched", "Searching"),
        target: oneLine(detail.query),
        body: clip(searchBody(detail)),
        bodyKind: "code",
      };
    }
    case "fetch":
      return {
        verb: verb("Fetched", "Fetching"),
        target: oneLine(detail.url),
        body: clip(detail.result),
        bodyKind: "markdown",
      };
    case "sub_agent":
      return {
        verb: verb("Delegated", "Delegating"),
        target: oneLine(detail.description ?? detail.subAgentType ?? "sub-agent"),
        body: clip(subAgentBody(detail)),
        bodyKind: "code",
      };
    case "worktree_setup":
      return {
        verb: verb("Set up worktree", "Setting up worktree"),
        target: detail.branchName,
        body: clip(detail.log),
        bodyKind: "code",
      };
    case "plan":
      return { verb: "Planned", target: "", body: clip(detail.text), bodyKind: "markdown" };
    case "plain_text":
      return {
        verb: verb("Used", "Using"),
        target: detail.label ?? toolLabel(name),
        body: clip(detail.text),
        bodyKind: "markdown",
      };
    case "unknown": {
      const dump = (value: unknown) => (value === undefined ? "" : JSON.stringify(value, null, 2));
      const body = [dump(detail.input), dump(detail.output)].filter(Boolean).join("\n\n");
      return {
        verb: verb("Used", "Using"),
        target: toolLabel(name),
        body: clip(body),
        bodyKind: "code",
      };
    }
  }
}

// Tools other plugins draw as their own cards (progress, bots, Composio sign-ins) and plans,
// which keep Paseo's approval UI, stay untouched. Everything else becomes an Air row.
const FOREIGN_TOOL =
  /(^|__|\.)(progress_[a-z_]+|bots(__|\.|_)[a-z_]+|COMPOSIO_MANAGE_CONNECTIONS|render_ui)$/;

function ownsToolCall(item: ToolCall): boolean {
  // plan keeps Paseo's approval UI; plain_text rows are Paseo's own notes (agent messages,
  // background tasks) and lose meaning as a one-line "Used …".
  if (item.detail.type === "plan" || item.detail.type === "plain_text") return false;
  return !FOREIGN_TOOL.test(item.name.trim());
}

/** "mcp__cua-computer-use__get_window_state" → "cua-computer-use › get window state". */
function toolLabel(name: string): string {
  const parts = name
    .trim()
    .replace(/^mcp__/, "")
    .split("__");
  const tool = (parts.pop() ?? name).replace(/_/g, " ");
  return parts.length ? `${parts.join(" ")} › ${tool}` : tool;
}

export function addAirChat(client: PluginClientContext) {
  return [
    client.addTimelineRenderer({
      kind: KIND,
      version: VERSION,
      schema: stepSchema,
      Component: StepRow,
    }),
    client.addTimelineTransformer({
      id: "air-tool-call",
      query: { itemType: "tool_call" },
      transform: ({ item }) => {
        if (!ownsToolCall(item)) return undefined;
        const { path, ...described } = describe(item.detail, item.name, item.status === "running");
        const step: Step = {
          ...described,
          path: path ?? null,
          status: item.status,
          error: item.status === "failed" ? clip(errorText(item.error)) : null,
        };
        return {
          items: [{ type: "plugin", id: item.callId, kind: KIND, version: VERSION, data: step }],
        };
      },
    }),
    client.addTimelineTransformer({
      id: "air-reasoning",
      query: { itemType: "reasoning" },
      transform: ({ item, phase }) => {
        if (!item.text.trim()) return { items: [] };
        const step: Step = {
          verb: phase === "streaming" ? "Thinking" : "Thought",
          target: "",
          status: phase === "streaming" ? "running" : "completed",
          body: clip(item.text),
          bodyKind: "markdown",
          error: null,
          path: null,
        };
        return { items: [{ type: "plugin", kind: KIND, version: VERSION, data: step }] };
      },
    }),
  ];
}

/** `#RRGGBB` at the given opacity; other color formats pass through unchanged. */
function tint(color: string, alpha: number): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color;
  const hex = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, "0");
  return color + hex;
}

function StepRow({ item }: PluginTimelineItemProps<Step>) {
  const step = item.data;
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const failed = step.status === "failed";
  const expandable = Boolean(step.body || step.error);
  const toggle = useCallback(() => setOpen((value) => !value), []);
  const hoverIn = useCallback(() => setHover(true), []);
  const hoverOut = useCallback(() => setHover(false), []);
  return (
    <View style={styles.step}>
      <PressHighlight
        disabled={!expandable}
        onPress={toggle}
        onHoverIn={hoverIn}
        onHoverOut={hoverOut}
        style={styles.stepRow}
      >
        <Shimmer active={step.status === "running"}>
          <Text numberOfLines={1} style={styles.stepLine}>
            <Text style={[styles.verb, hover && styles.verbHover, failed && styles.danger]}>
              {step.verb}
            </Text>
            {step.target ? (
              <Text
                style={[
                  styles.target,
                  hover && styles.targetHover,
                  step.status === "canceled" && styles.canceled,
                ]}
              >
                {" "}
                {step.target}
              </Text>
            ) : null}
          </Text>
        </Shimmer>
        {failed ? <Text style={styles.failedTag}>failed</Text> : null}
        {expandable && (hover || open) ? <StepChevron open={open} /> : null}
      </PressHighlight>
      {open ? <StepBody step={step} /> : null}
    </View>
  );
}

function StepChevron({ open }: { open: boolean }) {
  return <Icon name={open ? "ChevronDown" : "ChevronRight"} size={14} color={styles.muted.color} />;
}

/** Air's moving highlight on a step that is still running, as a soft pulse. */
function Shimmer({ active, children }: { active: boolean; children: ReactNode }) {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!active) {
      pulse.setValue(1);
      return;
    }
    const step = (toValue: number) =>
      Animated.timing(pulse, {
        toValue,
        duration: 700,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: Platform.OS !== "web",
      });
    const loop = Animated.loop(Animated.sequence([step(0.4), step(1)]));
    loop.start();
    return () => loop.stop();
  }, [active, pulse]);
  const style = useMemo(() => [styles.shimmer, { opacity: pulse }], [pulse]);
  return <Animated.View style={style}>{children}</Animated.View>;
}

function StepBody({ step }: { step: Step }) {
  const body = step.body;
  return (
    <View style={styles.body}>
      {step.path ? <FileHeader step={step} /> : null}
      {step.error ? (
        <Text selectable style={styles.bodyError}>
          {step.error}
        </Text>
      ) : null}
      {body && step.bodyKind === "markdown" ? (
        <View style={styles.bodyMarkdown}>
          <Markdown>{body}</Markdown>
        </View>
      ) : null}
      {body && step.bodyKind === "code" ? (
        <Text selectable style={styles.bodyCode}>
          {body}
        </Text>
      ) : null}
      {body && step.bodyKind === "diff" ? <Diff text={body} /> : null}
    </View>
  );
}

function fileAction(step: Step): string {
  if (step.bodyKind === "diff") return "Edit";
  return step.verb.startsWith("Creat") ? "Create" : "Read";
}

/** "Edit validation.js", the file name opening the file in the JetBrains IDE, like Air's link. */
function FileHeader({ step }: { step: Step }) {
  const toast = useToast();
  const [hover, setHover] = useState(false);
  const path = step.path ?? "";
  const hoverIn = useCallback(() => setHover(true), []);
  const hoverOut = useCallback(() => setHover(false), []);
  const open = useCallback(() => {
    openInJetBrains(path)
      .then((app) => toast.show(`Opened in ${app}`))
      .catch((error: unknown) =>
        toast.error(error instanceof Error ? error.message : String(error)),
      );
  }, [path, toast]);
  return (
    <View style={styles.fileHeader}>
      <Text style={styles.fileAction}>{fileAction(step)}</Text>
      <PressHighlight onHoverIn={hoverIn} onHoverOut={hoverOut} onPress={open}>
        <Text style={[styles.fileLink, hover && styles.fileLinkHover]}>{fileName(path)}</Text>
      </PressHighlight>
      <Text numberOfLines={1} style={styles.filePath}>
        {path}
      </Text>
    </View>
  );
}

interface DiffLine {
  kind: "add" | "remove" | "context" | "hunk";
  text: string;
  oldNo: number | null;
  newNo: number | null;
  /** Position in the preview, a stable key because the preview never reorders. */
  key: string;
}

/** Numbers each line from the `@@ -a,b +c,d @@` headers; a bare +/- list starts at line 1. */
function numberDiff(text: string): DiffLine[] {
  const lines: Omit<DiffLine, "key">[] = [];
  let oldNo = 1;
  let newNo = 1;
  for (const line of text.split("\n")) {
    if (
      line.startsWith("+++") ||
      line.startsWith("---") ||
      line.startsWith("diff ") ||
      line.startsWith("index ")
    )
      continue;
    const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
    if (hunk) {
      oldNo = Number(hunk[1]);
      newNo = Number(hunk[2]);
      if (lines.length) lines.push({ kind: "hunk", text: "⋯", oldNo: null, newNo: null });
      continue;
    }
    if (line.startsWith("+"))
      lines.push({ kind: "add", text: line.slice(1), oldNo: null, newNo: newNo++ });
    else if (line.startsWith("-"))
      lines.push({ kind: "remove", text: line.slice(1), oldNo: oldNo++, newNo: null });
    else if (line.startsWith("\\")) continue;
    else
      lines.push({
        kind: "context",
        text: line.startsWith(" ") ? line.slice(1) : line,
        oldNo: oldNo++,
        newNo: newNo++,
      });
  }
  while (
    lines.length &&
    lines[lines.length - 1]!.kind === "context" &&
    !lines[lines.length - 1]!.text
  )
    lines.pop();
  const keyed: DiffLine[] = [];
  for (const line of lines) {
    keyed.push({
      kind: line.kind,
      text: line.text,
      oldNo: line.oldNo,
      newNo: line.newNo,
      key: String(keyed.length),
    });
  }
  return keyed;
}

function diffLineStyle(kind: DiffLine["kind"]) {
  if (kind === "add") return styles.diffAdd;
  if (kind === "remove") return styles.diffRemove;
  return null;
}

/** Air's change preview: two line-number gutters, grey removed lines, green added lines. */
function Diff({ text }: { text: string }) {
  const lines = useMemo(() => numberDiff(text), [text]);
  return (
    <View style={styles.diff}>
      {lines.map((line) => (
        <View key={line.key} style={[styles.diffLine, diffLineStyle(line.kind)]}>
          <Text style={styles.gutter}>{line.oldNo ?? ""}</Text>
          <Text style={styles.gutter}>{line.newNo ?? ""}</Text>
          <Text selectable style={[styles.diffText, line.kind === "hunk" && styles.muted]}>
            {line.text || " "}
          </Text>
        </View>
      ))}
    </View>
  );
}

const MONO = Platform.OS === "web" ? '"JetBrains Mono", Menlo, Monaco, monospace' : "Menlo";

const styles = StyleSheet.create((theme) => ({
  step: { marginVertical: 1 },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  stepLine: { flexShrink: 1, fontSize: 15, lineHeight: 24 },
  verb: { color: theme.colors.foreground, opacity: 0.82 },
  verbHover: { opacity: 1 },
  target: { color: theme.colors.foregroundMuted },
  targetHover: { color: theme.colors.foreground },
  canceled: { textDecorationLine: "line-through" },
  danger: { color: theme.colors.statusDanger },
  failedTag: { color: theme.colors.statusDanger, fontSize: 12 },
  muted: { color: theme.colors.foregroundMuted },
  shimmer: { flexShrink: 1 },
  body: {
    marginTop: 4,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    backgroundColor: theme.colors.surface0,
    overflow: "hidden",
  },
  bodyError: { color: theme.colors.statusDanger, fontFamily: MONO, fontSize: 12, padding: 10 },
  bodyMarkdown: { paddingHorizontal: 12, paddingVertical: 6, opacity: 0.85 },
  bodyCode: {
    color: theme.colors.foreground,
    fontFamily: MONO,
    fontSize: 12,
    lineHeight: 18,
    padding: 10,
  },
  fileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  fileAction: { color: theme.colors.foreground, fontSize: 13 },
  fileLink: { color: theme.colors.accent, fontSize: 13 },
  fileLinkHover: { textDecorationLine: "underline" },
  filePath: { flexShrink: 1, color: theme.colors.foregroundMuted, fontSize: 12 },
  diff: { paddingVertical: 6 },
  diffLine: { flexDirection: "row" },
  diffAdd: { backgroundColor: tint(theme.colors.statusSuccess, 0.2) },
  diffRemove: { backgroundColor: tint(theme.colors.foregroundMuted, 0.22) },
  gutter: {
    width: 34,
    textAlign: "right",
    color: theme.colors.foregroundMuted,
    opacity: 0.7,
    fontFamily: MONO,
    fontSize: 12,
    lineHeight: 20,
  },
  diffText: {
    flex: 1,
    paddingLeft: 14,
    paddingRight: 10,
    fontFamily: MONO,
    fontSize: 12,
    lineHeight: 20,
    color: theme.colors.foreground,
  },
}));
