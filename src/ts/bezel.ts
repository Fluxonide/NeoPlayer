class Bezel {
    private container: HTMLElement;

    constructor(container: HTMLElement) {
        this.container = container;

        this.container.addEventListener('animationend', () => {
            this.container.classList.remove('neoplayer-bezel-transition');
        });
    }

    switch(icon: string): void {
        this.container.innerHTML = icon;
        this.container.classList.add('neoplayer-bezel-transition');
        for (const animation of this.container.getAnimations()) {
            animation.currentTime = 0;
        }
    }
}

export default Bezel;
