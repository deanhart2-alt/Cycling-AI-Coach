/**
 * Shared design tokens — import D and DAG everywhere.
 * Changing a value here propagates to all screens automatically.
 */

export const D = {
  /** Border radius scale */
  radius: {
    xs:   6,   // type badges, small chips
    sm:   10,  // icon boxes, minor UI
    md:   12,  // inputs, minor cards
    lg:   16,  // primary cards, day cards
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
  statRowPad: 18,
} as const;

/** DAG Coach gradient — use ONLY for the single hero element on each screen */
export const DAG = {
  /** Hot Pink → Bright Orange → Golden Yellow — matches official logo */
  gradient: ['#FF008C', '#FF7A00', '#FFD400'] as const,
  /** Gradient direction: horizontal left→right (matches logo sweep) */
  start: { x: 0, y: 0.5 } as const,
  end:   { x: 1, y: 0.5 } as const,
  /** Brand colours */
  pink:   '#FF008C',
  orange: '#FF7A00',
  yellow: '#FFD400',
  black:  '#050505',
  white:  '#FFFFFF',
  /** Standard orange surface card — bright orange tint, NOT dark/maroon */
  warmCard:   'rgba(255, 122, 0, 0.22)',
  /** Alias */
  orangeCard: 'rgba(255, 122, 0, 0.22)',
} as const;
