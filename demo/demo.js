// stats.js: JavaScript Performance Monitor
const stats = new Stats();
stats.showPanel(0); // 0: fps, 1: ms, 2: mb, 3+: custom
stats.dom.style.left = 'auto';
stats.dom.style.right = '0px';
stats.dom.style.top = 'auto';
stats.dom.style.bottom = '0px';
document.body.appendChild(stats.dom);
function animate() {
    stats.begin();
    stats.end();
    requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

function initThemeToggle() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    const syncLabel = () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        btn.textContent = isDark ? 'Light Mode' : 'Dark Mode';
    };
    syncLabel();
    btn.addEventListener('click', () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        if (isDark) {
            document.documentElement.removeAttribute('data-theme');
            localStorage.setItem('neoplayer-demo-theme', 'light');
        } else {
            document.documentElement.setAttribute('data-theme', 'dark');
            localStorage.setItem('neoplayer-demo-theme', 'dark');
        }
        syncLabel();
    });
}

const SAMPLE_VIDEOS = {
    bunny: {
        url: 'https://vjs.zencdn.net/v/oceans.mp4',
        pic: 'https://vjs.zencdn.net/v/oceans.png',
    },
    elephants: {
        url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
        pic: 'https://media.w3.org/2010/05/sintel/poster.png',
    },
    hls: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
};

function createMockDanmakuBackend(initialComments = []) {
    return {
        read(options) {
            options.success(initialComments);
        },
        send(options) {
            options.success(options.data);
        },
    };
}

initThemeToggle();
initPlayers();
handleEvent();

function handleEvent() {
    document.getElementById('neoplayer-dialog').addEventListener('click', (e) => {
        const $clickDom = e.currentTarget;
        const isShowStatus = $clickDom.getAttribute('data-show');

        if (isShowStatus) {
            document.getElementById('float-neoplayer').style.display = 'none';
        } else {
            $clickDom.setAttribute('data-show', '1');
            document.getElementById('float-neoplayer').style.display = 'block';
        }
    });

    document.getElementById('close-dialog').addEventListener('click', () => {
        const $openDialogBtnDom = document.getElementById('neoplayer-dialog');
        $openDialogBtnDom.setAttribute('data-show', '');
        document.getElementById('float-neoplayer').style.display = 'none';
    });
}

function initPlayers() {
    // Quick Start
    window.dp1 = new NeoPlayer({
        container: document.getElementById('neoplayer1'),
        preload: 'none',
        screenshot: true,
        hotkey: true,
        video: {
            url: SAMPLE_VIDEOS.bunny.url,
            pic: SAMPLE_VIDEOS.bunny.pic,
        },
        danmaku: {
            id: 'neoplayer-demo-1',
            api: 'mock',
        },
        apiBackend: createMockDanmakuBackend([
            [1, 0, 16777215, 'NeoPlayer', 'Welcome to NeoPlayer!'],
            [3, 1, 16755200, 'NeoPlayer', 'Try keyboard shortcuts: Space, Arrows, F, M'],
        ]),
    });

    // Options, API & Events
    window.dp2 = new NeoPlayer({
        container: document.getElementById('neoplayer2'),
        preload: 'none',
        autoplay: false,
        theme: '#FADFA3',
        loop: true,
        screenshot: true,
        airplay: true,
        chromecast: true,
        hotkey: true,
        volume: 0.2,
        mutex: true,
        video: {
            url: SAMPLE_VIDEOS.bunny.url,
            pic: SAMPLE_VIDEOS.bunny.pic,
            type: 'auto',
        },
        danmaku: {
            id: 'neoplayer-demo-2',
            api: 'mock',
            maximum: 3000,
            user: 'NeoPlayer',
            bottom: '15%',
            unlimited: true,
            speedRate: 0.5,
        },
        apiBackend: createMockDanmakuBackend([
            [2, 0, 16777215, 'NeoPlayer', 'Danmaku enabled!'],
        ]),
        contextmenu: [
            {
                text: 'NeoPlayer on GitHub',
                link: 'https://github.com/Fluxonide/NeoPlayer',
            },
        ],
    });

    const events = [
        'abort', 'canplay', 'canplaythrough', 'durationchange', 'emptied', 'ended', 'error',
        'loadeddata', 'loadedmetadata', 'loadstart', 'pause', 'play',
        'playing', 'ratechange', 'seeked', 'seeking', 'stalled',
        'volumechange', 'waiting',
        'screenshot',
        'thumbnails_show', 'thumbnails_hide',
        'danmaku_show', 'danmaku_hide', 'danmaku_clear',
        'danmaku_loaded', 'danmaku_send', 'danmaku_opacity',
        'contextmenu_show', 'contextmenu_hide',
        'notice_show', 'notice_hide',
        'quality_start', 'quality_end',
        'destroy',
        'resize',
        'fullscreen', 'fullscreen_cancel', 'webfullscreen', 'webfullscreen_cancel',
        'subtitle_show', 'subtitle_hide', 'subtitle_change',
    ];
    const eventsEle = document.getElementById('events');
    for (let i = 0; i < events.length; i++) {
        dp2.on(events[i], (info) => {
            eventsEle.innerHTML += `<p>Event: ${events[i]} ${info ? `Data: <span>${JSON.stringify(info)}</span>` : ''}</p>`;
            eventsEle.scrollTop = eventsEle.scrollHeight;
        });
    }

    // Quality Switching
    window.dpQuality = new NeoPlayer({
        container: document.getElementById('neoplayer-quality'),
        preload: 'none',
        video: {
            quality: [
                {
                    name: 'HD (HLS)',
                    url: SAMPLE_VIDEOS.hls,
                    type: 'hls',
                },
                {
                    name: 'SD (MP4)',
                    url: SAMPLE_VIDEOS.bunny.url,
                    type: 'normal',
                },
            ],
            defaultQuality: 0,
            pic: SAMPLE_VIDEOS.bunny.pic,
        },
    });

    // HLS & Live Danmaku
    window.dpLive = new NeoPlayer({
        container: document.getElementById('neoplayer-live'),
        preload: 'none',
        live: true,
        danmaku: true,
        apiBackend: {
            read(options) {
                options.success([]);
            },
            send(options) {
                options.success(options.data);
            },
        },
        video: {
            url: SAMPLE_VIDEOS.hls,
            type: 'hls',
        },
    });

    // Dialog Player
    window.dpFloat = new NeoPlayer({
        container: document.getElementById('neoplayer-container'),
        preload: 'none',
        screenshot: true,
        video: {
            url: SAMPLE_VIDEOS.elephants.url,
            pic: SAMPLE_VIDEOS.elephants.pic,
        },
        danmaku: {
            id: 'neoplayer-demo-float',
            api: 'mock',
        },
        apiBackend: createMockDanmakuBackend(),
    });
}

let currentVideo = 'bunny';
function switchVideo() {
    currentVideo = currentVideo === 'bunny' ? 'elephants' : 'bunny';
    const next = SAMPLE_VIDEOS[currentVideo];
    dp2.switchVideo(
        {
            url: next.url,
            pic: next.pic,
            type: 'auto',
        },
        {
            id: `neoplayer-demo-${currentVideo}`,
            api: 'mock',
            maximum: 3000,
            user: 'NeoPlayer',
        }
    );
}
