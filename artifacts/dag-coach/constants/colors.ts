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

  /** Dark palette — DAG brand: near-black surface, white text, pink/orange accents */
  dark: {
    text:                 '#FFFFFF',
    tint:                 '#FF2D8A',
    background:           '#0D0D0D',
    foreground:           '#FFFFFF',
    card:                 '#141414',
    cardForeground:       '#FFFFFF',
    primary:              '#FF2D8A',
    primaryForeground:    '#FFFFFF',
    secondary:            '#1E1E1E',
    secondaryForeground:  '#E5E5E5',
    muted:                '#1E1E1E',
    mutedForeground:      '#888888',
    accent:               '#FF5A00',
    accentForeground:     '#FFFFFF',
    destructive:          '#FF453A',
    destructiveForeground:'#FFFFFF',
    border:               '#262626',
    input:                '#1A1A1A',
    success:              '#30D158',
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
