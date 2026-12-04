---
home: true
footer: NeoPlayer by Fluxonide · MIT licensed
---

<ThemeToggle />

<aside class="dashboard-sidebar" aria-label="Documentation navigation">
  <div class="sidebar-brand"><img :src="$withBase('/neoplayer-icon.svg')" alt=""><strong>NEOPLAYER</strong></div>
  <div class="sidebar-group-label">EXPLORE</div>
  <a class="sidebar-link active" :href="$withBase('/')"><span>⌂</span> Overview <b>01</b></a>
  <a class="sidebar-link" :href="$withBase('/guide/')"><span>▤</span> Guide <b>02</b></a>
  <div class="sidebar-group-label">FEATURES</div>
  <a class="sidebar-link" :href="$withBase('/guide/#video-sources')"><span class="sidebar-icon purple">▶</span> Video sources</a>
  <a class="sidebar-link" :href="$withBase('/guide/#theming')"><span class="sidebar-icon yellow">◈</span> Theming</a>
  <a class="sidebar-link" :href="$withBase('/guide/#video-info-stats')"><span class="sidebar-icon green">▤</span> Video info</a>
  <a class="sidebar-link" :href="$withBase('/guide/#keyboard-shortcuts')"><span class="sidebar-icon yellow">⌨</span> Shortcuts</a>
  <a class="sidebar-link" :href="$withBase('/guide/#screenshots')"><span class="sidebar-icon green">▣</span> Screenshots</a>
  <a class="sidebar-link" :href="$withBase('/guide/#danmaku')"><span class="sidebar-icon pink">✳</span> Danmaku</a>
  <div class="sidebar-bottom"><a :href="$withBase('/guide/#installation')">Get started ↗</a><a href="https://github.com/Fluxonide/NeoPlayer">GitHub ↗</a></div>
</aside>

<div class="dashboard-topline"><span>DOCUMENTATION <i></i> OVERVIEW</span><span class="topline-shortcuts"><kbd>G</kbd> guide <kbd>P</kbd> capture a frame</span><span class="topline-status"><i></i> OPEN SOURCE</span></div>

<section class="dashboard-hero">
  <div class="hero-copy">
    <div class="hero-kicker"><i></i> THE VIDEO PLAYER WITH PERSONALITY</div>
    <h1>PLAY<br>YOUR<br><span>WAY.</span></h1>
    <p class="hero-tagline">Who said video players had to be boring?</p>
    <p class="hero-description">Video, danmaku, live playback stats, frame capture, custom theming, and keyboard control. All in one player you can make your own.</p>
    <div class="hero-actions"><a class="button-primary" :href="$withBase('/guide/')">Read the guide <span>↗</span></a><a class="button-secondary" href="#live-demo">Try the player <span>↓</span></a></div>
    <div class="hero-stats"><div><small>MEDIA</small><strong>05<span>+</span></strong><em>formats</em></div><div><small>CAPTURE</small><strong>1080<span>p</span></strong><em>demo clip</em></div><div><small>LICENSE</small><strong>MIT</strong><em>open source</em></div></div>
  </div>
  <div class="hero-stage"><div class="stage-top"><span>NEOPLAYER / PREVIEW</span><span>✦ 01</span></div><div class="stage-image"><img :src="$withBase('/neoplayer-preview.png')" alt="NeoPlayer playing an anime scene"><span class="stage-sticker">PLAY<br>ANYTHING ↗</span></div><div class="stage-bottom"><span>YOUR VIDEO, YOUR RULES.</span><span>1920 × 1080 <i></i> 00:12</span></div></div>
</section>

<section class="dashboard-section" id="features"><div class="section-header"><div><div class="section-kicker">01 / EXPLORE</div><h2>Everything you need<br>to hit play.</h2></div><p>Choose the parts that fit your app. NeoPlayer handles the rest.</p></div><div class="feature-grid">
  <a class="feature-card" :href="$withBase('/guide/#video-sources')"><span class="feature-number">01 / MEDIA</span><span class="feature-symbol purple">▶</span><h3>Video sources</h3><p>MP4, WebM, HLS, DASH, FLV, and custom playback handlers.</p><span class="feature-arrow">↗</span></a>
  <a class="feature-card" :href="$withBase('/guide/#theming')"><span class="feature-number">02 / THEME</span><span class="feature-symbol yellow">◈</span><h3>Theme &amp; icons</h3><p>Match your site with one color option or CSS variable across icons, bars, and sliders.</p><span class="feature-arrow">↗</span></a>
  <a class="feature-card" :href="$withBase('/guide/#video-info-stats')"><span class="feature-number">03 / STATS</span><span class="feature-symbol green">▤</span><h3>Live video info</h3><p>Inspect FPS, codecs, bitrate, buffer health, dropped frames, and copy stats in one click.</p><span class="feature-arrow">↗</span></a>
  <a class="feature-card" :href="$withBase('/guide/#keyboard-shortcuts')"><span class="feature-number">04 / CONTROL</span><span class="feature-symbol yellow">⌨</span><h3>Keyboard &amp; speed</h3><p>Seek, adjust 0.25x–2x speed, control volume, capture PNG frames, and toggle fullscreen.</p><span class="feature-arrow">↗</span></a>
</div></section>

<section class="install-panel"><div><div class="section-kicker">02 / GET STARTED</div><h2>One command.<br>Then play.</h2><a :href="$withBase('/guide/')">Setup and API reference ↗</a></div><div class="install-command"><small>TERMINAL</small><code>npm install neoplayer</code><span>⌘ C</span></div></section>

<section class="dashboard-section demo-section" id="live-demo"><div class="section-header"><div><div class="section-kicker">03 / LIVE DEMO</div><h2>Take the controls.</h2></div><p>A 1080p anime sample. Select the player and press <kbd>P</kbd> to save a frame.</p></div><NeoPlayer :immediate="true"></NeoPlayer></section>
