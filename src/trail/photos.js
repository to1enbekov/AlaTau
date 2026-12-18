export async function thumbnail(file) {
  if (!file) return ''
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 720 / Math.max(bitmap.width, bitmap.height)),
    canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  for (const quality of [0.78, 0.58, 0.38, 0.2]) {
    const uri = canvas.toDataURL('image/jpeg', quality)
    if (uri.length <= 350000) return uri
  }
  throw Error('JPEG')
}
