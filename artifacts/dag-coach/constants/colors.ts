const colors = {
  /** Light palette — clean, premium, white-card surface */
  light: {
    text:                 '#1A1A1A',
    tint:                 '#FF2D8A',
    background:           '#F4F4F6',
    foreground:           '#1A1A1A',
    card:                 '#FFFFFF',
    cardForeground:       '#1A1A1A',
    primary:              '#FF2D8A',
    primaryForeground:    '#FFFFFF',
    secondary:            '#EFEFEF',
    secondaryForeground:  '#1A1A1A',
    muted:                '#EFEFEF',
    mutedForeground:      '#6B6B6B',
    accent:               '#FF5A00',
    accentForeground:     '#FFFFFF',
    destructive:          '#FF3B30',
    destructiveForeground:'#FFFFFF',
    border:               '#E4E4E7',
    input:                '#EFEFEF',
    success:              '#34C759',
  },

  /** Dark palette — DAG brand: layered charcoal, white text, pink/orange/green accents */
  dark: {
    text:                 '#FFFFFF',
    tint:                 '#FF2D8A',
    background:           '#111113',   // layered charcoal — not pure black
    foreground:           '#FFFFFF',
    card:                 '#1C1C1E',   // elevated charcoal card
    cardForeground:       '#FFFFFF',
    primary:              '#FF2D8A',   // brand colour 1 — hot pink
    primaryForeground:    '#FFFFFF',
    secondary:            '#252527',   // secondary surface
    secondaryForeground:  '#E5E5E5',
    muted:                '#1C1C1E',
    mutedForeground:      '#9A9A9E',   // improved contrast vs #888
    accent:               '#FF5A00',   // brand colour 2 — orange
    accentForeground:     '#FFFFFF',
    destructive:          '#FF453A',
    destructiveForeground:'#FFFFFF',
    border:               '#2D2D30',   // slightly lighter charcoal border
    input:                '#1C1C1E',
    success:              '#30D158',   // brand colour 3 — green
  },

  /** Training zone colours — used for interval bars, legend chips */
  zones: {
    recovery:  '#60A5FA',
    endurance: '#4ADE80',
    tempo:     '#FFEA00',
    threshold: '#FF5A00',
    vo2max:    '#FF2D8A',
    rest:      '#3A3A3C',
  },

  radius: 12,
};

export default colors;
