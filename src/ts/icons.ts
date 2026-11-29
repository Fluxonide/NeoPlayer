import play from '../assets/neobrutalist/play.svg';
import pause from '../assets/neobrutalist/pause.svg';
import volumeUp from '../assets/neobrutalist/volume-up.svg';
import volumeDown from '../assets/neobrutalist/volume-down.svg';
import volumeOff from '../assets/neobrutalist/volume-off.svg';
import full from '../assets/neobrutalist/full.svg';
import fullWeb from '../assets/neobrutalist/full-web.svg';
import setting from '../assets/neobrutalist/setting.svg';
import right from '../assets/neobrutalist/right.svg';
import comment from '../assets/neobrutalist/comment.svg';
import commentOff from '../assets/neobrutalist/comment-off.svg';
import send from '../assets/neobrutalist/send.svg';
import pallette from '../assets/neobrutalist/pallette.svg';
import camera from '../assets/neobrutalist/camera.svg';
import airplay from '../assets/neobrutalist/airplay.svg';
import subtitle from '../assets/neobrutalist/subtitle.svg';
import loading from '../assets/neobrutalist/loading.svg';
import chromecast from '../assets/neobrutalist/chromecast.svg';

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
