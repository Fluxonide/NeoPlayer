<template>
    <div class="dplayer-wrap">
        <div ref="playerRef" class="dplayer">
            <button v-if="!immediate" class="load" type="button" @click="load">Load demo</button>
        </div>
    </div>
    <div v-if="interactive" class="demo-tools">
        <span>Accent</span>
        <button v-for="(color, name) in colors" :key="name" type="button"
            :style="{ backgroundColor: color }" :aria-label="name + ' accent'"
            :aria-pressed="accent === color" @click="setAccent(color)">
            <svg v-if="accent === color" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <path d="M4 12l5 5L20 6" />
            </svg>
        </button>
        <a :href="withBase('/guide/#theming')">Theme guide <LinkArrow /></a>
    </div>
</template>

<script setup lang="ts">
import { withBase } from 'vitepress';
import { onBeforeUnmount, onMounted, ref } from 'vue';
import '../../../../dist/NeoPlayer.css';

const props = withDefaults(
    defineProps<{
        immediate?: boolean;
        interactive?: boolean;
        options?: Record<string, unknown> | null;
    }>(),
    {
        immediate: false,
        options: null,
    }
);

const playerRef = ref<HTMLElement | null>(null);
const colors = { Lime: '#dafa75', Gold: '#ffdb54', Rose: '#ff8dbc', Sky: '#91dfff' };
const accent = ref(colors.Lime);

function setAccent(color: string) {
    accent.value = color;
    playerRef.value?.style.setProperty('--neoplayer-theme', color);
}

let player: { destroy: () => void } | null = null;

async function load() {
    const container = playerRef.value;
    if (!container || player) return;

    const { default: NeoPlayer } = await import('../../../../dist/NeoPlayer.esm.js');
    if (container !== playerRef.value || player) return;
    const defaults = {
        lang: 'en',
        theme: accent.value,
        globalHotkey: false,
        autoThumbnails: true,
        screenshot: true,
        hotkey: true,
        subtitle: {
            url: withBase('/bocchi-en.vtt'),
            fontSize: 'clamp(13px, 2vw, 22px)',
            bottom: 'var(--demo-caption-bottom, 84px)',
        },
        video: {
            url: 'https://cdn.rapidfile.cc/sTb8s6SXKa/BocchiTheRock-OP1-NCBD1080.webm',
            pic: withBase('/neoplayer-demo-poster.jpg'),
            type: 'normal',
            resumeId: 'docs-bocchi-opening',
            chapters: [
                { time: 0, title: 'Opening' },
                { time: 10, title: 'Meet the band' },
                { time: 39, title: 'On stage' },
                { time: 78, title: 'Finale' },
            ],
        },
    };
    player = new NeoPlayer({ ...defaults, ...props.options, container });
}

onMounted(() => {
    if (props.immediate) {
        load();
    }
});

onBeforeUnmount(() => {
    player?.destroy();
    player = null;
});
</script>

<style scoped>
.dplayer :deep(.neoplayer-hide-controller), .dplayer.neoplayer-hide-controller {
    --demo-caption-bottom: 8%;
}
.dplayer :deep(.neoplayer-subtitle p) {
    margin: 0;
    line-height: 1.35;
    font-weight: 600;
    text-shadow: 0 1px 3px #000, 0 0 5px #000;
}
</style>
