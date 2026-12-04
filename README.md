<h1 align="center">NeoPlayer</h1>

<p align="center"><img src="docs/.vuepress/public/neoplayer-icon.svg" alt="NeoPlayer icon" width="88" height="88"></p>

<p align="center">🪩 Who said video players had to be boring?</p>

<p align="center">
  <a href="https://www.npmjs.com/package/neoplayer"><img src="https://img.shields.io/npm/v/neoplayer?style=for-the-badge&label=npm&labelColor=151926&color=dafa75&logo=npm&logoColor=dafa75" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/neoplayer"><img src="https://img.shields.io/npm/d18m/neoplayer.svg?style=for-the-badge&label=downloads&labelColor=151926&color=aebaff" alt="npm downloads"></a>
</p>

## Introduction

![NeoPlayer playing Sol Levante with the playback controls visible](docs/.vuepress/public/neoplayer-preview.png)

_Video still from [Sol Levante](https://commons.wikimedia.org/wiki/File:Sol_Levante.webm) by Akira Saitoh, Production I.G, and Netflix, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)._

NeoPlayer is an HTML5 video player with danmaku comments, keyboard shortcuts, and PNG frame capture.

**NeoPlayer supports:**

- Streaming formats
    - [HLS](https://github.com/video-dev/hls.js)
    - [FLV](https://github.com/Bilibili/flv.js)
    - [MPEG DASH](https://github.com/Dash-Industry-Forum/dash.js)
    - [WebTorrent](https://github.com/webtorrent/webtorrent)
    - Any other custom streaming formats
- Media formats
    - MP4 H.264
    - WebM
    - Ogg Theora Vorbis
- Features
    - Danmaku
    - Screenshot
    - Hotkeys
    - Quality switching
    - Thumbnails
    - Subtitle

## Install

```bash
npm install neoplayer
```

See the [NeoPlayer guide](docs/guide.md) for setup and configuration.

## Keyboard Shortcuts

| Key Combination      | Action                    |
| -------------------- | ------------------------- |
| `Space`              | Toggle Play/Pause         |
| `Left Arrow`         | Rewind 5 seconds          |
| `Right Arrow`        | Forward 5 seconds         |
| `Up Arrow`           | Increase Volume           |
| `Down Arrow`         | Decrease Volume           |
| `Backspace`          | Reset Speed to 1.0x       |
| `P`                  | Take Screenshot           |
| `A`                  | Rewind 5 seconds          |
| `D`                  | Forward 5 seconds         |
| `F`                  | Toggle Browser Fullscreen |
| `W` or `E`           | Toggle Web Fullscreen     |
| `M`                  | Toggle Mute               |
| `+`, `=`, or `` ` `` | Increase Speed (+0.05x)   |
| `-` or `~`           | Decrease Speed (-0.05x)   |
| `0` - `9`            | Seek to 0% - 90%          |
| `Enter` (Numpad)     | Reset Speed               |

## License

NeoPlayer © Fluxonide. [MIT License](LICENSE).
