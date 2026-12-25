---
outline: deep
---

# Guide

Start with a local MP4 or [try the live demo](#live-demo).

## Installation

```bash
npm install neoplayer
```

### CDN

For a plain HTML page, load the stylesheet and browser bundle from the same release. Replace `/movie.mp4` with your video URL.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/neoplayer@latest/dist/NeoPlayer.css">
<div id="player" style="aspect-ratio: 16 / 9"></div>
<script src="https://cdn.jsdelivr.net/npm/neoplayer@latest/dist/NeoPlayer.min.js"></script>
<script>
    const player = new NeoPlayer({
        container: document.getElementById('player'),
        video: { url: '/movie.mp4' },
    });
</script>
```

## Quick start

For an npm project, add a container to your page. Import NeoPlayer and its stylesheet in your application code.

```html
<div id="player"></div>
```

```ts
import NeoPlayer from 'neoplayer';
import 'neoplayer/dist/NeoPlayer.css';

const container = document.getElementById('player');

if (container) {
    const player = new NeoPlayer({
        container,
        video: {
            url: '/movie.mp4',
            type: 'normal',
        },
    });
}
```

Reserve space for the player while the browser loads the video.

```css
#player {
    max-width: 960px;
    aspect-ratio: 16 / 9;
}
```

## Video sources

Set `video.url` to the media URL and optionally `video.pic` for a poster image. NeoPlayer detects common streaming formats when `type` is `auto`.

| Type         | Format                                | Extra library                           |
| ------------ | ------------------------------------- | --------------------------------------- |
| `normal`     | MP4, WebM and browser-supported video | None                                    |
| `hls`        | HLS playlists                         | hls.js where native HLS is unavailable  |
| `dash`       | MPEG-DASH                             | dash.js                                 |
| `flv`        | FLV                                   | flv.js                                  |
| `webtorrent` | WebTorrent                            | webtorrent                              |

Load the relevant library before creating the player. Use `pluginOptions` (`hls`, `flv`, `dash`, `webtorrent`) to pass configuration directly to the underlying library, or supply a custom playback function through `video.customType`.

```ts
const player = new NeoPlayer({
    container: document.getElementById('player')!,
    video: {
        url: '/stream.m3u8',
        type: 'hls',
    },
});
```

### Quality selection

Open **Settings → Quality** to switch between available sources. A checkmark identifies the selected quality. For a single source, the row shows the video height and hovering reveals the full resolution. The Settings icon displays HD (720p), FHD (1080p), QHD (1440p), 4K (2160p) or 8K (4320p) based on the decoded video height. Below 720p, the badge stays hidden.

When hls.js is loaded and supported, NeoPlayer uses it for HLS playback. Streams with multiple levels offer **Auto** and manual choices. Auto shows the current resolution and adapts to the connection. Native HLS playback stays available when hls.js is unavailable.

NeoPlayer remembers your last quality choice across videos and visits on the same site. If you choose **1080p** and the next video only offers **720p** and **480p**, it plays at **720p**. Your **1080p** preference stays saved. If every resolution is higher, the player uses the lowest available. Select **Auto** to return to adaptive HLS playback.

Set `rememberQuality: false` to ignore saved choices and leave them unchanged. For custom labels like **High**, provide a numeric `height` on each source to enable resolution matching.

For separate video files, provide a list of sources and the initial quality index.

```ts
const player = new NeoPlayer({
    container: document.getElementById('player')!,
    video: {
        quality: [
            { name: '1080p', url: '/movie-1080.mp4', type: 'normal' },
            { name: '720p', url: '/movie-720.mp4', type: 'normal' },
        ],
        defaultQuality: 0,
    },
});
```

## Player controls

Move the pointer over the video to reveal the controls. The skip buttons move 5 seconds at a time. The playhead shows the net change as you skip. Press **←**, **→**, **→** in quick succession to see **−5**, **0**, **+5**. Hover over the speaker to expand the volume slider. The fullscreen controls let you fill the page or enter browser fullscreen.

On desktop, the controls hide after three seconds of inactivity, even when paused. Move the mouse over the video to bring them back. They stay visible while you use a menu or scrub the timeline.

Select the timestamp to switch between elapsed time and time remaining. A minus sign marks the countdown.

Open **Settings** to check the resolution, view the source type when available, or toggle **Loop**. **Picture in picture** appears in supported browsers. Live streams hide the seek bar and loop option.

### Playback speed

Select **1×** in the control bar to open just the speed controls. **Settings** opens the full panel in the same position. Both show the current rate and the same eight presets from 0.25× to 2×, including 1.75×.

Drag the slider or use its **−** and **+** buttons for 0.05× steps. Press **R** to return to normal speed. To change the available range, pass an ascending array such as `playbackSpeed: [0.5, 1, 1.5, 2]`.

Hold **Space** for 350 ms to play at 2×, even when paused. The bottom controls hide while you hold the key. Release it to restore your previous speed and return to playing or paused. A short tap toggles playback. Live streams only support the toggle.

### Chapters and resume

Use `video.chapters` to mark chapter start times in seconds. Hover over the timeline to read the title, choose a chapter in **Settings → Chapters**, or press **[** and **]** to navigate.

```ts
const player = new NeoPlayer({
    container: document.getElementById('player')!,
    video: {
        url: '/movie.mp4',
        resumeId: 'movie-42',
        chapters: [
            { time: 0, title: 'Introduction' },
            { time: 90, title: 'Main feature' },
            { time: 540, title: 'Credits' },
        ],
    },
});
```

Use a unique, non-sensitive `resumeId` to remember a video's position in this browser. NeoPlayer saves every five seconds and on pause, page exit or source changes. Returning to the first five seconds or reaching the final five seconds clears the saved position. Omit the ID if your app manages progress. Live streams skip resume and chapters.

### Frame stepping

Pause and press **,** or **.** to move back or forward one frame. For a known frame rate, set `video.fps` (for example, `25`). Otherwise NeoPlayer estimates the interval from presented frames and falls back to 30 fps until it has a sample. Seeking is time-based, so variable frame rates and browser precision can affect the result.

### Seek previews

Set `autoThumbnails: true` to generate frames when the pointer moves over the timeline. Previews work with seekable direct video and HLS. A supplied `video.thumbnails` sprite takes priority. Live streams skip preview generation.

```ts
const player = new NeoPlayer({
    container: document.getElementById('player')!,
    autoThumbnails: true,
    video: { url: '/movie.mp4' },
});
```

Press **0** through **9** to jump to 0% through 90%. The playhead badge shows the percentage, destination time, and total duration together. Clicking or dragging the timeline updates the timestamp without a separate popup.

Press **D** twice in quick succession to see the accumulated seek time. The skip count follows the playhead above the timeline. When the toolbar can’t show both timestamps, the badge includes the new position and total duration. When controls are hidden, a slim timeline shows chapter markers without opening the toolbar.

## Subtitles

Pass `subtitle` to load one or more WebVTT tracks. When multiple tracks are provided, a track selector appears in the control bar.

```ts
const player = new NeoPlayer({
    container: document.getElementById('player')!,
    video: { url: '/movie.mp4' },
    subtitle: {
        url: [
            { subtitle: '/subs-en.vtt', lang: 'en', name: 'English' },
            { subtitle: '/subs-ja.vtt', lang: 'ja', name: 'Japanese' },
        ],
        defaultSubtitle: 'en',
        fontSize: '20px',
        bottom: '40px',
        color: '#fff',
    },
});
```

For a single track, pass a URL string (`url: '/subs.vtt'`). `defaultSubtitle` accepts a matching `lang`, `name`, or zero-based index.

`subtitle.bottom` sets the minimum distance from the bottom of the player. It defaults to `40px` and accepts CSS lengths or percentages. Captions move up when the controls or seek badge appear, then return to your chosen position when they hide.

## Highlights and context menu

Use `highlight` to mark key moments on the progress bar and `contextmenu` to add custom items (with optional `icon` and `shortcut`) to the right-click menu.

```ts
const player = new NeoPlayer({
    container: document.getElementById('player')!,
    video: { url: '/movie.mp4' },
    highlight: [
        { time: 30, text: 'Opening' },
        { time: 180, text: 'Chorus' },
    ],
    contextmenu: [
        { text: 'Project repo', link: 'https://github.com/Fluxonide/NeoPlayer' },
        { text: 'Reset speed', shortcut: 'R', click: (p) => p.speed(1) },
    ],
});
```

## Player options

| Option               | Purpose                                                                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `container`          | Required HTML element for the player                                                                                                         |
| `video`              | Required media source (`url`, `pic`, `type`, `quality`, `defaultQuality`, `thumbnails`, `chapters`, `resumeId`, `fps`, `name`, `customType`) |
| `autoplay`           | Start playback when allowed by the browser (`false`)                                                                                         |
| `theme`              | Accent color for icons, bars, sliders, and toggles (e.g. `'#dafa75'`)                                                                        |
| `loop`               | Repeat the current video (`false`)                                                                                                           |
| `live`               | Enable live stream UI badge and behavior (`false`)                                                                                           |
| `preload`            | Media preload hint: `'none'`, `'metadata'` (default), or `'auto'` (`'none'` for `webtorrent`)                                                |
| `volume`             | Initial volume from `0` to `1` (`1`)                                                                                                         |
| `playbackSpeed`      | Custom list of speed presets (`[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]`)                                                                    |
| `autoThumbnails`     | Generate seek previews on demand for direct video and HLS (`false`). A supplied `video.thumbnails` sprite takes priority                     |
| `hotkey`             | Enable player keyboard shortcuts (`true`)                                                                                                    |
| `globalHotkey`       | Listen for keyboard shortcuts even when the player is not focused (`true`)                                                                   |
| `rememberQuality`    | Save and restore quality on this site using local storage (`true`)                                                                           |
| `mutex`              | Pause other NeoPlayer instances on the page when this one starts (`true`)                                                                    |
| `preventClickToggle` | Disable play/pause toggling when clicking the video surface (`false`)                                                                        |
| `screenshot`         | Show the camera button (`false`)                                                                                                             |
| `airplay`            | Show AirPlay control when supported (`true`)                                                                                                 |
| `chromecast`         | Show Chromecast control when supported (`false`)                                                                                             |
| `lang`               | Interface language (`en`, `zh-cn`, `zh-tw`, `ko-kr`, `de`, `ja`, `ru`)                                                                       |
| `subtitle`           | External WebVTT subtitle track or list of tracks                                                                                             |
| `danmaku`            | Timed comment connection                                                                                                                     |
| `apiBackend`         | Custom `{ send, read }` backend for danmaku                                                                                                  |
| `pluginOptions`      | Configuration passed to `hls`, `flv`, `dash`, or `webtorrent`                                                                                |
| `contextmenu`        | Additional right-click menu items                                                                                                            |
| `highlight`          | Mark selected moments on the progress bar                                                                                                    |

## Theming

Choose an accent for the play button, progress and volume bars, active controls and speed presets. Inactive icons stay neutral.

```ts
const player = new NeoPlayer({
    container: document.getElementById('player')!,
    theme: '#ffdf6e',
    video: { url: '/movie.mp4', type: 'normal' },
});
```

To change the accent without reloading the video, update `--neoplayer-theme` on the container.

```js
player.container.style.setProperty('--neoplayer-theme', '#00e5ff');
```

NeoPlayer bundles the Latin subsets of [Space Grotesk](https://fontsource.org/fonts/space-grotesk) for the interface and [Space Mono](https://fontsource.org/fonts/space-mono) for keyboard hints and skip icons in its CSS. Other scripts use the system font. To match your site, set the font stack on the player container.

```js
player.container.style.setProperty('--neoplayer-font', 'system-ui, sans-serif');
player.container.style.setProperty('--neoplayer-font-mono', 'ui-monospace, monospace');
```

## Video info & stats

Right-click the player and select **Video info** to open a live diagnostics overlay with:

- **Viewport / Res**: rendered viewport size (with DPR) and native video resolution
- **Video FPS**: decoded frame rate (or stream metadata FPS)
- **Codecs**: video and audio codecs (`hls.js`, `dash.js`, `flv.js`, or container MIME)
- **Bitrate & Connection**: stream/decoded bitrate and estimated CDN bandwidth
- **Time / Duration**, **Buffer health**, **Dropped frames**, **Playback**, **Tracks** (active audio/subtitle), and **Danmaku amount**
- **Copy button**: copies the full stats snapshot to the clipboard

> If you use a `customType` handler for `hls.js`, assign `player.plugins.hls = hls` inside your handler so NeoPlayer can read live codecs and bandwidth estimates.

## Keyboard shortcuts

Press **?** or right-click the player and select **Keyboard shortcuts** to see the controls while watching. Both Keyboard shortcuts and Video info open in the top-left of the player. Press **Esc** or select **×** to close the active panel.

Shortcuts are global by default. The demos on this site use focused shortcuts so you can scroll the guide with the arrow keys. Set `globalHotkey: false` to limit them to the focused player.

| Key | Action |
| --- | --- |
| `Space` or `K` | Play or pause |
| Hold `Space` | Temporarily play at 2×, even from pause |
| `,` / `.` | Step backward or forward while paused |
| `[` / `]` | Previous or next chapter |
| `?` | Toggle the keyboard shortcut guide |
| `A` / `D` or `←` / `→` | Seek back or forward 5 seconds |
| `J` / `L` | Seek back or forward 10 seconds |
| `0`–`9` | Jump to 0%–90% of the video |
| `Q` / `E` or `↓` / `↑` | Lower or raise volume by 10 percentage points |
| `M` | Mute or unmute |
| `+` (or `=`) / `-` | Raise or lower speed by 0.1× |
| `Shift+W` / `Shift+S` | Raise or lower speed by 0.05× |
| `R` | Reset speed to 1× |
| `F` | Toggle browser fullscreen |
| `T` | Toggle web fullscreen |
| `Esc` | Exit fullscreen |
| `P` | Save the current frame as a PNG |

## Screenshots

Set `screenshot: true` to show the camera control. The camera button and `P` shortcut capture the current video frame at its original resolution. For download links without a readable filename, set `video.name` to the title you want. For example, capturing a frame at 1 minute and 23.456 seconds produces `My Movie_00-01-23-456.png`.

```ts
const player = new NeoPlayer({
    container: document.getElementById('player')!,
    screenshot: true,
    video: { url: '/files/file-download/12345', name: 'My Movie.mp4' },
});
```

NeoPlayer removes common media extensions and limits the prefix to 235 UTF-8 bytes. Without a name, it uses the filename in the URL or falls back to `NeoPlayer`. When calling `switchVideo()`, pass a new `name` or omit it to resume automatic detection.

The video source must allow canvas access. A local file or a cross-origin source with the appropriate CORS headers works.

## Danmaku

Set `danmaku` when you have a compatible comment API. The `id` identifies the video in that service.

```ts
const player = new NeoPlayer({
    container: document.getElementById('player')!,
    video: { url: '/movie.mp4' },
    danmaku: {
        id: 'movie-1',
        api: 'https://your-comment-service.example/api/',
        user: 'viewer',
        maximum: 1000,
        speedRate: 1,
        bottom: '15%',
        unlimited: false,
    },
});
```

You can also pass `token` for authenticated sending, `addition` for extra comment endpoint URLs, or a custom `apiBackend` with `send` and `read` handlers.

## JavaScript API

Use the player instance to control playback, UI panels, or react to events.

```ts
player.play();
player.pause();
player.toggle();
player.seek(30);
player.volume(0.5);
player.toggleMute();
player.speed(1.25);
player.switchQuality(1);
player.switchVideo({ url: '/another-movie.mp4', type: 'normal' });
player.notice('Saved');
player.resize();

