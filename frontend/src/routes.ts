import { route, type RouteConfig } from '@react-router/dev/routes'

// Mevcut <Routes> yapısı şimdilik tek bir yakalayıcı rotanın içinde çalışıyor.
export default [route('*?', 'catchall.tsx')] satisfies RouteConfig
