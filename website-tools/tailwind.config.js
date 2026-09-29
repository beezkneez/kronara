/** Same theme the pages used via the Tailwind play CDN. */
module.exports = {
  content: ['../docs/*.html'],
  theme: {
    extend: {
      colors: {
        kronara: {
          gold: '#D9AE68',
          'gold-light': '#F2E0AE',
          'gold-dark': '#B8914A',
          copper: '#C17F33',
          'copper-light': '#D9974A',
          'copper-dark': '#9A6B24',
          ink: '#070A0F',
          'ink-header': '#05070B',
          'ink-light': '#0E141C',
          'ink-card': '#131B24',
          'ink-border': '#263241',
          success: '#6FBF8E',
          muted: '#8792A2',
          'text-primary': '#E9EDF3',
          'text-secondary': '#AEB8C6',
        },
      },
      fontFamily: {
        display: ['Playfair Display', 'serif'],
        body: ['Montserrat', 'sans-serif'],
      },
    },
  },
};
