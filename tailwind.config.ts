import type { Config } from 'tailwindcss';

/** Tokens do design. As telas usam só estes nomes, nunca valores soltos. */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: {
      tablet: '801px',
      desktop: '1101px',
    },
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      surface: '#FFFFFF',
      accent: '#1D4ED8',
      selection: '#EAF1FF',
      ink: '#1B1F23',
      'ink-secondary': '#5B6470',
      'ink-panel': '#3A4350',
      placeholder: '#757575',
      line: '#E4E2DB',
      'line-field': '#BDB9AD',
      danger: '#9A2020',
      'danger-surface': '#FDE7E7',
    },
    fontFamily: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
    },
    fontSize: {
      caption: ['13px', 'normal'],
      label: ['14px', 'normal'],
      control: ['15px', 'normal'],
      'control-mobile': ['16px', 'normal'],
      body: ['16px', 'normal'],
      logo: ['24px', 'normal'],
      title: ['28px', 'normal'],
      'hero-tablet': ['34px', '1.15'],
      hero: ['44px', '1.15'],
    },
    extend: {
      spacing: {
        'title-gap': '4px',
        'label-gap': '8px',
        'control-x': '14px',
        'list-gap': '14px',
        'form-gap': '20px',
        'page-mobile-x': '20px',
        'page-mobile-y': '32px',
        section: '32px',
        'panel-tablet': '40px',
        'form-side': '48px',
        panel: '64px',
        spinner: '16px',
      },
      minHeight: { control: '48px' },
      maxWidth: { form: '380px', hero: '460px' },
      borderRadius: { control: '8px', card: '12px' },
      outlineWidth: { focus: '2px' },
      outlineOffset: { focus: '1px' },
    },
  },
} satisfies Config;
