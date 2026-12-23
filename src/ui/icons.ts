import play from '../assets/icons/play.svg?raw';
import pause from '../assets/icons/pause.svg?raw';
import volumeUp from '../assets/icons/volume-up.svg?raw';
import volumeDown from '../assets/icons/volume-down.svg?raw';
import volumeOff from '../assets/icons/volume-off.svg?raw';
import full from '../assets/icons/full.svg?raw';
import fullWeb from '../assets/icons/full-web.svg?raw';
import setting from '../assets/icons/setting.svg?raw';
import right from '../assets/icons/right.svg?raw';
import comment from '../assets/icons/comment.svg?raw';
import commentOff from '../assets/icons/comment-off.svg?raw';
import send from '../assets/icons/send.svg?raw';
import palette from '../assets/icons/palette.svg?raw';
import camera from '../assets/icons/camera.svg?raw';
import airplay from '../assets/icons/airplay.svg?raw';
import subtitle from '../assets/icons/subtitle.svg?raw';
import loading from '../assets/icons/loading.svg?raw';
import chromecast from '../assets/icons/chromecast.svg?raw';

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
    palette: string;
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
    palette,
    camera,
    subtitle,
    loading,
    airplay,
    chromecast,
};

export default Icons;
