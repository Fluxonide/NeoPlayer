---
title: What’s new
pageClass: release-notes
---

# What’s new

<nav class="release-links" aria-label="Latest releases">
  <a href="#stable">Latest stable <strong>1.5.1</strong></a>
</nav>

## 1.5.1 · Stable {#stable}

Try the [live demo](/#live-demo) or install the latest release.

```bash
npm install neoplayer@1.5.1
```

![NeoPlayer v1.5.1 Volume Hover Fix banner](./1.5.1-banner.webp)

### Volume slider hover and thumb alignment

- **Control hover expansion:** Hovering anywhere over the volume control now expands the volume slider sideways, rather than only when hovering inside the inner bar container.
- **Thumb alignment:** Centered the slider thumb vertically on the volume track with `top: 50%` and `translateY(-50%)`.
- **Regression test:** Added a Playwright test verifying that hovering the volume control expands `.neoplayer-volume-bar-wrap` to `60px`.

## 1.5.0 {#v1-5-0}

Try the [live demo](/#live-demo) or install the latest release.

```bash
npm install neoplayer@1.5.0
```

### Quality, HLS, and status notices

Quality switching and media notices now show `spinner`, `check`, and `warning` icons across all 7 locales. Switching quality displays an animated spinner (`Switching to …`), confirms with a temporary checkmark, and surfaces a warning if the switch fails or a media library is missing.

![Quality switch notice toast showing an animated spinner and Switching to 720p…](./notice-icons.webp)

### Bundled typography

NeoPlayer now bundles Latin WOFF2 subsets of **Space Grotesk** and **Space Mono** directly in `NeoPlayer.css`, so controls, timecodes, and skip badges render consistently in standalone embeds. Override `--neoplayer-font` or `--neoplayer-font-mono` on the player container to customize them. [See the theming guide](/guide/#theming).

### Keyboard focus and subtitle menu

The subtitle menu is keyboard-ready with `aria-expanded` state and focus restoration across menus and panels. The control bar stays visible while focused, and subtitles stay clear of the controls when the bar is open.

![NeoPlayer subtitle menu open with English, Japanese, and Off tracks above the control bar](./subtitle-menu.webp)

### Mobile layout, timeline, and HLS reliability

- **Mobile & dark themes:** Refined touch layouts, narrowed spacing at `@container (max-width: 330px)`, centered mobile play icons, and improved control legibility on dark themes.
- **Timeline & seek animations:** Animated seek badge transitions and net offset updates, guarded scrub state, and displayed the active buffered range.
- **HLS & quality switching:** Preserved playback state during quality switches, restored the timeline on failed switches, and added bounded HLS error recovery.

::: details 1.5.0 release candidates · 4 builds

- **1.5.0-rc.1** migrated the entire codebase from legacy JavaScript to modular TypeScript, split stylesheets and locales by domain, and replaced player glyphs with SVGs.
- **1.5.0-rc.1.1** added smooth animations for the seek badge and net skip offset.
- **1.5.0-rc.2** added the Playwright regression test suite, keyboard focus management, subtitle clearance above controls, mobile touch layout improvements, and HLS/quality-switch stability fixes.
- **1.5.0-rc.2.1** bundled Space Grotesk and Space Mono fonts, added `spinner` and `warning` notice icons, and standardized quality, HLS, PiP, and resume notices.

:::

## 1.4.1 {#v1-4-1}

Try the [live demo](/#live-demo) or install the latest release.

```bash
npm install neoplayer@1.4.1
```

### Shortcut hints and five-second skips

Hover over a control to see its keyboard shortcut. The speaker shows **Mute** and **M** until you mute the video, then changes to **Unmute**.

![NeoPlayer with the Mute tooltip and M key above the speaker button](./shortcuts.webp)

The skip buttons now jump five seconds, just like the arrow keys. Use **J** and **L** for ten-second jumps. [See all keyboard shortcuts](/guide/#keyboard-shortcuts).

### Timeline feedback

Press **→** twice to skip ten seconds. The badge changes from **+5** to **+10** and moves with the progress bar, even when the controls are hidden. Press **←** to start counting in the other direction.

![The +5 relative skip badge anchored on the progress track at 00:43](./relative-skip.webp)

Press **3** to jump to 30%—the badge moves along the track to the target position. If a thumbnail and the badge overlap, the most recent action takes priority.

![The 30% badge anchored on the progress track at 00:26 with chapter markers visible](./timeline.webp)

### Playback speed

The speed badge appears at the top of the video, even when the controls are hidden. It updates as you drag the slider or use the keyboard.

![Compact 1.25× speed badge at the top of the video](./speed.webp)

### Context menu icons

The right-click context menu has a refreshed layout with compact icon-backed rows. Custom `contextmenu` entries can also set an `icon` (`'info'`, `'keyboard'`, `'author'`, or `'player'`).

![NeoPlayer right-click context menu with icons for Video info, Keyboard shortcuts, About author, and NeoPlayer version](./contextmenu.webp)

### Notices and screenshots

Toast notices use a crisp, opaque surface with a left accent bar and `role="status"` live-region updates. Taking a screenshot now includes the capture timestamp in the notice.

![Screenshot notice toast showing ✓ Screenshot · 00:00:38](./notice.webp)

::: details 1.4.1 changes

- Restyled notice toasts with dock-gap anchoring, opaque surfaces, `prefers-reduced-motion` support, and `role="status"` accessibility attributes.
- Defaulted `notice()` opacity to `1` and included the video timestamp in screenshot notices.
- Refined error, quality-switching, and Picture-in-Picture notice copy, and removed extra margin on the time display button.

:::

::: details 1.4.1-rc.3.2 changes

- The larger seek badge and progress bar move together. The playhead square disappears immediately while the badge is visible.
- Skipping backward at the start or forward at the end no longer triggers another seek.
- Switching videos or quality clears the previous seek badge. Hover previews have more space above the timeline.

:::

::: details 1.4.1-rc.3.1 changes

- The timeline and seek badge appear and fade together, including when a video is buffering.

:::

::: details 1.4.1-rc.3 changes

- Unified relative and percentage seek badges onto the progress track playhead, removing the floating timestamp box and pointer triangle.
- Hid inactive seek badges so each new seek starts cleanly at its target position.

:::

::: details 1.4.1-rc.2 changes

- Anchored relative skip badges onto the progress track and pinned skip rails on unbuffered seeks.
- Redesigned context menu items and added an optional `icon` field for custom entries.
- Improved timer seek recovery without loading flashes and dropped `startLoad` on HLS buffer stall errors.

:::

::: details 1.4.1-rc.1 changes

- Added keyboard shortcut tooltips (`<kbd>` badges) to control bar buttons and `exit-fullscreen` / `exit-web-fullscreen` translations.
- Changed control bar skip buttons from 10 seconds to 5 seconds.
- Added the skip feedback badge, slim timeline rail, percentage seek display, and compact speed feedback badge.
- Fixed desktop/percentage seek auto-hide, skip badge and preview overlap, and bezel feedback cancellation on 2× boost start.

![The original 30% badge with playback time above the timeline in 1.4.1-rc.1](./1.4.1-rc.1.webp)

:::

## 1.4.0 {#v1-4-0}

### Quality and chapters in Settings

Choose a [quality level](/guide/#quality-selection) under Settings. NeoPlayer remembers your preference across videos on the same site. Expand **Chapters** to jump to a section.

![NeoPlayer Settings with playback speed presets, Chapters, and the 1080p quality row](./settings.webp)

### Resume and temporary 2× playback

- **[Resume playback](/guide/#chapters-and-resume).** Set a unique `video.resumeId` to restore the last playback position.
- **[Temporary 2× playback](/guide/#playback-speed).** Hold Space to speed up, even while paused. Release it to restore your previous speed and playback state.

::: details 1.4.0 release candidates · 4 builds

- **1.4.0-rc.1** introduced the floating control bar, skip buttons and a compact speed menu with a 1.75× preset.
- **1.4.0-rc.2** added `video.name` for screenshot filenames and showed the destination when seeking.
- **1.4.0-rc.3** added chapters, playback resume, frame stepping, temporary 2× playback and the keyboard shortcut panel.
- **1.4.0-rc.4** added remembered quality, FHD and QHD badges, and temporary 2× playback from pause. Idle controls began hiding on paused videos.

![Keyboard shortcut panel in NeoPlayer 1.4.0-rc.3](./1.4.0-rc.3.webp)

:::

## 1.3.0 · Seek previews {#v1-3-0}

Hover over the timeline to see the frame at that point before you jump. Set `autoThumbnails: true` to generate [seek previews](/guide/#seek-previews) from the video or HLS stream.

![NeoPlayer 1.3.0 showing a thumbnail at 00:24 while playback stays at 00:38](./1.3.0.webp)

::: details 1.3.0 release candidates · 4 builds

- **1.3.0-rc.1** added on-screen feedback for seeking and volume changes. The speed control moved to the right.
- **1.3.0-rc.2** introduced a speed indicator over the video and arranged playback statistics in a grid.
- **1.3.0-rc.3** added automatic thumbnail generation and kept the context menu inside the player.
- **1.3.0-rc.4** updated the keyboard shortcut reference.

![The original speed indicator showing 1.25× in NeoPlayer 1.3.0-rc.2](./1.3.0-rc.2.webp)

:::

## 1.2.0 · Theme colors {#v1-2-0}

Set `--neoplayer-theme` on the player to change the accent color across the timeline, icons and notifications. The example below uses sky blue.

![NeoPlayer 1.2.0 with sky-blue controls and the Speed and Loop settings open](./1.2.0.webp)

**Upgrading from 1.1?** Update custom CSS selectors that start with `.dplayer-` to use `.neoplayer-`.

::: details 1.2.0 release candidates · 2 builds

- **1.2.0-rc.1** renamed the CSS class prefix to `.neoplayer-` and added a dark mode to the demo.
- **1.2.0-rc.2** moved the build to Vite, the docs to VitePress and the styles from Less to CSS. The player switched from Axios to the browser’s Fetch API.

![NeoPlayer 1.2.0-rc.1 with a mint accent on the controls and timeline](./1.2.0-rc.1.webp)

:::

## 1.1.2 · Preview only {#v1-1-2}

The theme changes in these builds shipped in 1.2.0.

::: details 1.1.2 release candidates · 2 builds

- **1.1.2-rc.1** introduced the `--neoplayer-theme` CSS variable and applied the selected accent to player icons.
- **1.1.2-rc.2** extended the theme color to notification text.

![NeoPlayer 1.1.2-rc.2 with a yellow notification and matching controls](./1.1.2-rc.2.webp)

:::

## 1.1.1 · Codec detection {#v1-1-1}

The [1.1.1 patch](https://github.com/Fluxonide/NeoPlayer/tree/v1.1.1) improved audio and video codec detection for HLS streams. Video Info also began identifying streams played through Media Source Extensions and showing measured throughput instead of browser connection estimates.

## 1.1.0 · Playback statistics {#v1-1-0}

Open **Video Info** from the right-click menu to inspect resolution, dropped frames and buffer health. Use **Copy** to share the details when troubleshooting playback.

![NeoPlayer 1.1.0 showing playback statistics and the Copy action over a concert scene](./1.1.0.webp)

## 1.0.0 · First release {#v1-0-0}

The first release included keyboard playback controls, PNG frame capture and optional scrolling comments. The original toolbar placed the speed selector beside the timestamp.

![NeoPlayer 1.0.0 with the original playback controls and speed selector](./1.0.0.webp)

[Browse releases on GitHub](https://github.com/Fluxonide/NeoPlayer/releases)

---

Screenshots show the [Bocchi the Rock! opening](https://v.animethemes.moe/BocchiTheRock-OP1-NCBD1080.webm), animated by CloverWorks. Video via AnimeThemes.
