/**
 * DAG Coach brand palette.
 * Approved colours: Black · White · Pink · Orange · Yellow
 * Gradient: #FF008C → #FF7A00 → #FFD400 (3 stops, no red zone)
 *
 * NEVER use: green, blue, purple, red, burgundy, maroon, wine-red.
 * NEVER use rgba(brand-colour, low-opacity) over black — it renders brown/burgundy.
 * Card surfaces = #111111 (literal dark grey), not transparent tints over black.
 * Grey is permitted ONLY for disabled/secondary text (mutedForeground).
 */

const colors = {
  /** Light palette */
  light: {
    text:                 '#050505',
    tint:                 '#FF008C',
    background:           '#F5F5F5',
    foreground:           '#050505',
    card:                 '#FFFFFF',
    cardForeground:       '#050505',
    primary:              '#FF008C',   // hot pink
    primaryForeground:    '#FFFFFF',
    secondary:            '#F0F0F0',
    secondaryForeground:  '#050505',
    muted:                '#EEEEEE',
    mutedForeground:      '#666666',   // grey — secondary/disabled only
    accent:               '#FF7A00',   // bright orange
    accentForeground:     '#FFFFFF',
    yellow:               '#FFD400',   // golden yellow
    yellowForeground:     '#050505',   // dark text on yellow
    border:               '#E8E8E8',
    input:                '#F0F0F0',
    success:              '#FF7A00',   // orange (replaces green)
    destructive:          '#FF008C',   // pink (replaces red)
  },

  /** Dark palette — DAG premium dark */
  dark: {
    text:                 '#FFFFFF',
    tint:                 '#FF008C',
    background:           '#050505',
    foreground:           '#FFFFFF',
    card:                 '#111111',
    cardForeground:       '#FFFFFF',
    primary:              '#FF008C',   // hot pink
    primaryForeground:    '#FFFFFF',
    secondary:            '#1A1A1A',
    secondaryForeground:  '#FFFFFF',
    muted:                '#1A1A1A',
    mutedForeground:      '#888888',   // grey — secondary/disabled text only
    accent:               '#FF7A00',   // bright orange
    accentForeground:     '#FFFFFF',
    yellow:               '#FFD400',   // golden yellow
    yellowForeground:     '#050505',
    border:               '#1E1E1E',
    input:                '#151515',
    success:              '#FF7A00',   // orange (replaces green)
    destructive:          '#FF008C',   // pink (replaces red)
  },

  /**
   * Training zone colours — interval bars, type badges, planner accents only.
   * These are data-visualisation colours (Coggan zone spectrum), not brand UI colours.
   * Standard cycling palette: green (easy) → blue → amber → orange → red (max).
   */
  zones: {
    recovery:  '#4ADE80',   // green   — Z1 active recovery, very easy
    endurance: '#60A5FA',   // blue    — Z2 aerobic base
    tempo:     '#FBBF24',   // amber   — Z3 tempo
    threshold: '#FB923C',   // orange  — Z4 threshold
    vo2max:    '#F87171',   // coral   — Z5+ VO2max / anaerobic
    rest:      '#6B7280',   // slate   — rest day
  },

  radius: 12,
};

export default colors;
