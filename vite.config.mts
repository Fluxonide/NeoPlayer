import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const pkg = JSON.parse(readFileSync(resolve(import.meta.dirname, 'package.json'), 'utf-8')) as { version: string };

let playerVersion = pkg.version;
const refName = process.env.GITHUB_REF_NAME;
if (refName && /^v\d/.test(refName)) {
    playerVersion = refName.slice(1);
} else {
    try {
        const tag = execSync('git describe --tags --exact-match 2>/dev/null').toString().trim();
        if (/^v\d/.test(tag)) {
            playerVersion = tag.slice(1);
        }
    } catch {}
}

let gitHash = 'unknown';
try {
    gitHash = execSync('git rev-parse --short HEAD').toString().trim();
} catch {}

function devDemoPlugin(): Plugin {
    return {
        name: 'neoplayer-dev-demo',
        apply: 'serve',
        transformIndexHtml(html) {
            return html
                .replace(/<link rel="stylesheet" href="NeoPlayer\.css">\s*/g, '')
                .replace('<script src="NeoPlayer.js"></script>', '<script type="module">import NeoPlayer from "/src/ts/index.ts"; window.NeoPlayer = NeoPlayer;</script>')
                .replace('<script src="demo.js"></script>', '<script defer src="demo.js"></script>');
        },
    };
}

export default defineConfig({
    plugins: [devDemoPlugin()],
    define: {
        NEOPLAYER_VERSION: JSON.stringify(playerVersion),
        GIT_HASH: JSON.stringify(gitHash),
    },
    css: {
        transformer: 'lightningcss',
    },
    server: {
        port: 8080,
        open: '/demo/index.html',
    },
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        sourcemap: false,
        cssMinify: 'lightningcss',
        assetsInlineLimit: 40 * 1024,
        lib: {
            entry: resolve(import.meta.dirname, 'src/ts/index.ts'),
            name: 'NeoPlayer',
            formats: ['es', 'umd'],
            fileName: (format) => (format === 'es' ? 'NeoPlayer.esm.js' : 'NeoPlayer.min.js'),
            cssFileName: 'NeoPlayer',
        },
        rolldownOptions: {
            output: {
                exports: 'default',
            },
        },
    },
});
