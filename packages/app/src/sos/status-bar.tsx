import { ChevronRight, GitBranch, Server } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { ProjectIconView } from "@/components/project-icon-view";
import { useProviderIcon } from "@/components/provider-icons";
import { useAggregatedAgents } from "@/hooks/use-aggregated-agents";
import { usedPercent } from "@/usage/model";
import { useHostUsage } from "@/usage/queries";
import { useHostRuntimeIsConnected } from "@/runtime/host-runtime";
import type { Theme } from "@/styles/theme";
import { resolveAppVersion } from "@/utils/app-version";
import { projectIconPlaceholderLabelFromDisplayName } from "@/utils/project-display-name";
import { SOS_STATUS_BAR_HEIGHT } from "./metrics";
import {
  useSosActiveWorkspace,
  useSosCheckout,
  useSosFocusedAgentId,
  useSosProjects,
} from "./use-shell-data";

const ThemedChevronRight = withUnistyles(ChevronRight);
const ThemedGitBranch = withUnistyles(GitBranch);
const ThemedServer = withUnistyles(Server);
const mutedIcon = (theme: Theme) => ({ color: theme.colors.foregroundMuted });
const extraMutedIcon = (theme: Theme) => ({ color: theme.colors.foregroundExtraMuted });

const MAX_USAGE_PROVIDERS = 2;

export function SosStatusBar() {
  const { selection, workspace, serverId, host, workspaceKey } = useSosActiveWorkspace();
  const { current: project } = useSosProjects(
    selection?.serverId ?? null,
    selection?.workspaceId ?? null,
  );
  const isConnected = useHostRuntimeIsConnected(serverId ?? "");
  const { branch } = useSosCheckout(serverId, workspace?.workspaceDirectory ?? null);
  const agent = useSosFocusedAgent(serverId, workspaceKey);
  const projectName = workspace?.projectCustomName || workspace?.projectDisplayName || null;
  const workspaceName = workspace ? workspace.title || workspace.name : null;
  const version = resolveAppVersion();

  return (
    <View style={styles.bar}>
      <View style={styles.crumbs}>
        {projectName ? (
          <View style={styles.crumbItem}>
            {project ? (
              <ProjectIconView
                iconDataUri={null}
                initial={projectIconPlaceholderLabelFromDisplayName(projectName)
                  .slice(0, 1)
                  .toUpperCase()}
                projectViewKey={project.viewKey}
                size={12}
                textStyle={styles.crumbBadgeText}
              />
            ) : null}
            <Text style={styles.crumb}>{projectName}</Text>
          </View>
        ) : null}
        {projectName && workspaceName ? (
          <ThemedChevronRight size={12} uniProps={extraMutedIcon} />
        ) : null}
        {workspaceName ? (
          <View style={styles.crumbItem}>
            <ThemedGitBranch size={12} uniProps={mutedIcon} />
            <Text style={[styles.crumb, !agent && styles.crumbCurrent]} numberOfLines={1}>
              {workspaceName}
            </Text>
          </View>
        ) : null}
        {workspaceName && agent ? (
          <>
            <ThemedChevronRight size={12} uniProps={extraMutedIcon} />
            <View style={styles.crumbItem}>
              <AgentCrumbIcon provider={agent.provider} serverId={serverId} uniProps={mutedIcon} />
              <Text style={[styles.crumb, styles.crumbCurrent]} numberOfLines={1}>
                {agent.title || "New agent"}
              </Text>
            </View>
          </>
        ) : null}
      </View>
      <View style={styles.spacer} />
      {agent?.status === "running" ? <WorkingItem startedAt={agent.startedAt} /> : null}
      <UsageItems serverId={serverId} />
      {branch ? (
        <View style={styles.item}>
          <ThemedGitBranch size={13} uniProps={mutedIcon} />
          <Text style={styles.itemText} numberOfLines={1}>
            {branch}
          </Text>
        </View>
      ) : null}
      {host ? (
        <View style={styles.item}>
          <ThemedServer size={13} uniProps={mutedIcon} />
          <Text style={styles.itemText}>{host.label}</Text>
          <View style={[styles.dot, isConnected ? styles.dotOk : styles.dotOff]} />
        </View>
      ) : null}
      {version ? (
        <View style={styles.item}>
          <Text style={styles.itemText}>{`Paseo ${version}`}</Text>
        </View>
      ) : null}
    </View>
  );
}

