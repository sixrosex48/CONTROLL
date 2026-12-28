const LADO_MAXIMO = 1280
const PESO_MAXIMO = 390 * 1024

// Las fotos del celular pesan varios MB. Se achican aquí antes de subirlas,
// y de paso se borran sus metadatos (por ejemplo, la ubicación donde se tomó).
export async function reducirFoto(file) {
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('No se pudo leer esa imagen. Prueba con una JPG, PNG o WebP.')
  }
  let lado = LADO_MAXIMO
  for (const calidad of [0.84, 0.74, 0.64, 0.54]) {
    const escala = Math.min(1, lado / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * escala)
    canvas.height = Math.round(bitmap.height * escala)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', calidad) })
    if (blob && blob.size <= PESO_MAXIMO) {
      bitmap.close()
      return new File([blob], 'moto.jpg', { type: 'image/jpeg' })
    }
    lado *= 0.8
  }
  throw new Error('Esa foto pesa demasiado. Prueba con otra.')
}
