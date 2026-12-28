// Cifras de ejemplo: moto de 125 cc, 80 km al día, 6 días a la semana.
// Misma fórmula que usa el informe: precio ÷ kilómetros que dura.
// x, y: posición de cada pieza en la foto, en porcentaje.
const KM_AL_ANIO = 80 * 6 * 52

const CONCEPTOS = [
  { nombre: 'Gasolina', precio: 17000, km: 120 },
  { nombre: 'Aceite', precio: 60000, km: 2500, x: 33, y: 55 },
  { nombre: 'Llanta trasera', precio: 180000, km: 12000, x: 21, y: 82 },
  { nombre: 'SOAT', precio: 350000, km: KM_AL_ANIO, x: 13, y: 46 },
  { nombre: 'Kit de arrastre', precio: 160000, km: 16000, x: 12, y: 68 },
  { nombre: 'Llanta delantera', precio: 150000, km: 18000, x: 90, y: 77, haciaIzquierda: true },
  { nombre: 'Pastillas de freno', corto: 'Pastillas', precio: 40000, km: 8000, x: 61, y: 66 },
]

export const EJEMPLO = CONCEPTOS.map((item) => ({ ...item, porKm: Math.round(item.precio / item.km) }))
export const GASOLINA = EJEMPLO[0].porKm
export const TOTAL = EJEMPLO.reduce((sum, item) => sum + item.porKm, 0)
export const pesos = (value) => `$${value.toLocaleString('es-CO')}`
export const numero = (value) => value.toLocaleString('es-CO')
