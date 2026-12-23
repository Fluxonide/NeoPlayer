import utils from './utils';
import AutoThumbnails from './auto-thumbnails';
import Thumbnails from './thumbnails';
import Icons from './icons';
import { NeoPlayerInstance } from './types';

const DOUBLE_TAP_DELAY = 300;
const DOUBLE_TAP_SEEK_SECONDS = 5;

// Module-level Chromecast state
let cast: chrome.cast.Cast | undefined;
let chromecastInitialized = false;
let isCasting = false;

// Extend HTMLElement with webkitplaybacktargetavailabilitychanged for Safari AirPlay
interface AirPlayAvailabilityEvent extends Event {
    availability: 'available' | 'not-available';
}

class Controller {
    private player: NeoPlayerInstance;
    private autoHideTimer = 0;
    private currentChapter = -1;
    private chapters: { time: number; title: string }[] = [];
    private setAutoHideHandler?: () => void;
    private pendingTap?: { offset: number; time: number; timer: number };
    thumbnails?: Thumbnails;
    private autoThumbnails?: AutoThumbnails;
    disableAutoHide = false;

    // Chromecast session
    private session?: chrome.cast.Session;
    private currentMedia?: chrome.cast.media.Media;

    constructor(player: NeoPlayerInstance) {
        this.player = player;

        if (!utils.isMobile) {
            this.setAutoHideHandler = this.setAutoHide.bind(this);
            this.player.container.addEventListener('mousemove', this.setAutoHideHandler);
            this.player.container.addEventListener('click', this.setAutoHideHandler);
            this.player.on('play', this.setAutoHideHandler);
            this.player.on('pause', this.setAutoHideHandler);
        }

        this.initPlayButton();
        this.initThumbnails();
        this.initPlayedBar();
        this.initFullButton();
        this.initScreenshotButton();

        // Only init single subtitle button when URL is a string (not array)
        if (this.player.options.subtitle) {
            if (typeof this.player.options.subtitle.url === 'string') {
                this.initSubtitleButton();
            }
        }

        this.initHighlights();
        this.player.on('durationchange', () => this.renderChapters());
        this.player.on('emptied', () => {
            this.player.bezel.dismissSkip();
            this.renderChapters();
        });
        this.player.on('quality_start', () => this.player.bezel.dismissSkip());
        this.initAirplayButton();
        this.initChromecastButton();

        if (!utils.isMobile) {
            this.initVolumeButton();
        }
    }

    initPlayButton(): void {
        this.player.container.querySelectorAll<HTMLButtonElement>('.neoplayer-skip').forEach((button) => {
            button.addEventListener('click', () => {
                if (Number.isFinite(this.player.video.duration)) this.seekBy(Number(button.dataset.seconds));
            });
        });

        this.player.template.playButton.addEventListener('click', () => {
            this.player.toggle();
        });

        this.player.template.mobilePlayButton.addEventListener('click', () => {
            this.player.toggle();
        });

        if (!utils.isMobile) {
            if (!this.player.options.preventClickToggle) {
                this.player.template.videoWrap.addEventListener('click', () => {
                    this.player.toggle();
                });
                this.player.template.controllerMask.addEventListener('click', () => {
                    this.player.toggle();
                });
            }
        } else {
            this.player.template.videoWrap.addEventListener('click', this.handleMobileTap);
            this.player.template.controllerMask.addEventListener('click', this.handleMobileTap);
            this.player.on('fullscreen_cancel', this.clearPendingTap);
            this.player.on('webfullscreen_cancel', this.clearPendingTap);
            this.player.on('emptied', this.clearPendingTap);
            this.player.on('quality_start', this.clearPendingTap);
        }
    }

    seekBy(offset: number, end = this.player.video.duration): void {
        const { video, bezel } = this.player;
        if (this.player.moveBar) return;
        if (!Number.isFinite(video.duration) || video.duration <= 0) return;
        const start = video.currentTime;
        const target = Math.max(0, Math.min(start + offset, end, video.duration));
        if (!Number.isFinite(target) || target === start) return;
        this.player.seek(target, true);
        if (!utils.isMobile && this.isShow()) this.setAutoHide();
        bezel.showSeek(target - start, target, video.duration);
    }

    private clearPendingTap = (): void => {
        clearTimeout(this.pendingTap?.timer);
        this.pendingTap = undefined;
    };

