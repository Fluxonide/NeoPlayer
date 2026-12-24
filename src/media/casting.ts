import type { NeoPlayerInstance } from '../types';

// Module-level Chromecast state
let cast: chrome.cast.Cast | undefined;
let chromecastInitialized = false;
let isCasting = false;

// Extend HTMLElement with webkitplaybacktargetavailabilitychanged for Safari AirPlay
interface AirPlayAvailabilityEvent extends Event {
    availability: 'available' | 'not-available';
}

export default class Casting {
    // Chromecast session
    private session?: chrome.cast.Session;
    private currentMedia?: chrome.cast.media.Media;

    constructor(private player: NeoPlayerInstance) {}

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
                        if (status === cast?.ReceiverAvailability.AVAILABLE) {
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
}