player.fullScreen.request('browser'); // or 'web'
player.fullScreen.cancel('browser');

player.subtitle?.toggle();
player.danmaku?.hide();

player.on('play', () => console.log('Playback started'));
player.on('screenshot', () => console.log('Frame captured'));

player.destroy();
```

`switchQuality` applies when `video.quality` is configured. Call `destroy()` when removing the player from the page.

Common events for `player.on(event, callback)`:

- **Video events**: `play`, `pause`, `ended`, `timeupdate`, `seeking`, `seeked`, `ratechange`, `volumechange`, `loadedmetadata`, `waiting`, `error`
- **Player events**: `screenshot`, `quality_start`, `quality_end`, `fullscreen`, `fullscreen_cancel`, `webfullscreen`, `webfullscreen_cancel`, `subtitle_show`, `subtitle_hide`, `subtitle_change`, `danmaku_send`, `danmaku_show`, `danmaku_hide`, `notice_show`, `notice_hide`, `resize`, `destroy`

## Live demo

The demo streams the full [Bocchi the Rock! opening](https://cdn.rapidfile.cc/sTb8s6SXKa/BocchiTheRock-OP1-NCBD1080.webm), animated by CloverWorks and sourced from AnimeThemes in 1080p.

Hover over the timeline for previews or use the color buttons to try a different accent. Select the camera button or press **P** with the player focused to save a 1080p PNG.

<NeoPlayer immediate interactive />
