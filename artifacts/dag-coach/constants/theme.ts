/**
 * DAG Design System — Single source of truth for all visual tokens.
 *
 * Colour hierarchy (strict — never break these):
 *   gradient  → hero element only (ONE per screen)
 *   orange    → accent dots, borders, active states
 *   pink      → interactive elements only (buttons, tabs, links, selected states)
 *   yellow    → status signals only (today, online, badges, achievements)
 *   white     → text and icons
 *   black     → background + card surfaces
 *
 * Card surfaces MUST be #111111 — NOT rgba(brand-colour, opacity) over black.
 * rgba(orange, 0.30) over #050505 = #501E04 (brown/burgundy). Never do this.
 *
 * Spacing: strict 8-pt grid (4 = 0.5×, 8 = 1×, 16 = 2×, 24 = 3×, 32 = 4×, 48 = 6×)
 */

export const T = {
  colors: {
    // ── Backgrounds ────────────────────────────────────────────────────────
    background:      '#050505',   // Page background — pure black
    surface:         '#111111',   // Default card — dark grey, zero red cast
    surfaceElevated: '#1A1A1A',   // Elevated surface — modals, popovers
    surfaceDark:     'rgba(0, 0, 0, 0.28)',   // Dark overlay nested within a card

    // ── Brand colours — exact values specified by DAG Coach brand ──────────
    pink:   '#FF008C',   // Hot pink — buttons, tabs, links, interactive
    orange: '#FF7A00',   // Bright orange — accents, dots, borders, active
    yellow: '#FFD400',   // Golden yellow — status, badges, achievements

    // ── Neutrals ───────────────────────────────────────────────────────────
    white: '#FFFFFF',
    black: '#050505',

    // ── Hero gradient ───────────────────────────────────────────────────────
    // 3-stop gradient: Pink → Orange → Yellow (left to right)
    // Do NOT add extra stops — the user-specified 3-stop gradient is correct.
    gradient:          ['#FF008C', '#FF7A00', '#FFD400'],
    gradientLocations: [0, 0.55, 1.0] as [number, number, number],
    gradientStart:     { x: 0, y: 0.5 },
    gradientEnd:       { x: 1, y: 0.5 },

    // ── Text hierarchy ──────────────────────────────────────────────────────
    text:      '#FFFFFF',
    textMuted: 'rgba(255,255,255,0.55)',
    textDim:   'rgba(255,255,255,0.35)',
  },

  // Strict 8-pt grid
  space: {
    xs:  4,    // 0.5× — hair gaps, icon nudges
    sm:  8,    // 1×   — gaps between list items
    md:  16,   // 2×   — default padding, input height offsets
    lg:  24,   // 3×   — card padding, comfortable gaps
    xl:  32,   // 4×   — section separation
    xxl: 48,   // 6×   — page-level breathing room
  },

  // Larger, rounder radii for a modern feel
  radius: {
    xs:   8,
    sm:   12,
    md:   16,
    lg:   20,
    xl:   28,
    full: 999,
  },

  // Warm-tinted shadows — elevation over borders
  shadow: {
    card: {
      shadowColor:   '#FF7A00',
      shadowOffset:  { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius:  16,
      elevation:     6,
    },
    elevated: {
      shadowColor:   '#FF7A00',
      shadowOffset:  { width: 0, height: 8 },
      shadowOpacity: 0.20,
      shadowRadius:  24,
      elevation:     10,
    },
    hero: {
      shadowColor:   '#FF7A00',
      shadowOffset:  { width: 0, height: 6 },
      shadowOpacity: 0.30,
      shadowRadius:  16,
      elevation:     8,
    },
  },

  // Typography hierarchy — weight drives emphasis, not colour
  type: {
    hero: {
      fontSize:   28,
      fontWeight: '700' as const,
      fontFamily: 'Inter_700Bold',
      color:      '#FFFFFF',
      lineHeight: 34,
    },
    heading: {
      fontSize:   18,
      fontWeight: '600' as const,
      fontFamily: 'Inter_600SemiBold',
      color:      '#FFFFFF',
      lineHeight: 24,
    },
    section: {
      fontSize:      11,
      fontWeight:    '600' as const,
      fontFamily:    'Inter_600SemiBold',
      letterSpacing: 1.6,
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
      fontWeight: '400' as const,
      fontFamily: 'Inter_400Regular',
      color:      'rgba(255,255,255,0.55)',
      lineHeight: 16,
    },
  },
};
