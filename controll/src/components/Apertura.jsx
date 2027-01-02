import { useEffect, useRef, useState } from 'react'
import motocrossImg from '../assets/fotos/motocross.webp'
import { espera, moverTiras, sinMovimiento } from '../persianas'

const CLAVE = 'controll_apertura'
const LAMAS = Array.from({ length: 10 }, (_, index) => index)
const EVENTOS = ['pointerdown', 'keydown', 'wheel', 'touchmove']

// Portada de entrada: sale una vez por pestaña y se salta con cualquier gesto.
export function Apertura() {
  const [visible, setVisible] = useState(() => !sessionStorage.getItem(CLAVE) && !sinMovimiento())
  const capaRef = useRef(null)

  useEffect(() => {
    if (!visible) return undefined
    const capa = capaRef.current
    let vivo = true
    let saltar
    const salto = new Promise((resolve) => { saltar = resolve })
    EVENTOS.forEach((evento) => window.addEventListener(evento, saltar, { passive: true }))
    const giros = []

    async function mostrar() {
      const foto = new Image()
      foto.src = motocrossImg
      await Promise.race([Promise.all([foto.decode().catch(() => {}), document.fonts.ready]), espera(1800)])
      await espera(800)
      if (!vivo) return
      capa.querySelectorAll('.lama-giro').forEach((lama, index) => {
        giros.push(lama.animate(
          { transform: ['translateZ(-5vw) rotateY(0deg)', 'translateZ(-5vw) rotateY(-90deg)'] },
          { duration: 900, delay: index * 45, easing: 'cubic-bezier(0.65, 0, 0.2, 1)', fill: 'both' },
        ))
      })
      await espera(900 + LAMAS.length * 45 + 450)
    }

    async function correr() {
      await Promise.race([mostrar(), salto])
      if (!vivo) return
      sessionStorage.setItem(CLAVE, '1')
      capa.classList.add('is-abriendo')
      await moverTiras(capa.children, 1, 0, '50% 100%')
      if (vivo) setVisible(false)
    }

    correr()
    return () => {
      vivo = false
      giros.forEach((giro) => giro.cancel())
      EVENTOS.forEach((evento) => window.removeEventListener(evento, saltar))
    }
  }, [visible])

  if (!visible) return null

  return (
    <div className="apertura" ref={capaRef} aria-hidden="true">
      {LAMAS.map((index) => (
        <div className="lama" key={index} style={{ '--i': index }}>
          <div className="lama-giro">
            <div className="lama-cara">
              <div className="apertura-portada">
                <p>Lo que cuesta cada kilómetro</p>
                <strong>Controll</strong>
              </div>
            </div>
            <div className="lama-cara lama-cara--foto"><img src={motocrossImg} alt="" /></div>
          </div>
        </div>
      ))}
    </div>
  )
}
