<template>
    <div class="dplayer-wrap">
        <div ref="playerRef" class="dplayer">
            <button v-if="!immediate" class="load" type="button" @click="load">Load demo</button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { withBase } from 'vitepress';
import { onBeforeUnmount, onMounted, ref } from 'vue';
import '../../../../dist/NeoPlayer.css';

const props = withDefaults(
    defineProps<{
        immediate?: boolean;
        options?: Record<string, unknown> | null;
    }>(),
    {
        immediate: false,
        options: null,
    }
);

const playerRef = ref<HTMLElement | null>(null);
let player: { destroy: () => void } | null = null;

async function load() {
    const container = playerRef.value;
    if (!container || player) return;

    const { default: NeoPlayer } = await import('../../../../dist/NeoPlayer.esm.js');
    const defaults = {
        lang: 'en',
        theme: '#dafa75',
        screenshot: true,
        hotkey: true,
        video: {
            url: withBase('/neoplayer-demo.mp4'),
            pic: withBase('/neoplayer-demo-poster.jpg'),
            type: 'normal',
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
