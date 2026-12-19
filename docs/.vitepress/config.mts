import { defineConfig } from 'vitepress';

const base = process.env.DOCS_BASE || (process.env.CF_PAGES ? '/' : '/NeoPlayer/');

export default defineConfig({
    base,
    lang: 'en-US',
    title: 'NeoPlayer',
    description: 'Set up NeoPlayer for HTML5 video, streaming, seek previews and keyboard controls.',
    head: [['link', { rel: 'icon', href: `${base.replace(/\/$/, '')}/neoplayer-icon.svg` }]],
    themeConfig: {
        logo: '/neoplayer-icon.svg',
        search: { provider: 'local' },
        nav: [
            { text: 'Demo', link: '/#live-demo' },
            { text: 'Guide', link: '/guide/' },
            { text: 'API', link: '/guide/#javascript-api' },
        ],
        socialLinks: [{ icon: 'github', link: 'https://github.com/Fluxonide/NeoPlayer' }],
        editLink: {
            pattern: 'https://github.com/Fluxonide/NeoPlayer/edit/ts/docs/:path',
        },
        footer: {
            message: 'Released under the MIT License.',
            copyright: 'NeoPlayer by Fluxonide',
        },
    },
});
