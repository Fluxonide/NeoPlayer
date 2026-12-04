import { defineConfig } from 'vitepress';

export default defineConfig({
    base: process.env.DOCS_BASE || (process.env.CF_PAGES ? '/' : '/NeoPlayer/'),
    lang: 'en-US',
    title: 'NeoPlayer',
    description: '🪩 Who said video players had to be boring?',
    head: [
        ['link', { rel: 'icon', href: '/neoplayer-icon.svg' }],
        ['script', { src: 'https://cdn.jsdelivr.net/npm/flv.js/dist/flv.min.js' }],
        ['script', { src: 'https://cdn.jsdelivr.net/npm/hls.js/dist/hls.min.js' }],
        ['script', { src: 'https://cdn.jsdelivr.net/npm/dashjs/dist/dash.all.min.js' }],
        ['script', { src: 'https://cdn.jsdelivr.net/webtorrent/latest/webtorrent.min.js' }],
    ],
    themeConfig: {
        logo: '/neoplayer-icon.svg',
        nav: [{ text: 'Guide', link: '/guide/' }],
        socialLinks: [{ icon: 'github', link: 'https://github.com/Fluxonide/NeoPlayer' }],
        editLink: {
            pattern: 'https://github.com/Fluxonide/NeoPlayer/edit/main/docs/:path',
        },
        footer: {
            message: 'Released under the MIT License.',
            copyright: 'NeoPlayer by Fluxonide',
        },
    },
});
