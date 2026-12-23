/* global NEOPLAYER_VERSION GIT_HASH */
import NeoPlayer from './core/player';

console.log(`${'\n'} %c NeoPlayer v${NEOPLAYER_VERSION} ${GIT_HASH} %c https://github.com/Fluxonide/NeoPlayer ${'\n'}${'\n'}`, 'color: #fadfa3; background: #030307; padding:5px 0;', 'background: #fadfa3; padding:5px 0;');

export default NeoPlayer;
