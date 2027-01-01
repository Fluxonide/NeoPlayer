import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
    await page.route('**/*', (route) => {
        if (route.request().resourceType() === 'document') {
            return route.fulfill({ contentType: 'text/html', body: '<!doctype html><div id="player" style="width:640px;height:360px"></div>' });
        }
        if (route.request().url().endsWith('/clip.webm')) return route.fulfill({ path: 'tests/clip.webm', contentType: 'video/webm' });
        return route.abort();
    });
    await page.goto('http://player.test/');
    await page.addScriptTag({ path: 'dist/NeoPlayer.min.js' });
    await page.addStyleTag({ path: 'dist/NeoPlayer.css' });
});

test.afterEach(async ({ page }) => {
    expect(await page.pageErrors()).toEqual([]);
});

test.describe('video lifecycle', () => {
    test.beforeEach(async ({ page }) => {
        await page.evaluate(async () => {
            const url = URL.createObjectURL(await (await fetch('/clip.webm')).blob());
            const quality = [
                { name: '720p', url },
                { name: '480p', url },
            ];
            window.playerInstance = new window.NeoPlayer({ container: document.querySelector('#player'), video: { url, quality } });
        });
        await page.waitForFunction(() => window.playerInstance.video.readyState >= 2);
    });

    test('bundled font keeps the clock stable and supports a player-level override', async ({ page }) => {
        const result = await page.evaluate(async () => {
            const player = window.playerInstance;
            const faces = await document.fonts.load('600 15px "NeoPlayer Space Grotesk"');
            const clock = player.template.ptime;
            const widths = ['11:11', '88:88'].map((time) => {
                clock.textContent = time;
                return clock.getBoundingClientRect().width;
            });
            const controls = [clock, player.template.speedIndicator, player.template.settingBox, player.template.infoPanel];
            const families = () => controls.map((element) => getComputedStyle(element).fontFamily);
            const defaults = families();
            player.container.style.setProperty('--neoplayer-font', 'serif');
            return { loaded: faces.length, widths, defaults, overrides: families() };
        });
        expect(result.loaded).toBe(1);
        expect(result.widths[0]).toBe(result.widths[1]);
        for (const family of result.defaults) expect(family).toContain('NeoPlayer Space Grotesk');
        for (const family of result.overrides) expect(family).toBe('serif');
    });

    test('shortcut labels use the bundled mono font and fit narrow players', async ({ page }) => {
        const result = await page.evaluate(async () => {
            const player = window.playerInstance;
            player.container.style.width = '320px';
            player.hotkey.toggleHelp();
            const panel = player.container.querySelector('.neoplayer-shortcuts');
            const faces = await document.fonts.load('700 13px "NeoPlayer Space Mono"');
            await document.fonts.ready;
            const labels = [...player.container.querySelectorAll('kbd, .neoplayer-skip text')];
            const fonts = () => labels.map((label) => getComputedStyle(label).fontFamily);
            const defaults = fonts();
            const fits = panel.scrollWidth <= panel.clientWidth;
            player.container.style.setProperty('--neoplayer-font-mono', 'monospace');
            return { loaded: faces.length, fits, defaults, overrides: fonts() };
        });
        expect(result.loaded).toBe(1);
        expect(result.fits).toBe(true);
        for (const family of result.defaults) expect(family).toContain('NeoPlayer Space Mono');
        for (const family of result.overrides) expect(family).toBe('monospace');
    });

    test('quality notices replace the spinner with a temporary confirmation', async ({ page }) => {
        const loading = await page.evaluate(() => {
            const player = window.playerInstance;
            const index = 1 - player.qualityIndex;
            player.options.video.quality[index].name = '1080p';
            player.switchQuality(index);
            const notice = player.template.noticeList.firstElementChild;
            return [notice.textContent, notice.dataset.icon, getComputedStyle(notice.querySelector('svg')).animationName];
        });
        expect(loading).toEqual(['Switching to 1080p…', 'spinner', 'neoplayer-notice-spin']);
        const notice = page.locator('#neoplayer-notice-switch-quality');
        await expect(notice).toHaveText('1080p');
        await expect(notice).toHaveAttribute('data-icon', 'check');
        await expect(notice).toHaveCount(0);
    });

    test('missing playback library restores the source and replaces the spinner', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const result = await page.evaluate(async () => {
            const player = window.playerInstance;
            const previous = player.video;
            const index = 1 - player.qualityIndex;
            player.options.video.quality[index].type = 'dash';
            player.switchQuality(index);
            const animation = getComputedStyle(player.template.noticeList.querySelector('svg')).animationName;
            await Promise.resolve();
            return [animation, player.video === previous, player.switchingQuality];
        });
        expect(result).toEqual(['none', true, false]);
        await expect(page.locator('.neoplayer-notice')).toHaveText('Quality switch failed');
    });

    test('quality changes retain mute, volume and playback speed', async ({ page }) => {
        await page.evaluate(() => {
            const player = window.playerInstance;
            player.volume(0.35, true, true);
            player.toggleMute();
            player.speed(1.75, false);
            player.switchQuality(1 - player.qualityIndex);
        });
        await page.waitForFunction(() => !window.playerInstance.switchingQuality);
        expect(
            await page.evaluate(() => {
                const { video } = window.playerInstance;
                return [video.muted, video.volume, video.playbackRate];
            })
        ).toEqual([true, 0.35, 1.75]);
    });

    test('a seek during quality loading takes priority over the original position', async ({ page }) => {
        await page.evaluate(() => {
            const player = window.playerInstance;
            player.switchQuality(1 - player.qualityIndex);
            player.video.addEventListener('loadedmetadata', () => player.seek(1.5), { once: true });
        });
        await page.waitForFunction(() => !window.playerInstance.switchingQuality);
        expect(await page.evaluate(() => window.playerInstance.video.currentTime)).toBeCloseTo(1.5);
    });

    test('pausing during a quality switch keeps the replacement paused', async ({ page }) => {
        await page.evaluate(async () => {
            const player = window.playerInstance;
            player.video.muted = true;
            await player.video.play();
            player.switchQuality(1 - player.qualityIndex);
            player.pause();
        });
        await page.waitForFunction(() => !window.playerInstance.switchingQuality);
        expect(await page.evaluate(() => window.playerInstance.video.paused)).toBe(true);
    });

    test('play toggled during loading starts the replacement muted', async ({ page }) => {
        await page.evaluate(() => {
            const player = window.playerInstance;
            player.toggleMute();
            player.switchQuality(1 - player.qualityIndex);
            player.toggle();
        });
        await page.waitForFunction(() => !window.playerInstance.switchingQuality);
        expect(
            await page.evaluate(() => {
                const { video } = window.playerInstance;
                return [video.muted, video.paused];
            })
        ).toEqual([true, false]);
    });

    test('a failed quality switch honors controls changed during loading', async ({ page }) => {
        const result = await page.evaluate(async () => {
            const player = window.playerInstance;
            const index = 1 - player.qualityIndex;
            player.options.video.quality[index].url = 'data:video/webm;base64,AAAA';
            player.switchQuality(index);
            const candidate = player.video;
            player.volume(0.4, true, true);
            player.toggleMute();
            player.speed(1.25, false);
            player.seek(1.25, true);
            await new Promise((resolve) => candidate.addEventListener('error', resolve, { once: true }));
            return [player.video.muted, player.video.volume, player.video.playbackRate, player.video.currentTime];
        });
        expect(result).toEqual([true, 0.4, 1.25, 1.25]);
        await expect(page.locator('.neoplayer-notice[data-icon="warning"]')).toHaveText('Quality switch failed');
    });

    test('rapid paused seeks use one completion handler scoped to the active video', async ({ page }) => {
        const result = await page.evaluate(() => {
            const player = window.playerInstance;
            const old = player.video;
            let pauses = 0;
            old.pause = () => pauses++;
            for (let i = 1; i <= 12; i++) player.seek(i / 10, true);
            pauses = 0;
            old.dispatchEvent(new Event('seeked'));
            const completed = pauses;
            player.seek(1.5, true);
            player.switchQuality(1 - player.qualityIndex);
            player.video.pause = () => pauses++;
            pauses = 0;
            old.dispatchEvent(new Event('seeked'));
            return { completed, stale: pauses };
        });
        expect(result).toEqual({ completed: 1, stale: 0 });
    });

    test('a shorter quality can finish switching at its last available position', async ({ page }) => {
        const result = await page.evaluate(() => {
            const player = window.playerInstance;
            player.video.currentTime = 2.8;
            player.paused = false;
            player.switchQuality(1 - player.qualityIndex);
            const next = player.video;
            Object.defineProperties(next, { duration: { value: 2.7 }, currentTime: { value: 2.7, writable: true } });
            let restarted = false;
            next.play = async () => {
                restarted = true;
            };
            next.dispatchEvent(new Event('canplay'));
            return { switching: player.switchingQuality, restarted };
        });
        expect(result).toEqual({ switching: false, restarted: false });
    });

    test('six quality changes leave only one active time update handler', async ({ page }) => {
        const counts = await page.evaluate(async () => {
            const player = window.playerInstance;
            const initial = player.video;
            const update = player.controller.updateTime.bind(player.controller);
            let calls = 0;
            player.controller.updateTime = () => {
                calls++;
                update();
            };
            for (let i = 0; i < 6; i++) {
                player.switchQuality(1 - player.qualityIndex);
                await new Promise((resolve) => player.video.addEventListener('canplay', resolve, { once: true }));
            }
            const measure = (video) => {
                calls = 0;
                video.dispatchEvent(new Event('timeupdate'));
                return calls;
            };
            const current = player.video;
            const active = measure(current);
            const stale = measure(initial);
            player.destroy();
            return { active, stale, destroyed: measure(current) };
        });
        expect(counts).toEqual({ active: 1, stale: 0, destroyed: 0 });
    });

    test('a failed quality switch restores the original video and its events', async ({ page }) => {
        const result = await page.evaluate(async () => {
            const player = window.playerInstance;
            const original = player.video;
            const index = player.qualityIndex;
            const target = 1 - index;
            player.options.video.quality[target].url = 'data:video/webm;base64,AAAA';
            player.switchQuality(target);
            const failed = player.video;
            await new Promise((resolve) => failed.addEventListener('error', resolve, { once: true }));
            let updates = 0;
            player.on('timeupdate', () => updates++);
            original.dispatchEvent(new Event('timeupdate'));
            failed.dispatchEvent(new Event('timeupdate'));
            return { restored: player.video === original && player.qualityIndex === index, switching: player.switchingQuality, updates };
        });
        expect(result).toEqual({ restored: true, switching: false, updates: 1 });
    });

    test('a failed quality switch restores the paused timeline without another timeupdate', async ({ page }) => {
        const state = await page.evaluate(async () => {
            const player = window.playerInstance;
            player.seek(1.5, true);
            await new Promise((resolve) => player.video.addEventListener('seeked', resolve, { once: true }));
            const timeline = () => [player.template.ptime.textContent, player.template.dtime.textContent, player.bar.get('played'), player.bar.get('loaded')];
            const before = timeline();
            const index = 1 - player.qualityIndex;
            player.options.video.quality[index].url = 'data:video/webm;base64,AAAA';
            player.switchQuality(index);
            const candidate = player.video;
            // The replacement can report metadata and progress before decoding fails.
            Object.defineProperties(candidate, { duration: { value: 12 }, currentTime: { value: 0 } });
            candidate.dispatchEvent(new Event('durationchange'));
            candidate.dispatchEvent(new Event('timeupdate'));
            await new Promise((resolve) => candidate.addEventListener('error', resolve, { once: true }));
            return { before, after: timeline() };
        });
        expect(state.after).toEqual(state.before);
    });

    test('a new source clears both timestamps while waiting for metadata', async ({ page }) => {
        const times = await page.evaluate(() => {
            const player = window.playerInstance;
            player.seek(1.5, true);
            player.switchVideo({ url: player.video.src });
            return [player.template.ptime.textContent, player.template.dtime.textContent];
        });
        expect(times).toEqual(['00:00', '00:00']);
    });

    test('changing source or destroying during a switch cancels late callbacks', async ({ page }) => {
        const events = await page.evaluate(() => {
            const player = window.playerInstance;
            const url = player.video.src;
            let completed = 0;
            player.on('quality_end', () => completed++);
            for (const interrupt of [() => player.switchVideo({ url }), () => player.destroy()]) {
                player.switchQuality(1 - player.qualityIndex);
                const pending = player.video;
                interrupt();
                pending.dispatchEvent(new Event('canplay'));
            }
            return { completed, switching: player.switchingQuality };
        });
        expect(events).toEqual({ completed: 0, switching: false });
    });
});