    private handleMobileTap = (event: MouseEvent): void => {
        const { container, fullScreen, options, video } = this.player;
        const isTouchTap = 'pointerType' in event ? event.pointerType === 'touch' : event.detail > 0;
        const isFullscreen = fullScreen.isFullScreen('browser') === container || fullScreen.isFullScreen('web');

        if (!isTouchTap || !isFullscreen || options.live || !Number.isFinite(video.duration) || video.duration <= 0) {
            this.clearPendingTap();
            this.toggle();
            return;
        }

        const { left, width } = container.getBoundingClientRect();
        const offset = event.clientX < left + width / 2 ? -DOUBLE_TAP_SEEK_SECONDS : DOUBLE_TAP_SEEK_SECONDS;
        const previousTap = this.pendingTap;
        this.clearPendingTap();

        if (previousTap) {
            if (previousTap.offset === offset && event.timeStamp - previousTap.time <= DOUBLE_TAP_DELAY) {
                this.seekBy(offset);
                return;
            }
            this.toggle();
        }

        const timer = window.setTimeout(() => {
            this.pendingTap = undefined;
            this.toggle();
        }, DOUBLE_TAP_DELAY);
        this.pendingTap = { offset, time: event.timeStamp, timer };
    };

    private renderChapters(): void {
        const { options, template, video } = this.player;
        const menu = template.settingBox.querySelector<HTMLDetailsElement>('.neoplayer-chapters')!;
        const list = menu.querySelector('div')!;
        list.replaceChildren();
        template.playedBarWrap.querySelectorAll('.neoplayer-chapter-mark').forEach((mark) => mark.remove());
        this.player.bezel.skipRail.replaceChildren();
        this.chapters = (options.live || !Number.isFinite(video.duration) ? [] : (options.video.chapters ?? [])).filter(({ time, title }) => time >= 0 && time < video.duration && title).sort((a, b) => a.time - b.time);
        this.currentChapter = -1;
        menu.hidden = !this.chapters.length;
        for (const chapter of this.chapters) {
            if (chapter.time > 0) {
                const mark = document.createElement('span');
                mark.className = 'neoplayer-chapter-mark';
                mark.style.left = `${(chapter.time / video.duration) * 100}%`;
                template.playedBarWrap.append(mark);
                this.player.bezel.skipRail.append(mark.cloneNode());
            }
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'neoplayer-setting-row';
            button.textContent = chapter.title;
            const time = document.createElement('strong');
            time.textContent = utils.secondToTime(chapter.time);
            button.append(time);
            button.addEventListener('click', () => {
                this.player.seek(chapter.time);
                this.player.setting.hide();
            });
            list.append(button);
        }
        this.updateCurrentChapter(video.currentTime);
    }

    private updateCurrentChapter(time: number): void {
        if (!this.chapters.length) return;
        const index = this.chapterAt(time);
        if (this.currentChapter === index) return;
        const buttons = this.player.template.settingBox.querySelectorAll('.neoplayer-chapters button');
        buttons[this.currentChapter]?.removeAttribute('aria-current');
        buttons[index]?.setAttribute('aria-current', 'true');
        this.currentChapter = index;
    }

    private chapterAt(time: number): number {
        const next = this.chapters.findIndex((chapter) => chapter.time > time + 0.001);
        return (next === -1 ? this.chapters.length : next) - 1;
    }

    jumpChapter(direction: number): boolean {
        if (!this.chapters.length) return false;
        const index = this.chapterAt(this.player.video.currentTime) + direction;
        if (index < this.chapters.length) this.player.seek(this.chapters[index]?.time ?? 0);
        return true;
    }

    initHighlights(): void {
        this.player.on('durationchange', () => {
            if (this.player.video.duration !== 1 && this.player.video.duration !== Infinity) {
                if (this.player.options.highlight) {
                    const highlights = this.player.template.playedBarWrap.querySelectorAll<HTMLElement>('.neoplayer-highlight');
                    highlights.forEach((item) => {
                        this.player.template.playedBarWrap.removeChild(item);
                    });
                    for (const hl of this.player.options.highlight) {
                        if (!hl.text || !hl.time) continue;
                        const p = document.createElement('div');
                        p.classList.add('neoplayer-highlight');
                        p.style.left = `${(hl.time / this.player.video.duration) * 100}%`;
                        p.innerHTML = `<span class="neoplayer-highlight-text">${hl.text}</span>`;
                        this.player.template.playedBarWrap.insertBefore(p, this.player.template.playedBarTime);
                    }
                }
            }
        });
    }

