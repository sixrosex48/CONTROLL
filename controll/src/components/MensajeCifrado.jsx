import { useEffect, useRef, useState } from 'react'

const MENSAJE = 'Te espero a las 7 en la estación. Llevo el kit de arrastre.'
// Muestra de cómo se ve un texto cifrado; no es un mensaje real.
const CIFRADO = 'q7Vx0mZt/9pLw2K:hR4uYc8NfEo1==:Jb6TgS3aXk+Wd5vQyI0nPzM2rCeH'
const SIGNOS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ0123456789+/='

export function MensajeCifrado() {
  const [cifrado, setCifrado] = useState(false)
  const textRef = useRef(null)
  const frameRef = useRef(0)

  useEffect(() => () => cancelAnimationFrame(frameRef.current), [])

  function alternar() {
    const siguiente = !cifrado
    const final = siguiente ? CIFRADO : MENSAJE
    setCifrado(siguiente)
    cancelAnimationFrame(frameRef.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      textRef.current.textContent = final
      return
    }
    const inicial = textRef.current.textContent
    const start = performance.now()
    const step = (now) => {
      const t = Math.min(1, (now - start) / 650)
      const frontera = Math.floor(t * final.length)
      const ruido = Array.from({ length: Math.min(7, final.length - frontera) }, () => SIGNOS[Math.floor(Math.random() * SIGNOS.length)]).join('')
      textRef.current.textContent = final.slice(0, frontera) + ruido + inicial.slice(frontera + ruido.length)
      if (t < 1) frameRef.current = requestAnimationFrame(step)
      else textRef.current.textContent = final
    }
    frameRef.current = requestAnimationFrame(step)
  }

  return (
    <div className={`secreto${cifrado ? ' is-cifrado' : ''}`}>
      <p className="secreto-quien">{cifrado ? 'Lo que queda en la base de datos' : 'Lo que leen tú y Laura'}</p>
      <p className="secreto-texto"><span ref={textRef}>{MENSAJE}</span></p>
      <button type="button" className="secondary-btn" aria-pressed={cifrado} onClick={alternar}>
        {cifrado ? 'Ver el mensaje' : 'Ver cómo se guarda'}
      </button>
    </div>
  )
}
