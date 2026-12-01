<template>
    <div class="dplayer-wrap">
        <div class="dplayer" ref="player">
            <button v-if="!immediate" class="load" @click="load">Load demo</button>
        </div>
    </div>
</template>

<script>
import '../../../dist/NeoPlayer.css';

export default {
    props: {
        immediate: { type: Boolean, default: false },
        options: { type: Object, default: null },
    },
    methods: {
        async load() {
            const container = this.$refs.player;
            if (!container || this.player) return;

            const { default: NeoPlayer } = await import('../../../dist/NeoPlayer.esm.js');
            const defaults = {
                lang: 'en',
                theme: '#dafa75',
                screenshot: true,
                hotkey: true,
                video: {
                    url: this.$withBase('/neoplayer-demo.mp4'),
                    pic: this.$withBase('/neoplayer-demo-poster.jpg'),
                    type: 'normal',
                },
            };
            this.player = new NeoPlayer({ ...defaults, ...this.options, container });
        },
    },
    mounted() {
        if (this.immediate) this.load();
    },
    beforeDestroy() {
        if (this.player) this.player.destroy();
    },
};
</script>
