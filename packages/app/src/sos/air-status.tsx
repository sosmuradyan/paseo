import { memo, useMemo, type ReactNode } from "react";
import { View } from "react-native";
import CircleAlert from "lucide-react-native/icons/circle-alert";
import CircleDashed from "lucide-react-native/icons/circle-dashed";
import { StyleSheet, withUnistyles } from "react-native-unistyles";
import { useProviderIcon } from "@/components/provider-icons";
import { WaitingRingIcon } from "@/components/status-ring/waiting";
import { useSessionStore } from "@/stores/session-store";
import type { Theme } from "@/styles/theme";
import type { SidebarStateBucket } from "@/utils/sidebar-agent-state";
import { SOS_AIR_GLYPH_SIZE } from "./air-spinner-styles";
import { SosAirSpinner } from "./air-spinner";

// SOS: JetBrains Air's session status marks, drawn in the slot Paseo's sidebar row already
// reserves for status. Every Paseo state keeps its own mark; only the drawing changes:
//
//   running      → Air's open spinner (Paseo: blue ring)
//   needs_input  → Air's dashed circle, amber (Paseo: filled amber alert)
//   waiting      → a still grey dashed ring (Paseo: still blue dashed ring): its turn ended, but
//                  work it started is still going. Amber dashes stay "input required".
//   failed       → outlined red alert, as on Air mobile (Paseo: kind icon + red dot)
//   attention    → Air's blue unread dot (Paseo: green dot)
//   done         → the agent's own logo, muted, as Air shows a read session (Paseo: faint dot)
//
// The state itself still comes from Paseo (`deriveAgentStateBucket`), so the marks change when
// the sidebar would, and the workspace's hover card, title and accessibility stay upstream's.

const warningIcon = (theme: Theme) => ({ color: theme.colors.statusDotWarning });
const dangerIcon = (theme: Theme) => ({ color: theme.colors.statusDotDanger });
const mutedIcon = (theme: Theme) => ({ color: theme.colors.foregroundMuted });
const ThemedCircleDashed = withUnistyles(CircleDashed);
const ThemedCircleAlert = withUnistyles(CircleAlert);
const ThemedWaitingRing = withUnistyles(WaitingRingIcon);

export const SOS_AIR_STATUS_LABEL: Record<SidebarStateBucket, string> = {
  running: "In progress",
  needs_input: "Input required",
  waiting: "Waiting for background work",
  failed: "Failed",
  attention: "Unread",
  done: "Idle",
};

/** The provider of the agent whose state the workspace row shows. */
function useWorkspaceProvider(serverId: string, workspaceId: string): string | null {
  return useSessionStore((state) => {
    const session = state.sessions[serverId];
    const agentId = session?.workspaceAgentActivity.get(workspaceId)?.agentId;
    return (agentId ? session?.agents.get(agentId)?.provider : null) ?? null;
  });
}

export function SosAirStatusGlyph({ bucket }: { bucket: SidebarStateBucket | "loading" }) {
  switch (bucket) {
    case "loading":
    case "running":
      return <SosAirSpinner />;
    case "needs_input":
      return (
        <ThemedCircleDashed size={SOS_AIR_GLYPH_SIZE} strokeWidth={2.25} uniProps={warningIcon} />
      );
    case "waiting":
      return <ThemedWaitingRing size={SOS_AIR_GLYPH_SIZE} uniProps={mutedIcon} />;
    case "failed":
      return <ThemedCircleAlert size={SOS_AIR_GLYPH_SIZE} strokeWidth={2} uniProps={dangerIcon} />;
    case "attention":
      return <View style={styles.unreadDot} />;
    case "done":
      return <View style={styles.idleDot} />;
  }
}

export const SosAirWorkspaceStatus = memo(function SosAirWorkspaceStatus({
  serverId,
  workspaceId,
  bucket,
  loading,
  reserveIdleSpace,
}: {
  serverId: string;
  workspaceId: string;
  bucket: SidebarStateBucket;
  loading: boolean;
  reserveIdleSpace: boolean;
}) {
  const state = loading ? "loading" : bucket;
  let mark: ReactNode = null;
  if (state !== "done") mark = <SosAirStatusGlyph bucket={state} />;
  else if (reserveIdleSpace) mark = <IdleAgentMark serverId={serverId} workspaceId={workspaceId} />;
  return (
    <View
      style={styles.slot}
      testID={`workspace-status-indicator-${state}`}
      accessibilityLabel={loading ? "Starting" : SOS_AIR_STATUS_LABEL[bucket]}
    >
      {mark}
    </View>
  );
});

function IdleAgentMark({ serverId, workspaceId }: { serverId: string; workspaceId: string }) {
  const provider = useWorkspaceProvider(serverId, workspaceId);
  if (!provider) return <SosAirStatusGlyph bucket="done" />;
  return <ProviderMark provider={provider} serverId={serverId} />;
}

function ProviderMark({ provider, serverId }: { provider: string; serverId: string }) {
  const Icon = useProviderIcon(provider, serverId);
  const Themed = useMemo(() => withUnistyles(Icon, mutedIcon), [Icon]);
  return (
    <View style={styles.providerMark}>
      <Themed size={SOS_AIR_GLYPH_SIZE} />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  slot: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.accent,
  },
  idleDot: {
    width: 6,
    height: 6,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.foregroundExtraMuted,
    opacity: 0.3,
  },
  providerMark: {
    opacity: 0.75,
  },
}));
