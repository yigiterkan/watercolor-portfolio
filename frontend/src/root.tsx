import type { ReactNode } from 'react'
import { CacheProvider } from '@emotion/react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration } from 'react-router'
import '@fontsource/roboto/300.css'
import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/700.css'
import '@fontsource/libre-baskerville/400.css'
import AuthProvider from './auth/AuthProvider.tsx'
import CartProvider from './cart/CartProvider.tsx'
import createEmotionCache from './createEmotionCache.ts'
import theme from './theme.ts'

const clientCache = typeof window !== 'undefined' ? createEmotionCache() : null

export function Layout({ children }: { children: ReactNode }) {
  const content = (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  )

  return (
    <html lang="tr">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <Meta />
        <Links />
      </head>
      <body>
        {/* Build sırasında Emotion önbelleğini entry.server.tsx sağlar. */}
        {clientCache ? <CacheProvider value={clientCache}>{content}</CacheProvider> : content}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export function meta() {
  return [{ title: 'Suluboya Galerisi' }, { name: 'description', content: 'Orijinal suluboya eserler ve baskılar.' }]
}

export default function Root() {
  return (
    <AuthProvider>
      <CartProvider>
        <Outlet />
      </CartProvider>
    </AuthProvider>
  )
}

export function HydrateFallback() {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', py: 12 }}>
      <CircularProgress aria-label="Yükleniyor" />
    </Box>
  )
}

export function ErrorBoundary({ error }: { error: unknown }) {
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : 'Beklenmeyen bir hata oluştu. Lütfen sayfayı yenileyin.'

  return (
    <Box component="main" sx={{ maxWidth: 720, mx: 'auto', p: 3 }}>
      <Alert severity="error">{message}</Alert>
    </Box>
  )
}
