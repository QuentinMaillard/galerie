import { net, protocol } from 'electron'
import { pathToFileURL } from 'node:url'
import { getOrCreateThumbnail } from './thumbnails'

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
