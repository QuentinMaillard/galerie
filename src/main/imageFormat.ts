import { extname } from 'node:path'

const MIME_BY_EXTENSION: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.tiff': 'image/tiff'
}

// Chromium ne décode pas le TIFF : ces fichiers sont convertis en JPEG avant
// d'être servis à la visionneuse.
const TRANSCODED_EXTENSIONS = new Set(['.tiff'])

// Source unique des formats pris en charge : le scan et le serveur d'images
// doivent répondre la même chose, sinon une image scannée renverrait un 404.
export function isSupportedImage(filename: string): boolean {
  return extname(filename).toLowerCase() in MIME_BY_EXTENSION
}

export function mimeTypeFor(file: string): string {
  const mime = MIME_BY_EXTENSION[extname(file).toLowerCase()]
  if (!mime) {
    throw new Error(`Format d'image non pris en charge : ${file}`)
  }
  return mime
}

export function needsTranscoding(file: string): boolean {
  return TRANSCODED_EXTENSIONS.has(extname(file).toLowerCase())
}