test.describe('HLS recovery', () => {
    test.beforeEach(async ({ page }) => {
        await page.clock.install();
        await page.clock.pauseAt(new Date(Date.now() + 1000));
        await page.evaluate(() => {
            window.calls = [];
            window.Hls = class {
                static isSupported() {
                    return true;
                }
                on(event, handler) {
                    if (event === 'hlsError') this.emitError = handler;
                    if (event === 'hlsFragBuffered') this.fragmentBuffered = handler;
                    if (event === 'hlsBufferFlushed') this.bufferFlushed = handler;
                }
                attachMedia(video) {
                    video.removeAttribute('src');
                    video.load();
                }
                loadSource(url) {
                    window.calls.push(url);
                }
                startLoad() {
                    window.calls.push('restart');
                }
                recoverMediaError() {
                    window.calls.push('recover');
                }
                destroy() {
                    window.calls.push('destroy');
                }
            };
            window.playerInstance = new window.NeoPlayer({ container: document.querySelector('#player'), video: { url: '/stream.m3u8', type: 'hls' } });
            window.calls.length = 0;
            window.fail = (options = {}) => window.playerInstance.plugins.hls.emitError('hlsError', { fatal: true, type: 'networkError', ...options });
        });
    });

    test('manual HLS selection acknowledges the preference while buffered frames remain', async ({ page }) => {
        const level = await page.evaluate(() => {
            const player = window.playerInstance;
            const hls = player.plugins.hls;
            Object.assign(hls, { levels: [{ height: 720 }, { height: 1080 }], currentLevel: 0, autoLevelEnabled: true });
            player.setting.updateQuality();
            player.container.querySelector('.neoplayer-quality-choice').click();
            const buttons = [...player.container.querySelectorAll('.neoplayer-quality-options button')];
            buttons.find((button) => button.textContent === '1080p').click();
            return hls.nextLevel;
        });
        expect(level).toBe(1);
        await expect(page.locator('.neoplayer-notice[data-icon="check"]')).toHaveText('Quality · 1080p');
    });

    test('paused HLS refreshes the timeline after fragment loads and buffer flushes', async ({ page }) => {
        const ends = await page.evaluate(() => {
            const { video, plugins, bar } = window.playerInstance;
            const range = { length: 1, start: () => 0, end: () => 20 };
            Object.defineProperties(video, {
                duration: { value: 100, writable: true },
                buffered: { value: range },
            });
            plugins.hls.fragmentBuffered();
            const loaded = bar.get('loaded');
            range.length = 0;
            plugins.hls.bufferFlushed();
            const flushed = bar.get('loaded');
            range.length = 1;
            video.duration = Infinity;
            plugins.hls.fragmentBuffered();
            return [loaded, flushed, bar.get('loaded')];
        });
        expect(ends).toEqual([0.2, 0, 0]);
    });

    test('coalesces errors and stops after three retries with exponential backoff', async ({ page }) => {
        for (const [index, delay] of [1000, 2000, 4000].entries()) {
            await page.evaluate(() => {
                window.fail();
                window.fail();
            });
            await page.clock.runFor(delay - 1);
            expect(await page.evaluate(() => window.calls.length)).toBe(index);
            await page.clock.runFor(1);
            expect(await page.evaluate(() => window.calls.at(-1))).toBe('restart');
        }
        await page.evaluate(() => window.fail());
        expect(await page.evaluate(() => window.calls)).toEqual(['restart', 'restart', 'restart', 'destroy']);
    });

    test('waits for connectivity and reloads the original manifest', async ({ page, context }) => {
        await context.setOffline(true);
        await page.evaluate(() => window.fail({ details: 'manifestLoadError' }));
        await page.clock.runFor(5000);
        expect(await page.evaluate(() => window.calls)).toEqual([]);
        await context.setOffline(false);
        await expect.poll(() => page.evaluate(() => window.calls)).toEqual(['http://player.test/stream.m3u8']);
    });

    test('ignores nonfatal errors and stops immediately on forbidden responses', async ({ page }) => {
        await page.evaluate(() => window.fail({ fatal: false }));
        await page.clock.runFor(2000);
        expect(await page.evaluate(() => window.calls)).toEqual([]);
        await page.evaluate(() => window.fail({ response: { code: 403 } }));
        expect(await page.evaluate(() => window.calls)).toEqual(['destroy']);
    });

    test('limits repeated decoder recovery', async ({ page }) => {
        await page.evaluate(() => {
            window.fail({ type: 'mediaError' });
            window.fail({ type: 'mediaError' });
        });
        expect(await page.evaluate(() => window.calls)).toEqual(['recover', 'destroy']);
    });

    test('cancels scheduled retries on source replacement and teardown', async ({ page }) => {
        await page.evaluate(() => {
            window.fail();
            window.playerInstance.switchVideo({ url: '/next.m3u8', type: 'hls' });
            window.fail();
            window.playerInstance.destroy();
        });
        await page.clock.runFor(5000);
        expect(await page.evaluate(() => window.calls)).toEqual(['destroy', 'http://player.test/next.m3u8', 'destroy']);
    });
});

