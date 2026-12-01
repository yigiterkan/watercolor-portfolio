import createCache from '@emotion/cache'

// Sunucu (build) ve tarayıcı aynı anahtarı kullanmalı; yoksa sınıf adları uyuşmaz.
export default function createEmotionCache() {
  return createCache({ key: 'mui' })
}
