import utils from '../core/utils';
import type { NeoPlayerInstance } from '../types';

class CommentInput {
    private player: NeoPlayerInstance;

    constructor(player: NeoPlayerInstance) {
        this.player = player;

        this.player.template.mask.addEventListener('click', () => {
            this.hide();
        });

        this.player.template.commentButton.addEventListener('click', () => {
            this.show();
        });

        this.player.template.commentSettingButton.addEventListener('click', () => {
            this.toggleSetting();
        });

        this.player.template.commentColorSettingBox.addEventListener('click', () => {
            const sele = this.player.template.commentColorSettingBox.querySelector<HTMLElement>('input:checked+span');
            if (sele) {
                const checked = this.player.template.commentColorSettingBox.querySelector<HTMLInputElement>('input:checked');
                if (checked) {
                    const color = checked.value;
                    const fill = this.player.template.commentSettingFill as unknown as SVGPathElement | null;
                    const sendFill = this.player.template.commentSendFill as unknown as SVGPathElement | null;
                    if (fill) fill.style.fill = color;
                    this.player.template.commentInput.style.color = color;
                    if (sendFill) sendFill.style.fill = color;
                }
            }
        });

        this.player.template.commentInput.addEventListener('click', () => {
            this.hideSetting();
        });

        this.player.template.commentInput.addEventListener('keydown', (e: KeyboardEvent) => {
            if (e.keyCode === 13) {
                this.send();
            }
        });

        this.player.template.commentSendButton.addEventListener('click', () => {
            this.send();
        });
    }

    show(): void {
        this.player.controller.disableAutoHide = true;
        this.player.template.controller.classList.add('neoplayer-controller-comment');
        this.player.template.mask.classList.add('neoplayer-mask-show');
        this.player.container.classList.add('neoplayer-show-controller');
        this.player.template.commentInput.focus();
    }

    hide(): void {
        if (!this.player.template.controller.classList.contains('neoplayer-controller-comment')) return;
        const restore = this.player.template.controller.contains(document.activeElement) || document.activeElement === document.body;
        this.player.template.controller.classList.remove('neoplayer-controller-comment');
        this.player.template.mask.classList.remove('neoplayer-mask-show');
        this.player.container.classList.remove('neoplayer-show-controller');
        this.player.controller.disableAutoHide = false;
        if (restore) this.player.template.commentButton.focus({ preventScroll: true });
        this.hideSetting();
    }

    showSetting(): void {
        this.player.template.commentSettingBox.classList.add('neoplayer-comment-setting-open');
    }

    hideSetting(): void {
        this.player.template.commentSettingBox.classList.remove('neoplayer-comment-setting-open');
    }

    toggleSetting(): void {
        if (this.player.template.commentSettingBox.classList.contains('neoplayer-comment-setting-open')) {
            this.hideSetting();
        } else {
            this.showSetting();
        }
    }

    send(): void {
        this.player.template.commentInput.blur();

        // Reject empty input
        if (!this.player.template.commentInput.value.replace(/^\s+|\s+$/g, '')) {
            this.player.notice(this.player.tran('please-input-danmaku'));
            return;
        }

        const colorInput = this.player.container.querySelector<HTMLInputElement>('.neoplayer-comment-setting-color input:checked');
        const typeInput = this.player.container.querySelector<HTMLInputElement>('.neoplayer-comment-setting-type input:checked');

        this.player.danmaku?.send(
            {
                text: this.player.template.commentInput.value,
                color: utils.color2Number(colorInput?.value ?? '#ffffff'),
                type: parseInt(typeInput?.value ?? '0', 10),
            },
            () => {
                this.player.template.commentInput.value = '';
                this.hide();
            }
        );
    }
}

export default CommentInput;
