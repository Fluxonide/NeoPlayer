module.exports = {
    base: process.env.DOCS_BASE || (process.env.CF_PAGES ? '/' : '/NeoPlayer/'),
    plugins: {
        '@vuepress/back-to-top': true,
    },
    locales: {
        '/': {
            lang: 'en-US',
            title: 'NeoPlayer',
            description: '🪩 Who said video players had to be boring?',
        },
    },
    configureWebpack: { node: { global: true } },
    head: [
        ['link', { rel: 'icon', href: '/neoplayer-icon.svg' }],
        ['script', { src: 'https://cdn.jsdelivr.net/npm/flv.js/dist/flv.min.js' }],
        ['script', { src: 'https://cdn.jsdelivr.net/npm/hls.js/dist/hls.min.js' }],
        ['script', { src: 'https://cdn.jsdelivr.net/npm/dashjs/dist/dash.all.min.js' }],
        ['script', { src: 'https://cdn.jsdelivr.net/webtorrent/latest/webtorrent.min.js' }],
    ],
    theme: 'vuepress-theme-neoplayer',
    themeConfig: {
        logo: '/neoplayer-icon.svg',
        search: false,
        repo: 'Fluxonide/NeoPlayer',
        editLinks: true,
        docsDir: '.',
        nav: [
            {
                text: 'Guide',
                link: '/guide/',
            },
        ],
    },
};
