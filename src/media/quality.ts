import utils from '../core/utils';

type Choice = { name?: string; height?: number; bitrate?: number };
const key = 'neoplayer-quality';

function resolution(choice: Choice): number {
    if (choice.height) return choice.height;
    const label = choice.name ?? '';
    if (/\b4k\b/i.test(label)) return 2160;
    if (/\b8k\b/i.test(label)) return 4320;
    return Number(label.match(/\b(\d{3,4})(?:p|$)/i)?.[1] ?? 0);
}

function preference(choice: Choice): string {
    const height = resolution(choice);
    if (height) return String(height);
    if (choice.name) return 'name:' + choice.name;
    return choice.bitrate ? 'bitrate:' + choice.bitrate : '';
}

export function saveQuality(choice: Choice | null): void {
    utils.storage.set(key, choice ? preference(choice) : 'auto');
}

export function preferredQuality(choices: Choice[]): number {
    const saved = utils.storage.get(key);
    if (!saved) return -1;
    if (saved === 'auto') return choices.findIndex((choice) => choice.name?.toLowerCase() === 'auto');
    const exact = choices.findIndex((choice) => preference(choice) === saved);
    const target = Number(saved);
    if (exact >= 0 || !(target > 0)) return exact;

    // Prefer the closest lower resolution, or the lowest if all are higher.
    let lower = -1;
    let lowest = -1;
    choices.forEach((choice, index) => {
        const height = resolution(choice);
        if (!height) return;
        if (lowest < 0 || height < resolution(choices[lowest])) lowest = index;
        if (height < target && (lower < 0 || height > resolution(choices[lower]))) lower = index;
    });
    return lower >= 0 ? lower : lowest;
}
