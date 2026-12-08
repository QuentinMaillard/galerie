import { net, protocol } from 'electron'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { getOrCreateThumbnail } from './thumbnails'
import { getSourcePath } from './registry'
import { mimeTypeFor, needsTranscoding } from './imageFormat'

const TRANSCODE_QUALITY = 95

export function registerThumbProtocol(): void {
  protocol.handle('thumb', async (request) => {
    try {
      const id = new URL(request.url).hostname
      const file = await getOrCreateThumbnail(id)
      return net.fetch(pathToFileURL(file).toString())
    } catch {
      return new Response('Not found', { status: 404 })
    }
  })
}

// Sert l'œuvre d'origine en pleine résolution pour la contemplation.
export function registerImageProtocol(): void {
  protocol.handle('image', async (request) => {
    try {
      const id = new URL(request.url).hostname
      const source = getSourcePath(id)
      if (!source) {
        return new Response('Not found', { status: 404 })
      }

      if (needsTranscoding(source)) {
        const jpeg = await sharp(source)
          .rotate()
          .jpeg({ quality: TRANSCODE_QUALITY, chromaSubsampling: '4:4:4' })
          .toBuffer()
        return new Response(new Uint8Array(jpeg), {
          headers: { 'content-type': 'image/jpeg' }
        })
      }

      const response = await net.fetch(pathToFileURL(source).toString())
      if (!response.ok || !response.body) {
        return new Response('Not found', { status: 404 })
      }
      return new Response(response.body, {
        headers: { 'content-type': mimeTypeFor(source) }
      })
    } catch {
      return new Response('Not found', { status: 404 })
    }
  })
}
