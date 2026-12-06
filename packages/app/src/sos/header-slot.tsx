import { useCallback, type ComponentProps, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { create } from "zustand";
import { ScreenHeader } from "@/components/headers/screen-header";
import { isWeb } from "@/constants/platform";
import { resolveWorkspaceActionPlacement, useWindowLayout } from "@/window-layout";
import { useSosShellEnabled } from "./shell-enabled";

type SlotName = "left" | "right";

interface HeaderSlotState {
  left: HTMLElement | null;
  right: HTMLElement | null;
  setSlot: (name: SlotName, element: HTMLElement | null) => void;
}

const useHeaderSlotStore = create<HeaderSlotState>((set) => ({
  left: null,
  right: null,
  setSlot: (name, element) => set({ [name]: element }),
}));

/** Ref callback for the toolbar's left/right containers. React Native Web refs are DOM nodes. */
export function useSosHeaderSlotRef(name: SlotName): (node: unknown) => void {
  const setSlot = useHeaderSlotStore((state) => state.setSlot);
  return useCallback(
    (node: unknown) => setSlot(name, isWeb && node instanceof HTMLElement ? node : null),
    [name, setSlot],
  );
}

type ScreenHeaderProps = ComponentProps<typeof ScreenHeader>;

/**
 * Drop-in for the workspace `ScreenHeader`. With the shell on, the focused workspace
 * portals its header actions into the toolbar so every upstream control keeps its own
 * React context. The left side's title and project row are replaced by the toolbar's project
 * and branch widgets and the status bar breadcrumb; its workspace menu (Import agent, Copy
 * path, Copy branch name, Setup) goes to the toolbar's left slot unless upstream already shows
 * it in the vertical action bar. Retained background workspaces render nothing.
 */
export function SosWorkspaceHeader({
  active,
  menu,
  ...props
}: ScreenHeaderProps & { active: boolean; menu: ReactNode }) {
  const enabled = useSosShellEnabled();
  const left = useHeaderSlotStore((state) => state.left);
  const right = useHeaderSlotStore((state) => state.right);
  const menuInBar = resolveWorkspaceActionPlacement(useWindowLayout()) === "vertical-bar";
  if (!enabled || !isWeb) {
    return <ScreenHeader {...props} />;
  }
  if (!active) {
    return null;
  }
  return (
    <>
      {left && menu && !menuInBar ? createPortal(menu, left) : null}
      {right && props.right ? createPortal(props.right, right) : null}
    </>
  );
}
