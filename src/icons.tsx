type P = { size?: number }
const base = (size = 22) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const,
})
export const ChevronLeft = ({ size }: P) => <svg {...base(size)}><path d="M15 18l-6-6 6-6" /></svg>
export const ChevronRight = ({ size }: P) => <svg {...base(size)}><path d="M9 18l6-6-6-6" /></svg>
export const Plus = ({ size }: P) => <svg {...base(size)} strokeWidth={2.4}><path d="M12 5v14M5 12h14" /></svg>
export const Check = ({ size }: P) => <svg {...base(size)} strokeWidth={3}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
export const Trash = ({ size }: P) => (
  <svg {...base(size)}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3" /></svg>
)
export const Home = ({ size }: P) => (
  <svg {...base(size)} fill="currentColor" stroke="none"><path d="M12 3.2L3 10v10a1 1 0 001 1h5v-6h6v6h5a1 1 0 001-1V10l-9-6.8z" /></svg>
)
export const Arrow = ({ size }: P) => <svg {...base(size)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
export const Dots = ({ size }: P) => (
  <svg {...base(size)} fill="currentColor" stroke="none">
    <circle cx="8" cy="8" r="1.8" /><circle cx="16" cy="8" r="1.8" /><circle cx="8" cy="16" r="1.8" /><circle cx="16" cy="16" r="1.8" />
  </svg>
)
export const Minus = ({ size }: P) => <svg {...base(size)} strokeWidth={2.4}><path d="M5 12h14" /></svg>
export const Clock = ({ size }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
)
export const Calendar = ({ size }: P) => (
  <svg {...base(size)}><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
)
