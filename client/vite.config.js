import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import GameInfo, { gameDescription } from './src/components/GameInfo.js'

const site = 'https://typeslayer.pages.dev/'
const title = 'TypeSlayer — Free Typing Adventure Game'
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

function searchContent() {
  return {
    name: 'typeslayer-search-content',
    transformIndexHtml(html) {
      const schema = {
        '@context': 'https://schema.org',
        '@type': 'VideoGame',
        '@id': site + '#game',
        name: 'TypeSlayer', url: site, description: gameDescription,
        genre: ['Typing game', 'Fantasy adventure'],
        gamePlatform: 'Web browser', inLanguage: 'en', isAccessibleForFree: true,
        image: site + 'assets/foundry/reveal.webp'
      }
      return html.replace('<!-- search-metadata -->', `
        <meta name="description" content="${escape(gameDescription)}">
        <link rel="canonical" href="${site}">
        <meta property="og:type" content="website">
        <meta property="og:site_name" content="TypeSlayer">
        <meta property="og:title" content="${title}">
        <meta property="og:description" content="${escape(gameDescription)}">
        <meta property="og:url" content="${site}">
        <meta property="og:image" content="${site}assets/foundry/reveal.webp">
        <meta property="og:image:alt" content="The Frostforged Sentinel in TypeSlayer’s Frostbound Foundry">
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:title" content="${title}">
        <meta name="twitter:description" content="${escape(gameDescription)}">
        <meta name="twitter:image" content="${site}assets/foundry/reveal.webp">
        <script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>
      `).replace('<div id="root"></div>', `<div id="root"><main><h1>${title}</h1>${renderToStaticMarkup(createElement(GameInfo))}<p>Enable JavaScript to enter the forest and play.</p></main></div>`)
    }
  }
}

export default defineConfig({
  plugins: [react(), searchContent()],
  server: {
    port: 3000,
    open: false,
    proxy: { '/api': 'http://localhost:5000' }
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  },
  optimizeDeps: {
    include: ['phaser']
  }
})
