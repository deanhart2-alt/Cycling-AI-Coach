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
  /** Pink → Orange → Yellow */
  gradient: ['#FF007F', '#FF6A00', '#FFD400'] as const,
  /** Gradient direction: diagonal */
  start: { x: 0, y: 0 } as const,
  end:   { x: 1, y: 1 } as const,
  /** Brand colours */
  pink:   '#FF007F',
  orange: '#FF6A00',
  yellow: '#FFD400',
  black:  '#050505',
  white:  '#FFFFFF',
  /** Warm dark card for non-hero items (orange warmth without full brightness) */
  warmCard: '#161106',
  /** Slightly lighter warm card */
  warmCardAlt: '#1C1600',
} as const;