function useSosFocusedAgent(serverId: string | null, workspaceKey: string | null) {
  const agentId = useSosFocusedAgentId(workspaceKey);
  const { agents } = useAggregatedAgents();
  const agent = agentId
    ? agents.find((candidate) => candidate.id === agentId && candidate.serverId === serverId)
    : undefined;
  if (!agent) return null;
  const startedAt = agent.turn?.phase === "open" ? agent.turn.startedAt : null;
  return { title: agent.title, status: agent.status, provider: agent.provider, startedAt };
}

function AgentCrumbIconBase({
  provider,
  serverId,
  color,
}: {
  provider: string;
  serverId: string | null;
  color?: string;
}) {
  const Icon = useProviderIcon(provider, serverId);
  return <Icon size={12} color={color ?? "currentColor"} />;
}

const AgentCrumbIcon = withUnistyles(AgentCrumbIconBase);

function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  if (minutes >= 60) return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

/** "Working · 2m 2s" for the focused agent's open turn, ticking once a second. */
function WorkingItem({ startedAt }: { startedAt: Date | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!startedAt) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [startedAt]);
  return (
    <View style={styles.item}>
      <View style={[styles.dot, styles.dotRunning]} />
      <Text style={styles.itemText}>
        {startedAt ? `Working · ${formatElapsed(now - startedAt.getTime())}` : "Working"}
      </Text>
    </View>
  );
}

function UsageItems({ serverId }: { serverId: string | null }) {
  return serverId ? <HostUsageItems serverId={serverId} /> : null;
}

function HostUsageItems({ serverId }: { serverId: string }) {
  const { view } = useHostUsage(serverId);
  if (view.kind !== "ready") {
    return null;
  }
  const items = view.reports
    .flatMap((entry) => {
      const report = entry.report.status === "available" ? entry.report : null;
      const window =
        report?.windows.find((candidate) => candidate.summary && usedPercent(candidate) !== null) ??
        report?.windows.find((candidate) => usedPercent(candidate) !== null);
      return window
        ? [{ id: entry.id, name: entry.sourceLabel, window, usedPct: usedPercent(window) ?? 0 }]
        : [];
    })
    .slice(0, MAX_USAGE_PROVIDERS);

  return (
    <>
      {items.map((item) => {
        const usedPct = Math.round(item.usedPct);
        return (
          <View key={item.id} style={styles.item}>
            <Text style={styles.itemText}>{`${item.name} ${usedPct}%`}</Text>
            <View style={styles.meter}>
              <View
                style={[
                  styles.meterFill,
                  item.window.tone === "danger" && styles.meterDanger,
                  item.window.tone === "warning" && styles.meterWarning,
                  { width: `${Math.min(100, Math.max(0, usedPct))}%` },
                ]}
              />
            </View>
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  bar: {
    height: SOS_STATUS_BAR_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: theme.spacing[3],
    paddingRight: theme.spacing[2],
    gap: theme.spacing[0.5],
  },
  crumbs: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[1],
    minWidth: 0,
    flexShrink: 1,
  },
  crumbItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minWidth: 0,
    flexShrink: 1,
  },
  crumbBadgeText: {
    fontSize: 7,
    fontWeight: "700",
  },
  crumb: {
    color: theme.colors.foregroundMuted,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.ui,
  },
  crumbCurrent: {
    color: theme.colors.foreground,
  },
  spacer: {
    flex: 1,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[1.5],
    height: 22,
    paddingHorizontal: theme.spacing[2],
  },
  itemText: {
    color: theme.colors.foregroundMuted,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.ui,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: theme.borderRadius.full,
  },
  dotRunning: {
    backgroundColor: theme.colors.statusDotRunning,
  },
  dotOk: {
    backgroundColor: theme.colors.statusDotSuccess,
  },
  dotOff: {
    backgroundColor: theme.colors.statusDotDanger,
  },
  meter: {
    width: 32,
    height: 4,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.surface3,
    overflow: "hidden",
  },
  meterFill: {
    height: "100%",
    backgroundColor: theme.colors.foregroundMuted,
  },
  meterWarning: {
    backgroundColor: theme.colors.statusWarning,
  },
  meterDanger: {
    backgroundColor: theme.colors.statusDanger,
  },
}));
