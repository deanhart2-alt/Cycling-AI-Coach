/**
 * DAG Design System — Single source of truth for all visual tokens.
 *
 * Colour hierarchy (strict — never break these):
 *   gradient  → hero element only (ONE per screen)
 *   orange    → default card surface (90 % of cards)
 *   pink      → interactive elements only (buttons, tabs, links, selected states)
 *   yellow    → status signals only (today, online, badges, achievements)
 *   white     → text and icons
 *   black     → background
 */

export const T = {
  colors: {
    // ── Backgrounds ──────────────────────────────────────────────────────
    background:      '#050505',   // Page background — pure black
    surface:         '#1C1000',   // Default card surface — dark warm orange
    surfaceElevated: '#261500',   // Elevated surface — modals, popovers
    surfaceDark:     '#0F0900',   // Inner surface — nested cards within a card

    // ── Brand ────────────────────────────────────────────────────────────
    pink:   '#FF007F',            // Interactive: buttons, tabs, links, focus, selected states
    orange: '#FF6A00',            // Surface: 90 % of all cards and containers
    yellow: '#FFD400',            // Status: today, online, badges, achievements

    // ── Neutrals ─────────────────────────────────────────────────────────
    white: '#FFFFFF',
    black: '#050505',

    // ── Hero gradient ─────────────────────────────────────────────────────
    gradient:      ['#FF007F', '#FF6A00', '#FFD400'],
    gradientStart: { x: 0, y: 0 },
    gradientEnd:   { x: 1, y: 1 },

    // ── Text hierarchy ────────────────────────────────────────────────────
    text:      '#FFFFFF',
    textMuted: 'rgba(255,255,255,0.55)',
    textDim:   'rgba(255,255,255,0.35)',
  },

  space: {
    xs:  4,
    sm:  8,
    md:  14,
    lg:  20,
    xl:  28,
    xxl: 40,
  },

  radius: {
    xs:   6,
    sm:   10,
    md:   14,
    lg:   18,
    xl:   22,
    full: 999,
  },

  shadow: {
    card: {
      shadowColor:   '#FF6A00',
      shadowOffset:  { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius:  12,
      elevation:     4,
    },
    elevated: {
      shadowColor:   '#FF6A00',
      shadowOffset:  { width: 0, height: 8 },
      shadowOpacity: 0.2,
      shadowRadius:  20,
      elevation:     8,
    },
    hero: {
      shadowColor:   '#FF007F',
      shadowOffset:  { width: 0, height: 12 },
      shadowOpacity: 0.35,
      shadowRadius:  28,
      elevation:     16,
    },
  },

  type: {
    hero: {
      fontSize:   26,
      fontWeight: '700' as const,
      fontFamily: 'Inter_700Bold',
      color:      '#FFFFFF',
      lineHeight: 32,
    },
    heading: {
      fontSize:   20,
      fontWeight: '700' as const,
      fontFamily: 'Inter_700Bold',
      color:      '#FFFFFF',
    },
    section: {
      fontSize:      11,
      fontWeight:    '700' as const,
      fontFamily:    'Inter_700Bold',
      letterSpacing: 1.8,
      color:         'rgba(255,255,255,0.45)',
    },
    body: {
      fontSize:   15,
      fontWeight: '400' as const,
      fontFamily: 'Inter_400Regular',
      color:      '#FFFFFF',
      lineHeight: 22,
    },
    caption: {
      fontSize:   12,
      fontWeight: '500' as const,
      fontFamily: 'Inter_500Medium',
      color:      'rgba(255,255,255,0.55)',
    },
  },
};
