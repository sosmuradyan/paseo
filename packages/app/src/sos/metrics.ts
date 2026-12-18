// SOS: JetBrains Islands geometry (Island.arc 20 → 10px radius, Island.borderWidth 6).
export const SOS_ISLAND_RADIUS = 10;
export const SOS_ISLAND_GAP = 6;
export const SOS_TOOLBAR_HEIGHT = 40;
export const SOS_STATUS_BAR_HEIGHT = 26;
export const SOS_STRIPE_WIDTH = 32;

/** What the shell takes from the window, for upstream's layout solver (`shell-layout/solver.ts`). */
export const SOS_SHELL_FRAME = {
  width: SOS_STRIPE_WIDTH + SOS_ISLAND_GAP * 2,
  height: SOS_TOOLBAR_HEIGHT + SOS_STATUS_BAR_HEIGHT,
  gap: SOS_ISLAND_GAP,
} as const;
