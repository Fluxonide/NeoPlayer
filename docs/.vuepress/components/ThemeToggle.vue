<template>
    <button class="theme-toggle" type="button" :aria-label="dark ? 'Switch to light mode' : 'Switch to dark mode'" :title="dark ? 'Light mode' : 'Dark mode'" @click="toggle">{{ dark ? '☀' : '☾' }}</button>
</template>

<script>
export default {
    data() { return { dark: false }; },
    mounted() {
        this.dark = localStorage.getItem('neoplayer-theme') === 'dark';
        document.documentElement.setAttribute('data-theme', this.dark ? 'dark' : 'light');
    },
    methods: {
        toggle() {
            this.dark = !this.dark;
            const theme = this.dark ? 'dark' : 'light';
            document.documentElement.setAttribute('data-theme', theme);
            localStorage.setItem('neoplayer-theme', theme);
        },
    },
};
</script>
