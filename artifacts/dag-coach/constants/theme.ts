/**
 * DAG Design System — Single source of truth for all visual tokens.
 *
 * Colour hierarchy (strict — never break these):
 *   gradient  → hero element only (ONE per screen)
 *   orange    → default card surface (90 % of all cards)
 *   pink      → interactive elements only (buttons, tabs, links, selected states)
 *   yellow    → status signals only (today, online, badges, achievements)
 *   white     → text and icons
 *   black     → background
 *
 * Spacing: strict 8-pt grid (4 = 0.5×, 8 = 1×, 16 = 2×, 24 = 3×, 32 = 4×, 48 = 6×)
 */

export const T = {
  colors: {
    // ── Backgrounds ────────────────────────────────────────────────────────
    background:      '#050505',   // Page background — pure black
    surface:         'rgba(255, 102, 0, 0.30)',   // Default card — bright orange tint (uses exact brand orange)
    surfaceElevated: 'rgba(255, 102, 0, 0.44)',   // Elevated surface — modals, popovers
    surfaceDark:     'rgba(0, 0, 0, 0.28)',        // Dark overlay — nested within a card

    // ── Brand ──────────────────────────────────────────────────────────────
    // Pixel-sampled directly from the official DAG Coach logo artwork
    pink:   '#FF0366',            // Interactive: buttons, tabs, links, focus, selected
    orange: '#FF6600',            // Surface tints and UI accents
    yellow: '#FCCC02',            // Status: today, online, badges, achievements

    // ── Neutrals ───────────────────────────────────────────────────────────
    white: '#FFFFFF',
    black: '#050505',

    // ── Hero gradient ───────────────────────────────────────────────────────
    // Pixel-sampled from DAG logo: #FF0366 (pink) → #FCCC02 (yellow)
    // 4 stops + locations avoids the sRGB red zone between pink and orange.
    // locations[1]=0.08 puts orange-red at 8% — red band is only ~4% wide.
    gradient:          ['#FF0366', '#FF4500', '#FF8C00', '#FCCC02'],
    gradientLocations: [0, 0.08, 0.55, 1.0] as [number, number, number, number],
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
      shadowColor:   '#FF6600',
      shadowOffset:  { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius:  16,
      elevation:     6,
    },
    elevated: {
      shadowColor:   '#FF6600',
      shadowOffset:  { width: 0, height: 8 },
      shadowOpacity: 0.25,
      shadowRadius:  24,
      elevation:     10,
    },
    hero: {
      shadowColor:   '#FF6600',
      shadowOffset:  { width: 0, height: 6 },
      shadowOpacity: 0.08,   // 80% reduction — crisp, no bloom
      shadowRadius:  12,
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
      fontWeight:    '600' as const,   // reduced from 700 — sections don't shout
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
      fontWeight: '400' as const,   // reduced from 500
      fontFamily: 'Inter_400Regular',
      color:      'rgba(255,255,255,0.55)',
      lineHeight: 16,
    },
  },
};
