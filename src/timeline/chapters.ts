import utils from '../core/utils';
import type { NeoPlayerInstance } from '../types';
import { requiredElement } from '../ui/markup-helpers';

export default class Chapters {
    private currentChapter = -1;
    private chapters: { time: number; title: string }[] = [];

    constructor(private player: NeoPlayerInstance) {}

    at(time: number) {
        return this.chapters[this.chapterAt(time)];
    }

    render(): void {
        const { options, template, video } = this.player;
        const menu = requiredElement<HTMLDetailsElement>(template.settingBox, '.neoplayer-chapters');
        const list = requiredElement(menu, 'div');
        list.replaceChildren();
        template.playedBarWrap.querySelectorAll('.neoplayer-chapter-mark').forEach((mark) => {
            mark.remove();
        });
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
        this.update(video.currentTime);
    }

    update(time: number): void {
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

    jump(direction: number): boolean {
        if (!this.chapters.length) return false;
        const index = this.chapterAt(this.player.video.currentTime) + direction;
        if (index < this.chapters.length) this.player.seek(this.chapters[index]?.time ?? 0);
        return true;
    }
}
