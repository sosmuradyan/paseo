import type { PluginClientContext, PluginTimelineItemProps } from "@getpaseo/plugin/client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { PressHighlight } from "@/components/ui/press-highlight";
import { copyText, Icon } from "@/plugins/react-native/ui";
import { z } from "zod";

// Air draws your prompt as a full-width, left-aligned card rather than a right-hand bubble,
// the agent's task list as a "Plan" checklist, and errors as a quiet red line.

const PROMPT = { kind: "air-prompt", version: 1 } as const;
const PLAN = { kind: "air-plan", version: 1 } as const;
const ERROR = { kind: "air-error", version: 1 } as const;

const promptSchema = z.object({ text: z.string() });
const planSchema = z.object({
  items: z.array(
    z.object({ text: z.string(), state: z.enum(["pending", "in_progress", "completed"]) }),
  ),
});
const errorSchema = z.object({ message: z.string() });

const COLLAPSED_LINES = 12;

export function addAirItems(client: PluginClientContext) {
  return [
    client.addTimelineRenderer({ ...PROMPT, schema: promptSchema, Component: PromptCard }),
    client.addTimelineRenderer({ ...PLAN, schema: planSchema, Component: PlanList }),
    client.addTimelineRenderer({ ...ERROR, schema: errorSchema, Component: ErrorRow }),
    client.addTimelineTransformer({
      id: "air-prompt",
      query: { itemType: "user_message" },
      transform: ({ item }) => {
        // Paseo's own bubble shows attached images; keep it for those.
        if (item.images?.length || !item.text.trim()) return undefined;
        return { items: [{ type: "plugin", id: "prompt", ...PROMPT, data: { text: item.text } }] };
      },
    }),
    client.addTimelineTransformer({
      id: "air-plan",
      query: { itemType: "todo" },
      transform: ({ item }) => {
        if (!item.items.length) return undefined;
        const items = item.items.map((task) => ({
          text: task.status === "in_progress" && task.activeForm ? task.activeForm : task.text,
          state: task.completed ? ("completed" as const) : (task.status ?? "pending"),
        }));
        return { items: [{ type: "plugin", id: "plan", ...PLAN, data: { items } }] };
      },
    }),
    client.addTimelineTransformer({
      id: "air-error",
      query: { itemType: "error" },
      transform: ({ item }) => ({
        items: [{ type: "plugin", id: "error", ...ERROR, data: { message: item.message } }],
      }),
    }),
  ];
}

function PromptCard({ item }: PluginTimelineItemProps<z.output<typeof promptSchema>>) {
  const [hover, setHover] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const text = item.data.text.trim();
  const long = text.split("\n").length > COLLAPSED_LINES || text.length > 900;
  const hoverIn = useCallback(() => setHover(true), []);
  const hoverOut = useCallback(() => setHover(false), []);
  const toggle = useCallback(() => setExpanded((value) => !value), []);
  const showFooter = long || hover;
  return (
    <View style={styles.prompt} onPointerEnter={hoverIn} onPointerLeave={hoverOut}>
      <Text
        selectable
        numberOfLines={long && !expanded ? COLLAPSED_LINES : undefined}
        style={styles.promptText}
      >
        {text}
      </Text>
      <View style={[styles.promptFooter, showFooter && styles.promptFooterShown]}>
        {long ? (
          <PressHighlight onPress={toggle}>
            <Text style={styles.link}>{expanded ? "Show less" : "Show more"}</Text>
          </PressHighlight>
        ) : null}
        {hover ? <CopyButton text={text} /> : null}
      </View>
    </View>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const copy = useCallback(() => {
    void copyText(text).then(() => {
      setCopied(true);
      timer.current = setTimeout(() => setCopied(false), 1200);
      return undefined;
    });
  }, [text]);
  return (
    <PressHighlight accessibilityLabel="Copy prompt" onPress={copy} style={styles.copy}>
      <Icon name={copied ? "Check" : "Copy"} size={14} color={styles.muted.color} />
    </PressHighlight>
  );
}

type PlanTask = z.output<typeof planSchema>["items"][number];

function PlanList({ item }: PluginTimelineItemProps<z.output<typeof planSchema>>) {
  const [open, setOpen] = useState(true);
  const toggle = useCallback(() => setOpen((value) => !value), []);
  const done = item.data.items.filter((task) => task.state === "completed").length;
  return (
    <View style={styles.plan}>
      <PressHighlight onPress={toggle} style={styles.planHeader}>
        <Icon name="ListChecks" size={14} color={styles.muted.color} />
        <Text style={styles.planTitle}>Plan</Text>
        <Text style={styles.planCount}>
          {done}/{item.data.items.length}
        </Text>
        <Icon name={open ? "ChevronDown" : "ChevronRight"} size={14} color={styles.muted.color} />
      </PressHighlight>
      {open ? item.data.items.map((task) => <PlanRow key={task.text} task={task} />) : null}
    </View>
  );
}

function planIcon(state: PlanTask["state"]): { name: string; color: string } {
  if (state === "completed") return { name: "CircleCheck", color: styles.success.color };
  if (state === "in_progress") return { name: "CircleDot", color: styles.accent.color };
  return { name: "Circle", color: styles.muted.color };
}

function PlanRow({ task }: { task: PlanTask }) {
  const icon = planIcon(task.state);
  return (
    <View style={styles.planRow}>
      <View style={styles.planIcon}>
        <Icon name={icon.name} size={14} color={icon.color} />
      </View>
      <Text
        style={[
          styles.planText,
          task.state === "in_progress" && styles.planTextActive,
          task.state === "completed" && styles.planTextDone,
        ]}
      >
        {task.text}
      </Text>
    </View>
  );
}

function ErrorRow({ item }: PluginTimelineItemProps<z.output<typeof errorSchema>>) {
  return (
    <View style={styles.error}>
      <View style={styles.planIcon}>
        <Icon name="CircleAlert" size={14} color={styles.danger.color} />
      </View>
      <Text selectable style={styles.errorText}>
        {item.data.message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  // Air's prompt: a full-width rounded block a step lighter than the panel, no border.
  prompt: {
    marginTop: 18,
    marginBottom: 10,
    borderRadius: 8,
    backgroundColor: theme.colors.surface2,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  promptText: { color: theme.colors.foreground, fontSize: 15, lineHeight: 23 },
  promptFooter: { flexDirection: "row", alignItems: "center" },
  promptFooterShown: { minHeight: 22, marginTop: 4 },
  link: { color: theme.colors.accent, fontSize: 12 },
  copy: { marginLeft: "auto", padding: 2, borderRadius: 4 },
  plan: { marginVertical: 6 },
  planHeader: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 2 },
  planTitle: { color: theme.colors.foreground, opacity: 0.82, fontSize: 15, lineHeight: 24 },
  planCount: { color: theme.colors.foregroundMuted, fontSize: 15, lineHeight: 24 },
  planRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingLeft: 2,
    paddingVertical: 1,
  },
  planIcon: { paddingTop: 4 },
  planText: { flex: 1, fontSize: 13, lineHeight: 22, color: theme.colors.foregroundMuted },
  planTextActive: { color: theme.colors.foreground },
  planTextDone: { textDecorationLine: "line-through" },
  error: { flexDirection: "row", alignItems: "flex-start", gap: 6, marginVertical: 4 },
  errorText: { flex: 1, color: theme.colors.statusDanger, fontSize: 15, lineHeight: 24 },
  muted: { color: theme.colors.foregroundMuted },
  accent: { color: theme.colors.accent },
  success: { color: theme.colors.statusSuccess },
  danger: { color: theme.colors.statusDanger },
}));
