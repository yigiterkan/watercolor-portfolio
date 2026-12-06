import { layout, route, type RouteConfig } from '@react-router/dev/routes'

function pages(lang: 'tr' | 'en') {
  const id = (name: string) => `${lang}-${name}`
  return [
    // Ön-render edilen sayfalar
    route('pigments', 'routes/pigments.tsx', { id: id('pigments') }),
    route('pigments/:slug', 'routes/pigment.tsx', { id: id('pigment') }),
    // Diğer sayfalar şimdilik mevcut <Routes> yapısında, tarayıcıda çalışır
    route('*?', 'catchall.tsx', { id: id('catchall') }),
  ]
}

export default [
  layout('SiteLayout.tsx', { id: 'tr' }, pages('tr')),
  route('en', 'SiteLayout.tsx', { id: 'en' }, pages('en')),
] satisfies RouteConfig
