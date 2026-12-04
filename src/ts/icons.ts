import play from '../assets/neobrutalist/play.svg?raw';
import pause from '../assets/neobrutalist/pause.svg?raw';
import volumeUp from '../assets/neobrutalist/volume-up.svg?raw';
import volumeDown from '../assets/neobrutalist/volume-down.svg?raw';
import volumeOff from '../assets/neobrutalist/volume-off.svg?raw';
import full from '../assets/neobrutalist/full.svg?raw';
import fullWeb from '../assets/neobrutalist/full-web.svg?raw';
import setting from '../assets/neobrutalist/setting.svg?raw';
import right from '../assets/neobrutalist/right.svg?raw';
import comment from '../assets/neobrutalist/comment.svg?raw';
import commentOff from '../assets/neobrutalist/comment-off.svg?raw';
import send from '../assets/neobrutalist/send.svg?raw';
import pallette from '../assets/neobrutalist/pallette.svg?raw';
import camera from '../assets/neobrutalist/camera.svg?raw';
import airplay from '../assets/neobrutalist/airplay.svg?raw';
import subtitle from '../assets/neobrutalist/subtitle.svg?raw';
import loading from '../assets/neobrutalist/loading.svg?raw';
import chromecast from '../assets/neobrutalist/chromecast.svg?raw';

export interface IconsMap {
    play: string;
    pause: string;
    volumeUp: string;
    volumeDown: string;
    volumeOff: string;
    full: string;
    fullWeb: string;
    setting: string;
    right: string;
    comment: string;
    commentOff: string;
    send: string;
    pallette: string;
    camera: string;
    subtitle: string;
    loading: string;
    airplay: string;
    chromecast: string;
}

const Icons: IconsMap = {
    play,
    pause,
    volumeUp,
    volumeDown,
    volumeOff,
    full,
    fullWeb,
    setting,
    right,
    comment,
    commentOff,
    send,
    pallette,
    camera,
    subtitle,
    loading,
    airplay,
    chromecast,
};

export default Icons;
