export function BrandMark() {
  return (
    <span className="brand">
      <svg
        className="brand-mark"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M25.8 11.4L18 6.8L8.4 12.3V23.7L18 29.2L27.6 23.7V18.8"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="18" r="3.4" stroke="currentColor" strokeWidth="2.8" />
        <path
          d="M20.5 15.8L26.8 10.6"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span className="brand-name">CONTROLL</span>
    </span>
  )
}
