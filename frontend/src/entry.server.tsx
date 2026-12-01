import { Transform } from 'node:stream'
import { CacheProvider } from '@emotion/react'
import createEmotionServer from '@emotion/server/create-instance'
import { createReadableStreamFromReadable } from '@react-router/node'
import { renderToPipeableStream } from 'react-dom/server'
import { ServerRouter, type EntryContext } from 'react-router'
import createEmotionCache from './createEmotionCache.ts'

export const streamTimeout = 5_000

// Çalışan bir sunucu yok (ssr: false); bu dosya yalnızca build sırasında HTML üretmek için çalışır.
// MUI stilleri sayfa açılır açılmaz görünsün diye Emotion'ın ürettiği CSS <head>'e yazılır.
export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
) {
  const cache = createEmotionCache()
  const { extractCriticalToChunks, constructStyleTagsFromChunks } = createEmotionServer(cache)

  return new Promise<Response>((resolve, reject) => {
    let shellRendered = false

    const { pipe, abort } = renderToPipeableStream(
      <CacheProvider value={cache}>
        <ServerRouter context={routerContext} url={request.url} />
      </CacheProvider>,
      {
        // Statik üretimde her zaman içeriğin tamamı beklenir.
        onAllReady() {
          shellRendered = true
          const chunks: Buffer[] = []

          const transform = new Transform({
            transform(chunk, _encoding, callback) {
              chunks.push(chunk)
              callback()
            },
            flush(callback) {
              const html = Buffer.concat(chunks).toString()
              const emotionChunks = extractCriticalToChunks(html)
              // CSS içinde geçen "</style>" yazısı etiketi erken kapatmasın.
              emotionChunks.styles = emotionChunks.styles.map((style) => ({
                ...style,
                css: style.css.replace(/<(?=\/?style\b)/gi, '\\3c '),
              }))
              const styles = constructStyleTagsFromChunks(emotionChunks)
              this.push(styles ? html.replace('</head>', () => `${styles}</head>`) : html)
              callback()
            },
          })

          responseHeaders.set('Content-Type', 'text/html')
          resolve(
            new Response(createReadableStreamFromReadable(transform), {
              headers: responseHeaders,
              status: responseStatusCode,
            }),
          )
          pipe(transform)
        },
        onShellError(error: unknown) {
          reject(error)
        },
        onError(error: unknown) {
          responseStatusCode = 500
          if (shellRendered) console.error(error)
        },
      },
    )

    setTimeout(abort, streamTimeout + 1000)
  })
}
