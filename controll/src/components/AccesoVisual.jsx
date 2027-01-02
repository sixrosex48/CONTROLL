import motoImg from '../assets/fotos/motocross.webp'
import { BrandMark } from './BrandMark'
import { Velocimetro } from './Velocimetro'

export function AccesoVisual({ titulo, onBackToHome, ...velocimetro }) {
  return (
    <section className="acceso-visual" aria-label="Controll">
      <BrandMark onClick={onBackToHome} label="Controll, volver al inicio" />
      <img src={motoImg} alt="" className="acceso-foto" />
      <div className="acceso-pie">
        <h1 className="hero-title">{titulo}</h1>
        <Velocimetro {...velocimetro} />
      </div>
    </section>
  )
}
