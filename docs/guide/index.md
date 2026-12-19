---
outline: deep
---

<ThemeToggle />

# Guide

Get a NeoPlayer instance on the page, then add the controls and media features you need.

## Installation

```bash
npm install neoplayer
```

## Quick start

Add a container to your page. Import NeoPlayer and its stylesheet in your application code.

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

Give the container a width. NeoPlayer fills that width and keeps the video's aspect ratio.

```css
#player {
    max-width: 960px;
}
```

## Video sources

Set `video.url` to the media URL. NeoPlayer detects common streaming formats when `type` is `auto`.

| Type     | Format                                | Extra library |
| -------- | ------------------------------------- | ------------- |
| `normal` | MP4, WebM and browser-supported video | None          |
| `hls`    | HLS playlists                         | hls.js        |
| `dash`   | MPEG-DASH                             | dash.js       |
| `flv`    | FLV                                   | flv.js        |

Load the relevant library before creating the player. You can also supply a custom playback function through `video.customType`.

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

Provide a list of sources and the initial quality index.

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

## Player options

| Option          | Purpose                                                                         |
| --------------- | ------------------------------------------------------------------------------- |
| `container`     | Required HTML element for the player                                            |
| `video`         | Required media source or quality list                                           |
| `autoplay`      | Start playback when allowed by the browser                                      |
| `theme`         | Accent color for icons, bars, sliders, and toggles (e.g. `'#dafa75'`)           |
| `loop`          | Repeat the current video                                                        |
| `live`          | Enable live stream UI badge and behavior                                        |
| `volume`        | Initial volume from `0` to `1`                                                  |
| `playbackSpeed` | Custom list of speed presets (defaults to `[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]`) |
| `autoThumbnails` | Set to `true` to generate seek previews on demand for direct video and HLS. Defaults to `false`. A supplied `video.thumbnails` sprite takes priority. |
| `hotkey`        | Enable player keyboard shortcuts                                                |
| `globalHotkey`  | Listen for keyboard shortcuts even when the player is not focused               |
| `screenshot`    | Show the camera button                                                          |
| `airplay`       | Show AirPlay control when supported                                             |
| `chromecast`    | Show Chromecast control when supported                                          |
| `lang`          | Interface language (`en`, `zh-cn`, `zh-tw`, `ko`, `de`, `ja`, `ru`)             |
| `subtitle`      | External subtitle track or list of tracks                                       |
| `danmaku`       | Timed comment connection                                                        |
| `contextmenu`   | Additional right-click menu items                                               |
| `highlight`     | Mark selected moments on the progress bar                                       |

## Theming

Set `theme` in the player options to recolor **all** player accents—neobrutalist icons (play, pause, loading, volume, subtitle, camera, danmaku), progress & volume bars, thumbs, live dot, and speed controls:

```ts
const player = new NeoPlayer({
    container: document.getElementById('player')!,
    theme: '#ffdf6e',
    video: { url: '/movie.mp4', type: 'normal' },
});
```

NeoPlayer binds that value to `--neoplayer-theme` on the container element, so you can also change the theme dynamically at runtime via CSS or JavaScript:

```js
player.container.style.setProperty('--neoplayer-theme', '#00e5ff');
```

## Video info & stats

Right-click the player and select **Video info** to open a live diagnostics overlay with:

- **Viewport / Res**: rendered viewport size (with DPR) and native video resolution
- **Video FPS**: decoded frame rate (or stream metadata FPS)
- **Codecs**: video and audio codecs (`hls.js`, `dash.js`, `flv.js`, or container MIME)
- **Bitrate & Connection**: stream/decoded bitrate and estimated CDN bandwidth
- **Time / Duration**, **Buffer health**, **Dropped frames**, **Playback**, **Tracks** (active audio/subtitle), and **Danmaku amount**
- **`[Copy]` button**: copies the full stats snapshot to the clipboard

> If you use a `customType` handler for `hls.js`, assign `player.plugins.hls = hls` inside your handler so NeoPlayer can read live codecs and bandwidth estimates.

## Playback speed

Open **Settings → Speed** to adjust playback speed with presets (`0.25x`–`2x`) or the continuous slider, or use `+`, `-`, and `R` keyboard shortcuts.

## Keyboard shortcuts

Shortcuts are global by default. Set `globalHotkey: false` to limit them to the focused player.

| Key | Action |
| --- | --- |
| `Space` or `K` | Play or pause |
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

Set `screenshot: true` to show the camera control. The camera button and `P` shortcut capture the current video frame at its original resolution. Filenames use the video name and playback position in hours, minutes, seconds, and milliseconds, for example `movie_01-23-45-678.png`. Generic playlists and unnamed blob URLs use `NeoPlayer` as the prefix.

```ts
const player = new NeoPlayer({
    container: document.getElementById('player')!,
    screenshot: true,
    video: { url: '/movie.mp4', type: 'normal' },
});
```

The video source must allow canvas access. A local file or a cross-origin source with the appropriate CORS headers works.

## Danmaku

Set `danmaku` when you have a compatible comment API. The `id` identifies the video in that service.

```ts
const player = new NeoPlayer({
    container: document.getElementById('player')!,
    video: { url: '/movie.mp4', type: 'normal' },
    danmaku: {
        id: 'movie-1',
        api: 'https://your-comment-service.example/api/',
        user: 'viewer',
    },
});
```

## JavaScript API

Use the player instance to control playback or react to events.

```ts
player.play();
player.pause();
player.seek(30);
player.volume(0.5);
player.speed(1.25);
player.switchQuality(1);
player.switchVideo({ url: '/another-movie.mp4', type: 'normal' });

player.on('play', () => console.log('Playback started'));
player.on('screenshot', () => console.log('Frame captured'));

player.destroy();
```

`switchQuality` applies when `video.quality` is configured. Call `destroy()` when removing the player from the page.

## Live demo

<NeoPlayer :immediate="true"></NeoPlayer>
