import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Config } from '@react-router/dev/config'
import { LANGS, localizePath } from './src/i18n/paths.ts'
import { guidePaths, prerenderPaths } from './src/pigments/guideData.server.ts'

// Ön-render edilen sayfalar: pigment rehberi. Diğer sayfalar SPA olarak çalışır;
// sunucu, bulunamayan adresler için build/client/index.html dosyasını döndürmeli.
export default {
  appDirectory: 'src',
  ssr: false,
  prerender: () => prerenderPaths(),
  // Site haritası tam adres ister; alan adı VITE_SITE_URL ile verilmezse üretilmez.
  async buildEnd({ reactRouterConfig }) {
    const site = (process.env.VITE_SITE_URL ?? '').replace(/\/$/, '')
    if (!site) {
      console.warn('VITE_SITE_URL tanımlı değil: sitemap.xml üretilmedi.')
      return
    }
    const urls = ['/', ...guidePaths()]
      .flatMap((path) => {
        const alternates = LANGS.map(
          (lang) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${site}${localizePath(path, lang)}"/>`,
        ).join('\n')
        return LANGS.map((lang) => `  <url>\n    <loc>${site}${localizePath(path, lang)}</loc>\n${alternates}\n  </url>`)
      })
      .join('\n')
    const client = join(reactRouterConfig.buildDirectory, 'client')
    writeFileSync(
      join(client, 'sitemap.xml'),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`,
    )
    writeFileSync(join(client, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`)
  },
} satisfies Config
