import type { NeoPlayerInstance } from '../types';
import { closePlayerMenus, rememberFocus } from '../ui/panel-focus';

class SubtitleMenu {
    private restoreFocus?: () => void;
    private player: NeoPlayerInstance;

    constructor(player: NeoPlayerInstance) {
        this.player = player;
        const { subtitle } = player.options;
        if (!subtitle) return;

        this.player.template.mask.addEventListener('click', () => {
            this.hide();
        });

        this.player.template.subtitlesButton.addEventListener('click', () => {
            if (player.template.subtitlesBox.classList.contains('neoplayer-subtitles-box-open')) this.hide();
            else this.show();
        });

        const items = this.player.template.subtitlesItem;
        const lastItemIndex = items.length - 1;

        // All subtitle tracks except the last (Off) one
        for (let i = 0; i < lastItemIndex; i++) {
            items[i].addEventListener('click', () => {
                this.hide();
                if (subtitle.index !== i) {
                    // Clear current subtitle content
                    this.player.template.subtitle.innerHTML = '<p></p>';
                    // Update track source
                    this.player.template.subtrack.src = (items[i] as HTMLElement & { dataset: DOMStringMap }).dataset.subtitle ?? '';
                    // Track current index
                    subtitle.index = i;
                    if (this.player.template.subtitle.classList.contains('neoplayer-subtitle-hide')) {
                        this.subContainerShow();
                    }
                }
            });
        }

        // Last item = "Off"
        items[lastItemIndex].addEventListener('click', () => {
            this.hide();
            if (subtitle.index !== lastItemIndex) {
                this.player.template.subtitle.innerHTML = '<p></p>';
                this.player.template.subtrack.src = '';
                subtitle.index = lastItemIndex;
                this.subContainerHide();
            }
        });
    }

    subContainerShow(): void {
        this.player.template.subtitle.classList.remove('neoplayer-subtitle-hide');
        this.player.events.trigger('subtitle_show');
    }

    subContainerHide(): void {
        this.player.template.subtitle.classList.add('neoplayer-subtitle-hide');
        this.player.events.trigger('subtitle_hide');
    }

    hide(): void {
        if (!this.player.template.subtitlesBox.classList.contains('neoplayer-subtitles-box-open')) return;
        this.player.template.subtitlesButton.setAttribute('aria-expanded', 'false');
        this.player.template.subtitlesBox.classList.remove('neoplayer-subtitles-box-open');
        this.player.template.mask.classList.remove('neoplayer-mask-show');
        this.player.controller.disableAutoHide = false;
        this.restoreFocus?.();
        this.restoreFocus = undefined;
        this.player.template.subtitlesBox.inert = true;
    }

    show(): void {
        closePlayerMenus(this.player);
        if (!this.player.container.classList.contains('neoplayer-mobile')) this.adaptiveHeight();
        const { subtitlesBox, subtitlesButton, subtitlesItem } = this.player.template;
        this.restoreFocus = rememberFocus(this.player, subtitlesBox, subtitlesButton);
        subtitlesBox.inert = false;
        subtitlesButton.setAttribute('aria-expanded', 'true');
        this.player.template.subtitlesBox.classList.add('neoplayer-subtitles-box-open');
        this.player.template.mask.classList.add('neoplayer-mask-show');
        this.player.controller.disableAutoHide = true;
        subtitlesItem[this.player.options.subtitle?.index ?? 0]?.focus({ preventScroll: true });
    }

    adaptiveHeight(): void {
        const curBoxHeight = this.player.template.subtitlesItem.length * 30 + 14;
        const stdMaxHeight = this.player.template.videoWrap.offsetHeight * 0.8;

        if (curBoxHeight >= stdMaxHeight - 50) {
            this.player.template.subtitlesBox.style.bottom = '8px';
            this.player.template.subtitlesBox.style.maxHeight = `${stdMaxHeight - 8}px`;
        } else {
            this.player.template.subtitlesBox.style.bottom = '50px';
            this.player.template.subtitlesBox.style.maxHeight = `${stdMaxHeight - 50}px`;
        }
    }
}

export default SubtitleMenu;