    setPreviewSource(source: string, type: string): void {
        this.autoThumbnails?.destroy();
        this.autoThumbnails = undefined;
        const { options, template } = this.player;
        if (!options.autoThumbnails || options.live || this.thumbnails || !source) return;
        const isHls = type === 'hls' || /\.m3u8(?:[?#]|$)/i.test(source);
        this.autoThumbnails = new AutoThumbnails(template.barPreview, source, isHls, options.pluginOptions?.hls);
    }

    initThumbnails(): void {
        if (this.player.options.video.thumbnails) {
            this.thumbnails = new Thumbnails({
                container: this.player.template.barPreview,
                barWidth: this.player.template.barWrap.offsetWidth,
                url: this.player.options.video.thumbnails,
                events: this.player.events,
            });

            this.player.on('loadedmetadata', () => {
                this.thumbnails!.resize(160, (this.player.video.videoHeight / this.player.video.videoWidth) * 160, this.player.template.barWrap.offsetWidth);
            });
        }
    }

    updateTime(seconds = this.player.video.currentTime): void {
        this.updateCurrentChapter(seconds);
        const { ptime } = this.player.template;
        const duration = this.player.video.duration;
        const remaining = ptime.parentElement!.getAttribute('aria-pressed') === 'true' && Number.isFinite(duration);
        const value = remaining ? Math.ceil(Math.max(0, duration - seconds)) : seconds;
        const hours = Number.isFinite(duration) && duration >= 3600 && value < 3600 ? '0:' : '';
        const label = (remaining ? '−' : '') + hours + utils.secondToTime(value);
        if (ptime.textContent !== label) ptime.textContent = label;
    }

    initPlayedBar(): void {
        const time = this.player.template.ptime.parentElement!;
        time.addEventListener('click', (event) => {
            if (event.detail > 0) time.blur();
            const remaining = time.getAttribute('aria-pressed') !== 'true';
            time.setAttribute('aria-pressed', String(remaining));
            time.title = remaining ? 'Show elapsed time' : 'Show remaining time';
            this.updateTime();
        });

        const getClientX = (e: Event): number => {
            const me = e as MouseEvent & { changedTouches?: TouchList };
            return me.clientX ?? me.changedTouches?.[0]?.clientX ?? 0;
        };

        const thumbMove = (e: Event): void => {
            let percentage = (getClientX(e) - utils.getBoundingClientRectViewLeft(this.player.template.playedBarWrap)) / this.player.template.playedBarWrap.clientWidth;
            percentage = Math.max(0, Math.min(1, percentage));
            this.player.bar.set('played', percentage, 'width');
            this.updateTime(percentage * this.player.video.duration);
        };

        const thumbUp = (e: Event): void => {
            document.removeEventListener(utils.nameMap.dragEnd, thumbUp);
            document.removeEventListener(utils.nameMap.dragMove, thumbMove);
            let percentage = (getClientX(e) - utils.getBoundingClientRectViewLeft(this.player.template.playedBarWrap)) / this.player.template.playedBarWrap.clientWidth;
            percentage = Math.max(0, Math.min(1, percentage));
            this.player.bar.set('played', percentage, 'width');
            this.player.seek(percentage * this.player.video.duration, true);
            this.player.moveBar = false;
            if (!utils.isMobile) this.setAutoHide();
        };

        this.player.template.playedBarWrap.addEventListener(utils.nameMap.dragStart, () => {
            this.player.bezel.dismissSkip();
            this.player.moveBar = true;
            document.addEventListener(utils.nameMap.dragMove, thumbMove);
            document.addEventListener(utils.nameMap.dragEnd, thumbUp);
        });

        this.player.template.playedBarWrap.addEventListener(utils.nameMap.dragMove, (e: Event) => {
            if (!this.player.video.duration) return;
            const px = this.player.template.playedBarWrap.getBoundingClientRect().left;
            const tx = getClientX(e) - px;
            if (tx < 0 || tx > this.player.template.playedBarWrap.offsetWidth) return;

            const time = this.player.video.duration * (tx / this.player.template.playedBarWrap.offsetWidth);
            if (utils.isMobile) this.thumbnails?.show();
            this.thumbnails?.move(tx);
            const { playedBarTime, playedBarWrap } = this.player.template;
            const chapter = this.chapters[this.chapterAt(time)];
            const timestamp = utils.secondToTime(time);
            playedBarTime.textContent = chapter ? `${timestamp} · ${chapter.title}` : timestamp;
            playedBarTime.classList.remove('hidden');
            const width = playedBarWrap.clientWidth;
            playedBarTime.style.left = `${Math.max(0, Math.min(width - playedBarTime.offsetWidth, tx - playedBarTime.offsetWidth / 2))}px`;
            this.autoThumbnails?.move(tx, width, time, this.player.video.duration);
            this.player.bezel.checkPreview(true);
        });

        this.player.template.playedBarWrap.addEventListener(utils.nameMap.dragEnd, () => {
            if (utils.isMobile) {
                this.thumbnails?.hide();
                this.autoThumbnails?.hide();
            }
        });

        if (!utils.isMobile) {
            this.player.template.playedBarWrap.addEventListener('mouseenter', () => {
                if (this.player.video.duration) {
                    this.thumbnails?.show();
                    this.player.template.playedBarTime.classList.remove('hidden');
                }
            });

            this.player.template.playedBarWrap.addEventListener('mouseleave', () => {
                this.autoThumbnails?.hide();
                if (this.isShow()) this.setAutoHide();
                if (this.player.video.duration) {
                    this.thumbnails?.hide();
                    this.player.template.playedBarTime.classList.add('hidden');
                }
            });
        }
    }

    initFullButton(): void {
        const { browserFullButton, webFullButton } = this.player.template;
        const label = (button: HTMLElement, key: string) => this.player.template.setButtonLabel(button, this.player.tran(key));
        this.player.on('fullscreen', () => label(browserFullButton, 'exit-fullscreen'));
        this.player.on('fullscreen_cancel', () => label(browserFullButton, 'fullscreen'));
        this.player.on('webfullscreen', () => label(webFullButton, 'exit-web-fullscreen'));
        this.player.on('webfullscreen_cancel', () => label(webFullButton, 'web-fullscreen'));
        this.player.template.browserFullButton.addEventListener('click', () => {
            this.player.fullScreen.toggle('browser');
        });
        this.player.template.webFullButton.addEventListener('click', () => {
            this.player.fullScreen.toggle('web');
        });
    }

    initVolumeButton(): void {
        const getClientX = (e: Event): number => {
            const me = e as MouseEvent & { changedTouches?: TouchList };
            return me.clientX ?? me.changedTouches?.[0]?.clientX ?? 0;
        };

        const volumeMove = (e: Event): void => {
            const rect = this.player.template.volumeBarWrap.getBoundingClientRect();
            if (rect.width) this.player.volume((getClientX(e) - rect.left) / rect.width);
        };

        const volumeUp = (): void => {
            document.removeEventListener(utils.nameMap.dragEnd, volumeUp);
            document.removeEventListener(utils.nameMap.dragMove, volumeMove);
            this.player.template.volumeButton.classList.remove('neoplayer-volume-active');
        };

        this.player.template.volumeBarWrapWrap.addEventListener('click', volumeMove);

        this.player.template.volumeBarWrapWrap.addEventListener(utils.nameMap.dragStart, () => {
            document.addEventListener(utils.nameMap.dragMove, volumeMove);
            document.addEventListener(utils.nameMap.dragEnd, volumeUp);
            this.player.template.volumeButton.classList.add('neoplayer-volume-active');
        });

        this.player.template.volumeButtonIcon.addEventListener('click', () => {
            this.player.toggleMute();
        });
    }

    initScreenshotButton(): void {
        if (this.player.options.screenshot) {
            this.player.template.camareButton.addEventListener('click', () => {
                this.player.hotkey.takeScreenshot();
            });
        }
    }

    initAirplayButton(): void {
        if (this.player.options.airplay) {
            if ((window as typeof window & { WebKitPlaybackTargetAvailabilityEvent?: unknown }).WebKitPlaybackTargetAvailabilityEvent) {
                this.player.video.addEventListener(
                    'webkitplaybacktargetavailabilitychanged',
                    function (this: NeoPlayerInstance, event: Event) {
                        const e = event as AirPlayAvailabilityEvent;
                        const btn = (this as NeoPlayerInstance).template.airplayButton as HTMLButtonElement;
                        btn.disabled = e.availability !== 'available';

                        btn.addEventListener(
                            'click',
                            function (this: NeoPlayerInstance) {
                                (this.video as HTMLVideoElement & { webkitShowPlaybackTargetPicker?: () => void }).webkitShowPlaybackTargetPicker?.();
                            }.bind(this as unknown as NeoPlayerInstance)
                        );
                    }.bind(this.player)
                );
            } else {
                this.player.template.airplayButton.remove();
            }
        }
    }

    private initChromecast(): void {
        const script = document.createElement('script');
        script.setAttribute('type', 'text/javascript');
        script.setAttribute('src', 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1');
        document.body.appendChild(script);

        (window as typeof window & { __onGCastApiAvailable?: (isAvailable: boolean) => void }).__onGCastApiAvailable = (isAvailable: boolean) => {
            if (isAvailable) {
                cast = (window as typeof window & { chrome?: { cast: chrome.cast.Cast } }).chrome?.cast;
                if (!cast) return;
                const sessionRequest = new cast.SessionRequest(cast.media.DEFAULT_MEDIA_RECEIVER_APP_ID);
                const apiConfig = new cast.ApiConfig(
                    sessionRequest,
                    () => {},
                    (status: string) => {
                        if (status === cast!.ReceiverAvailability.AVAILABLE) {
                            console.log('chromecast:', status);
                        }
                    }
                );
                cast.initialize(apiConfig, () => {});
            }
        };
    }

    initChromecastButton(): void {
        if (!this.player.options.chromecast) return;

        if (!chromecastInitialized) {
            chromecastInitialized = true;
            this.initChromecast();
        }

        const launchMedia = (media: string): boolean => {
            if (!cast || !this.session) {
                window.open(media);
                return false;
            }
            const mediaInfo = new cast.media.MediaInfo(media, 'video/mp4');
            const request = new cast.media.LoadRequest(mediaInfo);
            this.session.loadMedia(
                request,
                (m: chrome.cast.media.Media) => {
                    this.currentMedia = m;
                },
                (err: chrome.cast.Error) => {
                    console.error('Error launching media', err);
                }
            );
            return true;
        };

        const discoverDevices = (): void => {
            if (!cast) return;
            cast.requestSession(
                (s: chrome.cast.Session) => {
                    this.session = s;
                    launchMedia(this.player.options.video.url);
                },
                (err: chrome.cast.Error) => {
                    if ((err as unknown as { code: string }).code === 'cancel') {
                        this.session = undefined;
                    } else {
                        console.error('Error selecting a cast device', err);
                    }
                }
            );
        };

        this.player.template.chromecastButton.addEventListener('click', () => {
            if (isCasting) {
                isCasting = false;
                this.currentMedia?.stop(
                    () => {},
                    () => {}
                );
                this.session?.stop(
                    () => {},
                    () => {}
                );
                this.initChromecast();
            } else {
                isCasting = true;
                discoverDevices();
            }
        });
    }

    initSubtitleButton(): void {
        this.player.events.on('subtitle_show', () => {
            this.player.template.subtitleButton.dataset['balloon'] = this.player.tran('hide-subs');
            this.player.template.subtitleButtonInner.style.opacity = '';
            this.player.user.set('subtitle', 1);
        });

        this.player.events.on('subtitle_hide', () => {
            this.player.template.subtitleButton.dataset['balloon'] = this.player.tran('show-subs');
            this.player.template.subtitleButtonInner.style.opacity = '0.4';
            this.player.user.set('subtitle', 0);
        });

        this.player.template.subtitleButton.addEventListener('click', () => {
            this.player.subtitle?.toggle();
        });
    }

    setAutoHide(): void {
        if (this.player.container.classList.contains('neoplayer-boosting')) return;
        this.show();
        clearTimeout(this.autoHideTimer);
        this.autoHideTimer = window.setTimeout(() => {
            const { video, moveBar, template } = this.player;
            if (video.paused && !video.currentTime && !video.played.length) return;
            if (this.disableAutoHide || moveBar || this.autoThumbnails?.visible || template.playedBarWrap.matches(':hover')) return;
            this.hide();
        }, 3000);
    }

    show(): void {
        this.player.container.classList.remove('neoplayer-hide-controller');
    }

    hide(): void {
        this.player.container.classList.add('neoplayer-hide-controller');
        this.player.setting.hide();
        this.player.comment?.hide();
    }

    isShow(): boolean {
        return !this.player.container.classList.contains('neoplayer-hide-controller');
    }

    toggle(): void {
        if (this.isShow()) {
            this.hide();
        } else {
            this.show();
        }
    }

    destroy(): void {
        this.player.bezel.dismissSkip();
        this.autoThumbnails?.destroy();
        if (utils.isMobile) {
            this.player.template.videoWrap.removeEventListener('click', this.handleMobileTap);
            this.player.template.controllerMask.removeEventListener('click', this.handleMobileTap);
            this.clearPendingTap();
        }
        if (!utils.isMobile && this.setAutoHideHandler) {
            this.player.container.removeEventListener('mousemove', this.setAutoHideHandler);
            this.player.container.removeEventListener('click', this.setAutoHideHandler);
        }
        clearTimeout(this.autoHideTimer);
    }
}

export default Controller;
