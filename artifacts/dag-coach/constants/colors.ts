/**
 * DAG Coach brand palette.
 * Approved colours: Black · White · Pink · Orange · Yellow
 * Gradient: #FF008C → #FF7A00 → #FFD400
 *
 * NEVER use: green, blue, purple, red, or grey as a feature colour.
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
    // Alias tokens — map to brand colours so existing screens compile
    success:              '#FF7A00',   // orange (replaces green for completion states)
    destructive:          '#FF008C',   // pink (replaces red for error states)
  },

  /** Dark palette — DAG premium dark */
  dark: {
    text:                 '#FFFFFF',
    tint:                 '#FF008C',
    background:           '#050505',   // near-black
    foreground:           '#FFFFFF',
    card:                 '#111111',   // filled dark card
    cardForeground:       '#FFFFFF',
    primary:              '#FF008C',   // hot pink
    primaryForeground:    '#FFFFFF',
    secondary:            '#1A1A1A',   // secondary surface
    secondaryForeground:  '#FFFFFF',
    muted:                '#1A1A1A',
    mutedForeground:      '#888888',   // grey — secondary/disabled text only
    accent:               '#FF7A00',   // bright orange
    accentForeground:     '#FFFFFF',
    yellow:               '#FFD400',   // golden yellow
    yellowForeground:     '#050505',   // dark text on yellow
    border:               '#1E1E1E',   // very subtle — use sparingly
    input:                '#151515',
    // Alias tokens — map to brand colours so existing screens compile
    success:              '#FF7A00',   // orange (replaces green for completion states)
    destructive:          '#FF008C',   // pink (replaces red for error states)
  },

  /** Training zone colours — interval bars only, not used for card backgrounds */
  zones: {
    recovery:  '#FF7A00',   // bright orange (no blue)
    endurance: '#FF008C',   // hot pink (no green)
    tempo:     '#FFD400',   // golden yellow
    threshold: '#FF7A00',   // bright orange
    vo2max:    '#FF008C',   // hot pink
    rest:      '#333333',   // dark neutral
  },

  radius: 12,
};

export default colors;
