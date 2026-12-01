/* global NEOPLAYER_VERSION GIT_HASH */
import '../css/index.less';
import NeoPlayer from './player';

console.log(`${'\n'} %c NeoPlayer v${NEOPLAYER_VERSION} ${GIT_HASH} %c https://github.com/Fluxonide/dplayer-enhanced ${'\n'}${'\n'}`, 'color: #fadfa3; background: #030307; padding:5px 0;', 'background: #fadfa3; padding:5px 0;');

export default NeoPlayer;
