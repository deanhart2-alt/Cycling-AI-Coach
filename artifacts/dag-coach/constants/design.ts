/**
 * Shared design tokens — import D and DAG everywhere.
 * Changing a value here propagates to all screens automatically.
 *
 * CARD SURFACE RULE: Use #111111 — never rgba(brand-colour, opacity) over black.
 * rgba(orange, 0.30) over #050505 = #501E04 (brown/burgundy). Banned.
 */

export const D = {
  /** Border radius scale */
  radius: {
    xs:   6,   // type badges, small chips
    sm:   12,  // inputs, minor banners
    md:   14,  // cards, buttons
    lg:   16,  // large overlays, section containers
    xl:   20,  // hero cards, gradient cards
    full: 999, // pills, avatars
  },

  /** Internal card padding */
  cardPad: 18,

  /** Gap between major sections */
  sectionGap: 28,

  /** Standard body line height */
  bodyLine: 20,

  /** Standard section label style (spread into StyleSheet) */
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700' as const,
    letterSpacing: 1.8,
    marginBottom: 14,
    fontFamily: 'Inter_700Bold',
  },

  /** Standard stat row paddingVertical */
  statRowPad: 16,
} as const;

/** DAG Coach gradient — use ONLY for the single hero element on each screen */
export const DAG = {
  /** Hot Pink → Bright Orange → Golden Yellow — 3-stop gradient, no red zone */
  gradient: ['#FF008C', '#FF7A00', '#FFD400'] as const,
  gradientLocations: [0, 0.55, 1.0] as const,
  /** Gradient direction: horizontal left→right (matches logo sweep) */
  start: { x: 0, y: 0.5 } as const,
  end:   { x: 1, y: 0.5 } as const,
  /** Brand colours — exact DAG Coach brand spec */
  pink:   '#FF008C',
  orange: '#FF7A00',
  yellow: '#FFD400',
  black:  '#050505',
  white:  '#FFFFFF',
  /**
   * Card surface — dark grey, not rgba-over-black.
   * rgba(orange, 0.26) over #050505 = #3D1800 (maroon). Use #111111 instead.
   */
  warmCard:   '#111111',
  /** Alias */
  orangeCard: '#111111',
} as const;
