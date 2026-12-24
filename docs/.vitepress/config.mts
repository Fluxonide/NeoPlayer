import { defineConfig } from 'vitepress';

const base = process.env.DOCS_BASE || '/';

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
        sidebar: [
            {
                text: 'Documentation',
                items: [
                    { text: 'Overview', link: '/' },
                    { text: 'What’s new', link: '/whats-new/' },
                    { text: 'Installation', link: '/guide/#installation' },
                    { text: 'Quick start', link: '/guide/#quick-start' },
                ],
            },
            {
                text: 'Playback',
                items: [
                    { text: 'Video sources', link: '/guide/#video-sources' },
                    { text: 'Quality selection', link: '/guide/#quality-selection' },
                    { text: 'Playback speed', link: '/guide/#playback-speed' },
                    { text: 'Chapters & resume', link: '/guide/#chapters-and-resume' },
                    { text: 'Seek previews', link: '/guide/#seek-previews' },
                    { text: 'Keyboard shortcuts', link: '/guide/#keyboard-shortcuts' },
                ],
            },
            {
                text: 'Reference',
                items: [
                    { text: 'Player options', link: '/guide/#player-options' },
                    { text: 'Theming', link: '/guide/#theming' },
                    { text: 'JavaScript API', link: '/guide/#javascript-api' },
                ],
            },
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
