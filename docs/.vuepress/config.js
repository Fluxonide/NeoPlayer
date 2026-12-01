module.exports = {
    plugins: {
        '@vuepress/back-to-top': true,
        umami: {
            trackerUrl: 'https://umami.diygod.dev',
            siteId: 'f3b469a2-8054-4bbb-8873-4035761aa4e3',
        },
    },
    locales: {
        '/': {
            lang: 'en-US',
            title: 'NeoPlayer',
            description: '🍭 Wow, such a lovely HTML5 danmaku video player',
        },
    },
    head: [
        ['link', { rel: 'icon', href: `/logo.png` }],
        ['script', { src: 'https://cdn.jsdelivr.net/npm/flv.js/dist/flv.min.js' }],
        ['script', { src: 'https://cdn.jsdelivr.net/npm/hls.js/dist/hls.min.js' }],
        ['script', { src: 'https://cdn.jsdelivr.net/npm/dashjs/dist/dash.all.min.js' }],
        ['script', { src: 'https://cdn.jsdelivr.net/webtorrent/latest/webtorrent.min.js' }],
    ],
    theme: 'vuepress-theme-dplayer',
    themeConfig: {
        repo: 'Fluxonide/dplayer-enhanced',
        editLinks: true,
        docsDir: '.',
        nav: [
            {
                text: 'Guide',
                link: '/guide/',
            },
            {
                text: 'Ecosystem',
                link: '/ecosystem/',
            },
            {
                text: 'Support DPlayer',
                link: '/support/',
            },
        ],
    },
};
