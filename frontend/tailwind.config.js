/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      // Fluent 2 web type ramp (adopted Dec 22, 2026, sizes and weights only,
      // from fluent2.microsoft.design/typography; see DESIGN.md at the repo
      // root). The brand fonts stay: Inter for body, Syne for display. These
      // tokens add named sizes such as text-fluent-body-1; existing text-*
      // classes are unchanged. Spacing needs no extension here: Tailwind's
      // default spacing scale already carries every value on the Fluent 2
      // global spacing ramp (0.5=2px, 1=4, 1.5=6, 2=8, 2.5=10, 3=12, 4=16,
      // 5=20, 6=24, 7=28, 8=32, 9=36, 10=40, 12=48, 13=52, 14=56).
      fontSize: {
        'fluent-caption-2': ['10px', { lineHeight: '14px', fontWeight: '400' }],
        'fluent-caption-2-strong': ['10px', { lineHeight: '14px', fontWeight: '600' }],
        'fluent-caption-1': ['12px', { lineHeight: '16px', fontWeight: '400' }],
        'fluent-caption-1-strong': ['12px', { lineHeight: '16px', fontWeight: '600' }],
        'fluent-caption-1-stronger': ['12px', { lineHeight: '16px', fontWeight: '700' }],
        'fluent-body-1': ['14px', { lineHeight: '20px', fontWeight: '400' }],
        'fluent-body-1-strong': ['14px', { lineHeight: '20px', fontWeight: '600' }],
        'fluent-body-1-stronger': ['14px', { lineHeight: '20px', fontWeight: '700' }],
        'fluent-subtitle-2': ['16px', { lineHeight: '22px', fontWeight: '600' }],
        'fluent-subtitle-2-stronger': ['16px', { lineHeight: '22px', fontWeight: '700' }],
        'fluent-subtitle-1': ['20px', { lineHeight: '26px', fontWeight: '600' }],
        'fluent-title-3': ['24px', { lineHeight: '32px', fontWeight: '600' }],
        'fluent-title-2': ['28px', { lineHeight: '36px', fontWeight: '600' }],
        'fluent-title-1': ['32px', { lineHeight: '40px', fontWeight: '600' }],
        'fluent-large-title': ['40px', { lineHeight: '52px', fontWeight: '600' }],
        'fluent-display': ['68px', { lineHeight: '92px', fontWeight: '600' }],
      },
      keyframes: {
        fadeIn: {
          'from': { opacity: '0', transform: 'translateY(20px)' },
          'to': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          'from': { opacity: '0', transform: 'scale(0.92)' },
          'to': { opacity: '1', transform: 'scale(1)' },
        },
        slideInLeft: {
          'from': { opacity: '0', transform: 'translateX(-30px)' },
          'to': { opacity: '1', transform: 'translateX(0)' },
        },
        slideInRight: {
          'from': { opacity: '0', transform: 'translateX(30px)' },
          'to': { opacity: '1', transform: 'translateX(0)' },
        },
        typing: {
          'from': { width: '0' },
          'to': { width: '100%' },
        }
      },
      animation: {
        'fade-in': 'fadeIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'scaleIn': 'scaleIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slideInLeft': 'slideInLeft 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slideInRight': 'slideInRight 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      }
    },
  },
  plugins: [],
}
