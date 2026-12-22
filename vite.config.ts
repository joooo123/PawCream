import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { applyOfflineInstax } from './xhs-mini-tool/offline-instax.mjs'

const atelierAssetNames = [
  'background.png',
  'background2.png',
  'background3.png',
  'window.png',
  'pawcream.png',
  'wall-mounted cabinet.png',
  'people.png',
  'light.png',
  'lighton.png',
  'instax.png',
  'letter.png',
  'sewing machine.png',
  'bear.png',
  'music.png',
  'note.png',
  'message.png',
  'color.png',
]

const homeAssetNames = [
  'Home_mobile.png',
  'pawcream-ecg.png',
  'star-01.png',
  'star-02.png',
  'star-03.png',
  'star-04.png',
  'star-05.png',
  'star-06.png',
  'star-07.png',
  'star-08.png',
  'star-09.png',
  'star-10.png',
  'star-11.png',
  'star-12.png',
  'star-14.png',
  'star-15.png',
]

const webpAssetNames = [...atelierAssetNames, ...homeAssetNames]

const replaceAllText = (source: string, from: string, to: string) =>
  source.split(from).join(to)

function atelierTuningDefaults() {
  const replacements = [
    ['music: L(37, 40.7, 38, 0)', 'music: L(35.5, 34.8, 38, 0)'],
    ['color: L(81.5, 16.5, 30, -89)', 'color: L(80.2, 17.3, 30, -89)'],
    ['music: L(35.5, 36.3, 93.5, 0)', 'music: L(25.4, 32.5, 93.5, 0)'],
    ['color: L(84, 36.5, 83, -89)', 'color: L(82.1, 36.6, 83, -89)'],
    [
      '  `${import.meta.env.BASE_URL}assets/atelier/background4.png?v=1a26f197a42f8dd21b65760526491d93d77ab753`,\n',
      '',
    ],
  ] as const

  return {
    name: 'atelier-tuning-defaults',
    enforce: 'pre' as const,
    transform(code: string, id: string) {
      if (id.indexOf('/src/components/AtelierPlaceholderV2.tsx') === -1) return null

      let next = code
      for (const [from, to] of replacements) next = replaceAllText(next, from, to)
      return next === code ? null : { code: next, map: null }
    },
  }
}

function webpReferences() {
  return {
    name: 'pawcream-webp-references',
    enforce: 'pre' as const,
    transform(code: string, id: string) {
      if (id.indexOf('/src/') === -1) return null

      let next = code
      for (const pngName of webpAssetNames) {
        const webpName = pngName.replace(/\.png$/i, '.webp')
        next = replaceAllText(next, pngName, webpName)
        next = replaceAllText(
          next,
          pngName.split(' ').join('%20'),
          webpName.split(' ').join('%20'),
        )
      }

      return next === code ? null : { code: next, map: null }
    },
  }
}

export default defineConfig(({ command, mode }) => ({
  plugins: [
    atelierTuningDefaults(),
    command === 'build' && (mode === 'webp' || mode === 'server-webp' || mode === 'xhs-demo') ? webpReferences() : null,
    mode === 'xhs-demo' && {
      name: 'pawcream-offline-instax',
      enforce: 'pre',
      transform(code, id) {
        if (id.indexOf('/src/components/AtelierWithInstax.tsx') !== -1) return applyOfflineInstax(code)
      },
    },
    react(),
  ],
  // GitHub Pages main site and XHS demo use separate subpaths.
  base: command === 'build' && mode === 'webp'
    ? '/PawCream/'
    : command === 'build' && mode === 'xhs-demo'
      ? '/PawCream/xhs-demo/'
      : '/',
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
}))
