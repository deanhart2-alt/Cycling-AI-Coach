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

  /** Training zone colours — interval bars only, never card backgrounds */
  zones: {
    recovery:  '#FF7A00',   // bright orange
    endurance: '#FF008C',   // hot pink
    tempo:     '#FFD400',   // golden yellow
    threshold: '#FF7A00',   // bright orange
    vo2max:    '#FF008C',   // hot pink
    rest:      '#333333',   // dark neutral
  },

  radius: 12,
};

export default colors;
