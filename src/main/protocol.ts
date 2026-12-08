import { net, protocol } from 'electron'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { getOrCreateThumbnail } from './thumbnails'
import { getSourcePath, isValidImageId } from './registry'
import { mimeTypeFor, needsTranscoding } from './imageFormat'

const TRANSCODE_QUALITY = 95

// Deux requêtes simultanées pour le même TIFF ne doivent pas lancer deux
// décodages pleine résolution dans le processus principal.
const pendingTranscodes = new Map<string, Promise<Buffer>>()

function transcodeTiff(id: string, source: string): Promise<Buffer> {
  const inFlight = pendingTranscodes.get(id)
  if (inFlight) {
    return inFlight
  }

  const job = sharp(source)
    .rotate()
    .jpeg({ quality: TRANSCODE_QUALITY, chromaSubsampling: '4:4:4' })
    .toBuffer()
    .finally(() => pendingTranscodes.delete(id))

  pendingTranscodes.set(id, job)
  return job
}

function idFromUrl(url: string): string | null {
  const id = new URL(url).hostname
  return isValidImageId(id) ? id : null
}

export function registerThumbProtocol(): void {
  protocol.handle('thumb', async (request) => {
    const id = idFromUrl(request.url)
    if (!id) {
      return new Response('Not found', { status: 404 })
    }
    try {
      const file = await getOrCreateThumbnail(id)
      return net.fetch(pathToFileURL(file).toString())
    } catch (error) {
      console.error(`Vignette impossible : ${id}`, error)
      return new Response('Not found', { status: 404 })
    }
  })
}

// Sert l'œuvre d'origine en pleine résolution pour la contemplation.
export function registerImageProtocol(): void {
  protocol.handle('image', async (request) => {
    const id = idFromUrl(request.url)
    if (!id) {
      return new Response('Not found', { status: 404 })
    }

    try {
      const source = getSourcePath(id)
      if (!source) {
        return new Response('Not found', { status: 404 })
      }

      if (needsTranscoding(source)) {
        const jpeg = await transcodeTiff(id, source)
        return new Response(new Uint8Array(jpeg), {
          headers: { 'content-type': 'image/jpeg' }
        })
      }

      const response = await net.fetch(pathToFileURL(source).toString())
      if (!response.ok || !response.body) {
        console.error(`Source illisible : ${source} (statut ${response.status})`)
        return new Response('Not found', { status: 404 })
      }
      return new Response(response.body, {
        headers: { 'content-type': mimeTypeFor(source) }
      })
    } catch (error) {
      console.error(`Œuvre impossible : ${id}`, error)
      return new Response('Not found', { status: 404 })
    }
  })
}
