export class AppError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) return
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ success: false, code: 'REQUEST_TOO_LARGE', error: 'The request is too large. Please shorten your message and try again.' })
  }
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ success: false, code: 'INVALID_JSON', error: 'The request could not be read. Please try again.' })
  }
  const status = Number.isInteger(error?.status) && error.status >= 400 && error.status <= 599 ? error.status : 500
  const code = error?.code || 'INTERNAL_ERROR'
  const message = status === 500 ? 'Something went wrong. Please try again shortly.' : error.message
  return res.status(status).json({ success: false, code, error: message })
}
