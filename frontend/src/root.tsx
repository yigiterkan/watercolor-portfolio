import { useEffect, type ReactNode } from 'react'
import { CacheProvider } from '@emotion/react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration, type MetaArgs } from 'react-router'
import '@fontsource/roboto/300.css'
import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/700.css'
import '@fontsource/libre-baskerville/400.css'
import AuthProvider from './auth/AuthProvider.tsx'
import CartProvider from './cart/CartProvider.tsx'
import createEmotionCache from './createEmotionCache.ts'
import { MESSAGES, useI18n, useLang } from './i18n/index.ts'
import { langFromPath } from './i18n/paths.ts'
import theme from './theme.ts'

const clientCache = typeof window !== 'undefined' ? createEmotionCache() : null

export function Layout({ children }: { children: ReactNode }) {
  const lang = useLang()
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const content = (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  )

  return (
    <html lang={lang} suppressHydrationWarning>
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

export function meta({ location }: MetaArgs) {
  const { site } = MESSAGES[langFromPath(location.pathname)]
  return [{ title: site.name }, { name: 'description', content: site.description }]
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
  const { t } = useI18n()
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', py: 12 }}>
      <CircularProgress aria-label={t.common.loading} />
    </Box>
  )
}

export function ErrorBoundary({ error }: { error: unknown }) {
  const { t } = useI18n()
  const message = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : t.common.unexpectedError

  return (
    <Box component="main" sx={{ maxWidth: 720, mx: 'auto', p: 3 }}>
      <Alert severity="error">{message}</Alert>
    </Box>
  )
}
