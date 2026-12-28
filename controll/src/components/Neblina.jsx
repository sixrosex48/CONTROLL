import { useEffect, useRef } from 'react'

// Dos capas de niebla que se cruzan muy despacio. Se detienen fuera de pantalla.
export function Neblina({ className = '' }) {
  const ref = useRef(null)

  useEffect(() => {
    const node = ref.current
    const observer = new IntersectionObserver(([entry]) => {
      node.classList.toggle('is-visible', entry.isIntersecting)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div className={`neblina ${className}`} ref={ref} aria-hidden="true">
      <span />
      <span />
    </div>
  )
}
