/**
 * DAG Coach brand palette.
 * Approved colours: Black · White · Pink · Orange · Yellow
 * Gradient: #FF0366 → #FF4500 → #FF8C00 → #FCCC02 (pixel-sampled from logo)
 *
 * NEVER use: green, blue, purple, red, burgundy, maroon, or wine-red.
 * Grey is permitted ONLY for disabled/secondary text (mutedForeground).
 */

const colors = {
  /** Light palette */
  light: {
    text:                 '#050505',
    tint:                 '#FF0366',
    background:           '#F5F5F5',
    foreground:           '#050505',
    card:                 '#FFFFFF',
    cardForeground:       '#050505',
    primary:              '#FF0366',   // hot pink — logo-sampled
    primaryForeground:    '#FFFFFF',
    secondary:            '#F0F0F0',
    secondaryForeground:  '#050505',
    muted:                '#EEEEEE',
    mutedForeground:      '#666666',   // grey — secondary/disabled only
    accent:               '#FF6600',   // bright orange
    accentForeground:     '#FFFFFF',
    yellow:               '#FCCC02',   // golden yellow — logo-sampled
    yellowForeground:     '#050505',   // dark text on yellow
    border:               '#E8E8E8',
    input:                '#F0F0F0',
    success:              '#FF6600',   // orange (replaces green)
    destructive:          '#FF0366',   // pink (replaces red)
  },

  /** Dark palette — DAG premium dark */
  dark: {
    text:                 '#FFFFFF',
    tint:                 '#FF0366',
    background:           '#050505',
    foreground:           '#FFFFFF',
    card:                 '#111111',
    cardForeground:       '#FFFFFF',
    primary:              '#FF0366',   // hot pink — logo-sampled
    primaryForeground:    '#FFFFFF',
    secondary:            '#1A1A1A',
    secondaryForeground:  '#FFFFFF',
    muted:                '#1A1A1A',
    mutedForeground:      '#888888',   // grey — secondary/disabled text only
    accent:               '#FF6600',   // bright orange
    accentForeground:     '#FFFFFF',
    yellow:               '#FCCC02',   // golden yellow — logo-sampled
    yellowForeground:     '#050505',
    border:               '#1E1E1E',
    input:                '#151515',
    success:              '#FF6600',   // orange (replaces green)
    destructive:          '#FF0366',   // pink (replaces red)
  },

  /** Training zone colours — interval bars only, never card backgrounds */
  zones: {
    recovery:  '#FF6600',   // bright orange
    endurance: '#FF0366',   // hot pink — logo-sampled
    tempo:     '#FCCC02',   // golden yellow — logo-sampled
    threshold: '#FF6600',   // bright orange
    vo2max:    '#FF0366',   // hot pink — logo-sampled
    rest:      '#333333',   // dark neutral
  },

  radius: 12,
};

export default colors;
