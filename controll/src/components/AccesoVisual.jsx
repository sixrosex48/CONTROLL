import llantasImg from '../assets/llantas.webp'
import { BrandMark } from './BrandMark'
import { Neblina } from './Neblina'
import { Velocimetro } from './Velocimetro'

export function AccesoVisual({ titulo, onBackToHome, ...velocimetro }) {
  return (
    <section className="acceso-visual" aria-label="Controll">
      <img src={llantasImg} alt="" className="acceso-foto" />
      <Neblina className="neblina--acceso" />
      <BrandMark onClick={onBackToHome} label="Controll, volver al inicio" />
      <Velocimetro {...velocimetro} />
      <h1 className="hero-title">{titulo}</h1>
    </section>
  )
}
