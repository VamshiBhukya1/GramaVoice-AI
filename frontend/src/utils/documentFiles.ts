const DEFAULT_MAX_FILE_BYTES = 8 * 1024 * 1024
const configuredMaxFileBytes = Number(import.meta.env?.VITE_MAX_DOCUMENT_FILE_BYTES)
const MAX_FILE_BYTES = Number.isSafeInteger(configuredMaxFileBytes) && configuredMaxFileBytes > 0
  ? configuredMaxFileBytes
  : DEFAULT_MAX_FILE_BYTES
const MAX_FILE_SIZE_LABEL = `${Math.round(MAX_FILE_BYTES / (1024 * 1024))} MB`
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

export async function prepareDocumentFile(file: File): Promise<File> {
  if (file.type !== 'application/pdf' && !IMAGE_TYPES.has(file.type)) throw new Error('Choose a JPG, PNG, WEBP image, or PDF.')
  if (file.size > MAX_FILE_BYTES && file.type === 'application/pdf') throw new Error(`PDF files must be ${MAX_FILE_SIZE_LABEL} or smaller.`)
  if (file.type === 'application/pdf' || file.size <= 1_800_000) {
    if (file.size > MAX_FILE_BYTES) throw new Error(`Images must be ${MAX_FILE_SIZE_LABEL} or smaller after compression.`)
    return file
  }
  if (!('createImageBitmap' in window)) throw new Error('This image is large. Choose a smaller image or use a browser that supports image resizing.')
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('The image could not be compressed.')
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('The image could not be compressed.')), 'image/jpeg', 0.82))
    if (blob.size > MAX_FILE_BYTES) throw new Error(`The compressed image must be ${MAX_FILE_SIZE_LABEL} or smaller. Choose a smaller image.`)
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg', lastModified: Date.now() })
  } finally { bitmap.close() }
}

export const MAX_DOCUMENT_FILE_BYTES = MAX_FILE_BYTES