test('play and settings icons stay centered and readable across theme changes', async ({ page }) => {
    const results = await page.evaluate(() => {
        const container = document.querySelector('#player');
        const player = new window.NeoPlayer({ container, video: { url: '/clip.webm' } });
        player.setting.show();
        const context = document.createElement('canvas').getContext('2d');
        const luminance = (color) => {
            context.fillStyle = color;
            context.fillRect(0, 0, 1, 1);
            const [r, g, b] = Array.from(context.getImageData(0, 0, 1, 1).data, (byte) => {
                const channel = byte / 255;
                return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        return ['#252050', '#b7daff'].flatMap((theme) => {
            container.style.setProperty('--neoplayer-theme', theme);
            return ['play-icon', 'setting-icon', 'mobile-play'].map((name) => {
                container.classList.toggle('neoplayer-mobile', name === 'mobile-play');
                const button = container.querySelector(`.neoplayer-${name}`);
                const svg = button.querySelector('svg');
                const rect = button.getBoundingClientRect();
                const icon = svg.getBoundingClientRect();
                const settings = name === 'setting-icon';
                const light = luminance(settings ? getComputedStyle(svg).stroke : getComputedStyle(button).backgroundColor);
                const dark = luminance(settings ? getComputedStyle(container).getPropertyValue('--neoplayer-surface') : getComputedStyle(svg.querySelector('path')).fill);
                return { name, theme, width: icon.width, x: icon.x - rect.x + (icon.width - rect.width) / 2, y: icon.y - rect.y + (icon.height - rect.height) / 2, contrast: (light + 0.05) / (dark + 0.05) };
            });
        });
    });
    for (const result of results) {
        expect(result.width).toBeGreaterThan(0);
        expect(Math.abs(result.x)).toBeLessThan(1);
        expect(Math.abs(result.y)).toBeLessThan(1);
        expect(result.contrast, `${result.name} ${result.theme}`).toBeGreaterThanOrEqual(3);
    }
});

test('WebVTT cues clear the toolbar, raised tools, mobile play and hidden seek rail', async ({ page }) => {
    await page.evaluate(async () => {
        const container = document.querySelector('#player');
        const url = URL.createObjectURL(await (await fetch('/clip.webm')).blob());
        const track = URL.createObjectURL(new Blob(['WEBVTT\n\n00:00.000 --> 00:02.900\nFirst line\nSecond line\n'], { type: 'text/vtt' }));
        window.playerInstance = new window.NeoPlayer({ container, video: { url }, screenshot: true, subtitle: { url: track, bottom: '18px' } });
    });
    await page.waitForFunction(() => document.querySelector('track').readyState === 2 && window.playerInstance.video.readyState >= 2);
    await page.evaluate(() => {
        window.playerInstance.video.currentTime = 0.5;
    });
    const caption = page.locator('.neoplayer-subtitle');
    await expect(caption.locator('p')).toHaveCount(2);
    const gap = (selector) => page.evaluate((selector) => document.querySelector(selector).getBoundingClientRect().top - document.querySelector('.neoplayer-subtitle').getBoundingClientRect().bottom, selector);
    await expect.poll(() => gap('.neoplayer-controller')).toBeGreaterThan(0);
    await page.locator('.neoplayer-bar-time').evaluate((el) => el.classList.remove('hidden'));
    await expect.poll(() => gap('.neoplayer-bar-time')).toBeGreaterThan(0);
    await page.locator('.neoplayer-bar-preview').evaluate((el) => {
        el.append(document.createElement('canvas'));
        el.classList.add('neoplayer-auto-thumbnail');
    });
    await expect.poll(() => gap('.neoplayer-bar-preview')).toBeGreaterThan(0);
    await page.locator('.neoplayer-bar-preview').evaluate((el) => el.classList.remove('neoplayer-auto-thumbnail'));
    await page.locator('.neoplayer-bar-time').evaluate((el) => el.classList.add('hidden'));
    await page.locator('#player').evaluate((el) => {
        el.style.width = '360px';
        el.style.height = '203px';
    });
    await expect.poll(() => gap('.neoplayer-tools')).toBeGreaterThan(0);
    await page.locator('#player').evaluate((el) => el.classList.add('neoplayer-mobile'));
    await expect.poll(() => page.evaluate(() => document.querySelector('.neoplayer-subtitle').getBoundingClientRect().top - document.querySelector('.neoplayer-mobile-play').getBoundingClientRect().bottom)).toBeGreaterThan(0);
    await page.locator('#player').evaluate((el) => el.classList.add('neoplayer-hide-controller'));
    await expect(caption).toHaveCSS('bottom', '18px');
    await page.locator('.neoplayer-skip-feedback').evaluate((el) => el.setAttribute('data-active', ''));
    await expect.poll(() => gap('.neoplayer-skip-badge')).toBeGreaterThan(0);
    await page.locator('#player').evaluate((el) => {
        el.classList.remove('neoplayer-hide-controller');
        el.classList.add('neoplayer-fulled');
        el.style.setProperty('--neoplayer-caption-offset', '20%');
    });
    await expect(caption).toHaveCSS('bottom', `${page.viewportSize().height * 0.2}px`);
});

test.describe('keyboard focus', () => {
    test.beforeEach(async ({ page }) => {
        await page.evaluate(async () => {
            const url = URL.createObjectURL(await (await fetch('/clip.webm')).blob());
            const subtitle = URL.createObjectURL(new Blob(['WEBVTT\n\n'], { type: 'text/vtt' }));
            window.playerInstance = new window.NeoPlayer({
                container: document.querySelector('#player'),
                video: {
                    url,
                    quality: [
                        { name: '720p', url },
                        { name: '480p', url },
                    ],
                },
                subtitle: {
                    url: [
                        { lang: 'en', subtitle },
                        { lang: 'fr', subtitle: URL.createObjectURL(new Blob(['WEBVTT\n\n'], { type: 'text/vtt' })) },
                    ],
                    defaultSubtitle: 'en',
                },
            });
        });
        await page.waitForFunction(() => window.playerInstance.video.readyState >= 2);
    });

    test('changing subtitles after a quality switch targets the new track', async ({ page }) => {
        await page.evaluate(() => {
            const player = window.playerInstance;
            player.switchQuality(1 - player.qualityIndex);
        });
        await page.waitForFunction(() => !window.playerInstance.switchingQuality);
        const selected = await page.evaluate(() => {
            const player = window.playerInstance;
            const option = player.template.subtitlesItem[1];
            option.click();
            return player.video.querySelector('track').src === option.dataset.subtitle;
        });
        expect(selected).toBe(true);
    });

    test('shortcuts and video info return to the original toolbar button', async ({ page }) => {
        const opener = page.locator('.neoplayer-volume-icon');
        await opener.focus();
        await page.keyboard.press('?');
        await expect(page.locator('.neoplayer-shortcuts .neoplayer-panel-close')).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(opener).toBeFocused();
        await opener.press('Shift+F10');
        await expect(page.locator('.neoplayer-menu-item button').first()).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.locator('.neoplayer-info-panel-close')).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(opener).toBeFocused();
    });

    test('Escape backs out of quality, settings and speed before leaving web fullscreen', async ({ page }) => {
        const button = page.locator('.neoplayer-setting-icon');
        await page.evaluate(() => window.playerInstance.fullScreen.request('web'));
        await button.press('Enter');
        const quality = page.locator('.neoplayer-quality-choice');
        await quality.press('Enter');
        await expect(page.locator('.neoplayer-quality-back')).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(quality).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(button).toBeFocused();
        const speed = page.locator('.neoplayer-speed-indicator');
        await speed.press('Enter');
        await expect(page.locator('.neoplayer-speed-slider-btn-minus')).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(speed).toBeFocused();
        await expect(page.locator('#player')).toHaveClass(/neoplayer-fulled/);
        await page.keyboard.press('Escape');
        await expect(page.locator('#player')).not.toHaveClass(/neoplayer-fulled/);
    });

    test('subtitle selection and mask dismissal return focus without stealing it from the page', async ({ page }) => {
        const button = page.locator('.neoplayer-subtitles-icon');
        await button.press('Enter');
        await expect(page.locator('.neoplayer-subtitles-item').first()).toBeFocused();
        await page.keyboard.press('Tab');
        await page.keyboard.press('Enter');
        await expect(button).toBeFocused();
        await button.press('Enter');
        await expect(page.locator('.neoplayer-subtitles-item').nth(1)).toBeFocused();
        await page.locator('.neoplayer-mask').click({ position: { x: 5, y: 5 } });
        await expect(button).toBeFocused();
        await page.evaluate(() => {
            window.playerInstance.infoPanel.show();
            document.body.appendChild(document.createElement('input')).focus();
            window.playerInstance.infoPanel.hide();
        });
        await expect(page.locator('body > input')).toBeFocused();
    });
});

test.describe('touch layout', () => {
    test.use({ isMobile: true, hasTouch: true, userAgent: 'Android Mobile', viewport: { width: 320, height: 640 } });

    test.beforeEach(async ({ page }) => {
        await page.evaluate(async () => {
            const meta = document.createElement('meta');
            meta.name = 'viewport';
            meta.content = 'width=device-width, initial-scale=1';
            document.head.append(meta);
            document.body.style.margin = '0';
            const container = document.querySelector('#player');
            container.style.cssText = 'width:100%;height:min(56.25vw,100vh)';
            const url = URL.createObjectURL(await (await fetch('/clip.webm')).blob());
            const subtitle = URL.createObjectURL(new Blob(['WEBVTT\n\n'], { type: 'text/vtt' }));
            window.playerInstance = new window.NeoPlayer({
                container,
                video: {
                    url,
                    quality: [
                        { name: '720p', url },
                        { name: '480p', url },
                    ],
                },
                subtitle: {
                    url: [
                        { lang: 'en', subtitle },
                        { lang: 'fr', subtitle },
                    ],
                    defaultSubtitle: 'en',
                },
            });
        });
        await page.waitForFunction(() => window.playerInstance.video.readyState >= 2);
    });

    test('canceling a touch scrub restores the timeline and releases the gesture', async ({ page }) => {
        const state = await page.evaluate(() => {
            const player = window.playerInstance;
            const wrap = player.template.playedBarWrap;
            const { left, width } = wrap.getBoundingClientRect();
            const touch = new Touch({ identifier: 1, target: wrap, clientX: left + width / 2 });
            for (const type of ['touchstart', 'touchmove', 'touchcancel']) {
                wrap.dispatchEvent(new TouchEvent(type, { bubbles: true, changedTouches: [touch] }));
            }
            return [player.moveBar, player.bar.get('played'), player.video.currentTime];
        });
        expect(state).toEqual([false, 0, 0]);
    });

    test('toolbar targets stay reachable with long timestamps', async ({ page }) => {
        await page.evaluate(() => document.fonts.ready);
        for (const width of [320, 360, 390, 568, 844]) {
            await page.setViewportSize({ width, height: width < 500 ? 640 : 375 });
            const result = await page.evaluate(() => {
                document.querySelector('.neoplayer-ptime').textContent = '1:23:45';
                document.querySelector('.neoplayer-dtime').textContent = '2:34:56';
                const buttons = [...document.querySelectorAll('.neoplayer-controller button, .neoplayer-mobile-play')].filter((button) => button.offsetWidth && !button.closest('.neoplayer-setting-box,.neoplayer-subtitles-box'));
                const unreachable = buttons
                    .filter((button) => {
                        const { x, y, width, height } = button.getBoundingClientRect();
                        return width < 44 || height < 44 || [2, height / 2, height - 2].some((offset) => !button.contains(document.elementFromPoint(x + width / 2, y + offset)));
                    })
                    .map((button) => button.className);
                const gap = document.querySelector('.neoplayer-icons-right').getBoundingClientRect().left - document.querySelector('.neoplayer-icons-left').getBoundingClientRect().right;
                return { gap, unreachable };
            });
            expect(result.unreachable).toEqual([]);
            expect(result.gap).toBeGreaterThan(0);
            await expect(page.locator('.neoplayer-skip').first()).toBeVisible();
        }
    });

    test('the expanded seek area accepts a tap above the rail without triggering playback', async ({ page }) => {
        const rail = await page.locator('.neoplayer-bar').boundingBox();
        await page.touchscreen.tap(rail.x + rail.width / 2, rail.y - 12);
        await expect.poll(() => page.evaluate(() => window.playerInstance.video.currentTime)).toBeCloseTo(1.5, 1);
        expect(await page.evaluate(() => window.playerInstance.video.paused)).toBe(true);
        await expect(page.locator('.neoplayer-mobile-play')).toBeVisible();
    });

    test('open settings resize on rotation and allow touch speed and quality changes', async ({ page }) => {
        await page.locator('.neoplayer-setting-icon').tap();
        const menu = page.locator('.neoplayer-setting-box');
        await expect(menu).toBeVisible();
        await page.setViewportSize({ width: 568, height: 320 });
        await expect.poll(() => menu.evaluate((el) => el.clientHeight)).toBeGreaterThan(200);
        await page.locator('.neoplayer-speed-slider-btn-plus').tap();
        await expect(page.locator('.neoplayer-setting-speed-current')).toHaveText('1.05x');
        await page.locator('.neoplayer-setting-speed-item[data-speed="1.5"]').tap();
        await expect(page.locator('.neoplayer-setting-speed-current')).toHaveText('1.5x');
        await page.locator('.neoplayer-quality-choice').tap();
        await page.locator('.neoplayer-quality-options button').last().tap();
        await expect.poll(() => page.evaluate(() => window.playerInstance.qualityIndex)).toBe(1);
        await page.setViewportSize({ width: 320, height: 640 });
        await expect.poll(() => menu.evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);
        await expect.poll(() => menu.evaluate((el) => el.clientHeight)).toBeLessThan(100);
    });
});

test.describe('buffered timeline', () => {
    test.beforeEach(async ({ page }) => {
        await page.evaluate(async () => {
            const url = URL.createObjectURL(await (await fetch('/clip.webm')).blob());
            window.playerInstance = new window.NeoPlayer({ container: document.querySelector('#player'), video: { url } });
        });
        await page.waitForFunction(() => window.playerInstance.video.readyState >= 2);
        await page.evaluate(() => {
            const { video } = window.playerInstance;
            // A deterministic MSE-style timeline with an uncached gap after 30s.
            window.ranges = [
                [0, 30],
                [60, 90],
            ];
            Object.defineProperties(video, {
                duration: { value: 100, configurable: true },
                currentTime: { value: 70, writable: true, configurable: true },
                buffered: {
                    get: () => ({ length: window.ranges.length, start: (i) => window.ranges[i][0], end: (i) => window.ranges[i][1] }),
                },
            });
            video.dispatchEvent(new Event('progress'));
        });
    });

    test('interrupting a scrub restores the current buffer and ignores late releases', async ({ page }) => {
        const state = await page.evaluate(() => {
            const player = window.playerInstance;
            const wrap = player.template.playedBarWrap;
            const { left, width } = wrap.getBoundingClientRect();
            wrap.dispatchEvent(new MouseEvent('mousedown'));
            document.dispatchEvent(new MouseEvent('mousemove', { clientX: left + width / 10 }));
            const preview = player.bar.get('loaded');
            window.dispatchEvent(new Event('blur'));
            document.dispatchEvent(new MouseEvent('mouseup', { clientX: left + width / 10 }));
            return [preview, player.moveBar, player.video.currentTime, player.bar.get('loaded'), player.bar.get('played')];
        });
        expect(state).toEqual([0.3, false, 70, 0.9, 0.7]);
    });

    test('switching source mid-scrub cancels pending input', async ({ page }) => {
        const result = await page.evaluate(() => {
            const player = window.playerInstance;
            player.template.playedBarWrap.dispatchEvent(new MouseEvent('mousedown'));
            player.switchVideo({ url: player.video.src });
            document.dispatchEvent(new MouseEvent('mouseup', { clientX: 200 }));
            return [player.moveBar, player.bar.get('played'), player.bar.get('loaded')];
        });
        expect(result).toEqual([false, 0, 0]);
    });

    test('the timeline ignores scrubs before metadata and on live durations', async ({ page }) => {
        for (const duration of [NaN, Infinity, 0]) {
            const state = await page.evaluate((value) => {
                const player = window.playerInstance;
                Object.defineProperty(player.video, 'duration', { value, configurable: true });
                const wrap = player.template.playedBarWrap;
                wrap.dispatchEvent(new MouseEvent('mousedown'));
                const dragging = player.moveBar;
                document.dispatchEvent(new MouseEvent('mouseup'));
                return [dragging, player.video.currentTime];
            }, duration);
            expect(state).toEqual([false, 70]);
        }
    });

    test('backward seeks, gaps and eviction update without another download', async ({ page }) => {
        const ends = await page.evaluate(() => {
            const player = window.playerInstance;
            const result = [player.bar.get('loaded')];
            for (const position of [45, 10, 30, 60]) {
                player.seek(position);
                result.push(player.bar.get('loaded'));
            }
            window.ranges = [[0, 30]];
            player.video.dispatchEvent(new Event('timeupdate'));
            result.push(player.bar.get('loaded'));
            window.ranges = [[50, 110]];
            player.video.dispatchEvent(new Event('seeked'));
            result.push(player.bar.get('loaded'));
            player.switchVideo({ url: player.video.src });
            result.push(player.bar.get('loaded'));
            return result;
        });
        expect(ends).toEqual([0.9, 0, 0.3, 0, 0.9, 0, 1, 0]);
        await expect(page.locator('.neoplayer-skip-feedback')).toBeHidden();
    });

    test('skip feedback keeps the buffer visible through repeated seeks and updates', async ({ page }) => {
        const rail = page.locator('.neoplayer-skip-rail');
        await page.keyboard.press('ArrowRight');
        await expect(rail).toBeVisible();
        await expect(page.locator('.neoplayer-skip-badge')).toHaveText('+5');
        await expect(rail).toHaveCSS('background-image', /linear-gradient.*90%/);
        await page.evaluate(() => {
            const player = window.playerInstance;
            player.controller.hide();
            window.ranges = [[60, 95]];
            player.video.dispatchEvent(new Event('progress'));
        });
        await page.keyboard.press('ArrowRight');
        await expect(page.locator('.neoplayer-skip-badge')).toHaveText('+10');
        await expect(rail).toHaveCSS('background-image', /linear-gradient.*95%/);
        await expect(rail).toBeHidden();
        await page.evaluate(() => window.playerInstance.controller.show());
        expect(await page.locator('.neoplayer-loaded').evaluate((el) => el.style.width)).toBe('95%');
    });

    test('hovering over the volume control expands the volume slider sideways', async ({ page }) => {
        const volume = page.locator('.neoplayer-volume');
        const barWrap = page.locator('.neoplayer-volume-bar-wrap');
        await expect(barWrap).toHaveCSS('width', '0px');
        await volume.hover();
        await expect(barWrap).toBeVisible();
        await expect(barWrap).toHaveCSS('width', '60px');
    });
});
