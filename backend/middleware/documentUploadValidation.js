import { AppError } from './errors.js'
import { normalizeLanguage } from './validation.js'

const LOCAL_MAX_DOCUMENT_BYTES = 8 * 1024 * 1024
const VERCEL_MAX_DOCUMENT_BYTES = 3 * 1024 * 1024
export const MAX_DOCUMENT_BYTES = process.env.VERCEL === '1' ? VERCEL_MAX_DOCUMENT_BYTES : LOCAL_MAX_DOCUMENT_BYTES
const MAX_DOCUMENT_SIZE_LABEL = `${MAX_DOCUMENT_BYTES / (1024 * 1024)} MB`
const MIME_SIGNATURES = {
  'image/jpeg': bytes => bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  'image/png': bytes => bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  'image/webp': bytes => bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
  'application/pdf': bytes => bytes.length >= 5 && bytes.subarray(0, 5).toString('ascii') === '%PDF-',
}

export function validateDocumentAssistantRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new AppError(400, 'INVALID_REQUEST', 'Choose a document and language.')
  const language = normalizeLanguage(body.language ?? 'English')
  const action = ['explain', 'extract', 'summarize', 'translate', 'identify_fields', 'question'].includes(body.action) ? body.action : 'explain'
  const question = typeof body.question === 'string' ? body.question.trim() : ''
  if (question.length > 1000) throw new AppError(400, 'QUESTION_TOO_LONG', 'Keep the document question under 1,000 characters.')
  let documentContext = typeof body.documentContext === 'string' ? body.documentContext.trim() : ''
  if (documentContext.length > 12_000) throw new AppError(413, 'DOCUMENT_CONTEXT_TOO_LONG', 'The saved document context is too long. Start a new document task.')

  if (body.file !== undefined) {
    const file = body.file
    if (!file || typeof file !== 'object' || Array.isArray(file)) throw new AppError(400, 'INVALID_FILE', 'Choose a supported image or PDF file.')
    const mimeType = file.mimeType
    const dataBase64 = file.dataBase64
    if (!Object.hasOwn(MIME_SIGNATURES, mimeType) || typeof dataBase64 !== 'string' || !dataBase64) {
      throw new AppError(400, 'UNSUPPORTED_FILE', `Use a JPG, PNG, WEBP image, or PDF up to ${MAX_DOCUMENT_SIZE_LABEL}.`)
    }
    if (dataBase64.length > Math.ceil(MAX_DOCUMENT_BYTES * 4 / 3) + 8) {
      throw new AppError(413, 'FILE_TOO_LARGE', `Keep the image or PDF under ${MAX_DOCUMENT_SIZE_LABEL}.`)
    }
    if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(dataBase64)) throw new AppError(400, 'INVALID_FILE_DATA', 'The selected file could not be read. Choose it again and retry.')
    const bytes = Buffer.from(dataBase64, 'base64')
    if (!bytes.length || bytes.length > MAX_DOCUMENT_BYTES) throw new AppError(413, 'FILE_TOO_LARGE', `Keep the image or PDF under ${MAX_DOCUMENT_SIZE_LABEL}.`)
    if (!MIME_SIGNATURES[mimeType](bytes)) throw new AppError(400, 'FILE_TYPE_MISMATCH', 'The file contents do not match the selected file type.')
    const fileName = typeof file.name === 'string' ? file.name.replace(/[\\/\0-\x1f]/g, '').slice(0, 120) : ''
    return { language, action, question, documentContext: '', media: { mimeType, dataBase64 }, fileName }
  }

  if (!documentContext) throw new AppError(400, 'EMPTY_DOCUMENT', 'Add document text or choose an image/PDF first.')
  return { language, action, question, documentContext, media: null, fileName: '' }
}
