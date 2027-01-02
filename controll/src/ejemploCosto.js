// Cifras de ejemplo: moto de 125 cc, 80 km al día, 6 días a la semana.
// Misma fórmula que usa el informe: precio ÷ kilómetros que dura.
// x, y, radio: círculo que encierra cada pieza en la foto, en porcentaje.
const KM_AL_ANIO = 80 * 6 * 52
export const KM_AL_MES = KM_AL_ANIO / 12

const CONCEPTOS = [
  { nombre: 'Gasolina', precio: 17000, km: 120, x: 52, y: 34, radio: 11 },
  { nombre: 'Aceite', precio: 60000, km: 2500, x: 45, y: 57, radio: 9 },
  { nombre: 'Llanta trasera', precio: 180000, km: 12000, x: 17, y: 66, radio: 16 },
  { nombre: 'SOAT', precio: 350000, km: KM_AL_ANIO, x: 16, y: 38.5, radio: 8 },
  { nombre: 'Kit de arrastre', precio: 160000, km: 16000, x: 25, y: 63, radio: 8 },
  { nombre: 'Llanta delantera', precio: 150000, km: 18000, x: 82, y: 68.5, radio: 17 },
  { nombre: 'Pastillas de freno', precio: 40000, km: 8000, x: 77, y: 64, radio: 8 },
]

export const EJEMPLO = CONCEPTOS.map((item) => ({ ...item, porKm: Math.round(item.precio / item.km) }))
export const pesos = (value) => `$${value.toLocaleString('es-CO')}`
export const numero = (value) => value.toLocaleString('es-CO')
