<h1 align="center">NeoPlayer</h1>

<p align="center"><img src="docs/public/neoplayer-icon.svg" alt="NeoPlayer icon" width="88" height="88"></p>

<p align="center">🪩 Who said video players had to be boring?</p>

<p align="center">
  <a href="https://www.npmjs.com/package/neoplayer"><img src="https://img.shields.io/npm/v/neoplayer?style=for-the-badge&label=npm&labelColor=151926&color=dafa75&logo=npm&logoColor=dafa75" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/neoplayer"><img src="https://img.shields.io/npm/d18m/neoplayer.svg?style=for-the-badge&label=downloads&labelColor=151926&color=aebaff" alt="npm downloads"></a>
</p>

## Introduction

![NeoPlayer showing Kessoku Band from Bocchi the Rock! with pink playback controls, chapter markers and an FHD badge](docs/public/neoplayer-bocchi.png)

_Still from the [Bocchi the Rock! opening](https://v.animethemes.moe/BocchiTheRock-OP1-NCBD1080.webm), animated by CloverWorks. Video via AnimeThemes._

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

See the [NeoPlayer guide](https://neoplayer.ranit.tech/guide/) for setup and configuration.

## Keyboard Shortcuts

| Key                    | Action                                        |
| ---------------------- | --------------------------------------------- |
| `Space` or `K`         | Play or pause                                 |
| `A` / `D` or `←` / `→` | Seek back or forward 5 seconds                |
| `J` / `L`              | Seek back or forward 10 seconds               |
| `0`–`9`                | Jump to 0%–90% of the video                   |
| `Q` / `E` or `↓` / `↑` | Lower or raise volume by 10 percentage points |
| `M`                    | Mute or unmute                                |
| `+` (or `=`) / `-`     | Raise or lower speed by 0.1×                  |
| `Shift+W` / `Shift+S`  | Raise or lower speed by 0.05×                 |
| `R`                    | Reset speed to 1×                             |
| `F`                    | Toggle browser fullscreen                     |
| `T`                    | Toggle web fullscreen                         |
| `Esc`                  | Exit fullscreen                               |
| `P`                    | Save the current frame as a PNG               |

## Regression tests

Run the Chromium suite from the repository root with Node.js 24 and pnpm.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm exec playwright install chromium --only-shell
pnpm test
```

The suite builds NeoPlayer and tests video switching with a local WebM clip. A simulated HLS loader and browser clock exercise recovery without a live stream. GitHub Actions runs the suite on player-related pull requests.

## License

NeoPlayer © Fluxonide. [MIT License](LICENSE).
