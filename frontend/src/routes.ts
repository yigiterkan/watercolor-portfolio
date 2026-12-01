import { layout, route, type RouteConfig } from '@react-router/dev/routes'

export default [
  layout('SiteLayout.tsx', [
    // Ön-render edilen sayfalar
    route('pigments', 'routes/pigments.tsx'),
    route('pigments/:slug', 'routes/pigment.tsx'),
    // Diğer sayfalar şimdilik mevcut <Routes> yapısında, tarayıcıda çalışır
    route('*?', 'catchall.tsx'),
  ]),
] satisfies RouteConfig
