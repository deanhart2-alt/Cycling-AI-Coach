/**
 * Shared design tokens — import these everywhere instead of using raw numbers.
 * Changing a value here propagates to all screens automatically.
 */

export const D = {
  /** Border radius scale */
  radius: {
    xs:   6,   // type badges, zone badges, small chips
    sm:   10,  // icon boxes, minor UI
    md:   12,  // inputs, check-in options, minor cards
    lg:   14,  // primary cards, buttons, day cards
    xl:   16,  // large cards (check-in card, workout actions)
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
    fontWeight: '600' as const,
    letterSpacing: 1.5,
    marginBottom: 12,
    fontFamily: 'Inter_600SemiBold',
  },

  /** Standard stat row paddingVertical */
  statRowPad: 16,
} as const;
