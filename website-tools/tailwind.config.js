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
          ink: '#0A0A0A',
          'ink-header': '#070707',
          'ink-light': '#131313',
          'ink-card': '#1A1A1A',
          'ink-border': '#313131',
          success: '#6FBF8E',
          muted: '#919191',
          'text-primary': '#EDEDED',
          'text-secondary': '#B7B7B7',
        },
      },
      fontFamily: {
        display: ['Montserrat', 'sans-serif'],
        body: ['Montserrat', 'sans-serif'],
      },
    },
  },
};
