import { useEffect, useRef } from 'react'

const formato = (value) => `$${Math.round(value).toLocaleString('es-CO')}`

// Número que rueda desde el valor anterior hasta el nuevo.
export function Numero({ value }) {
  const ref = useRef(null)
  const shown = useRef(null)

  useEffect(() => {
    const target = Number(value)
    const from = shown.current
    if (from == null || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      shown.current = target
      ref.current.textContent = formato(target)
      return undefined
    }
    let frame
    const start = performance.now()
    const step = (now) => {
      const t = Math.min(1, (now - start) / 700)
      shown.current = from + (target - from) * (1 - (1 - t) ** 4)
      ref.current.textContent = formato(shown.current)
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value])

  return <span ref={ref} />
}
