// Globals injected by Vite define
declare const NEOPLAYER_VERSION: string;
declare const GIT_HASH: string;

// SVG files are imported as raw inline strings via Vite ?raw
declare module '*.svg?raw' {
    const content: string;
    export default content;
}

// CSS side-effect imports
declare module '*.css' {}

// Chrome Cast SDK (minimal – extend as needed)
declare namespace chrome {
    namespace cast {
        interface Cast {
            SessionRequest: new (appId: string) => SessionRequest;
            ApiConfig: new (request: SessionRequest, sessionListener: () => void, receiverListener: (status: string) => void) => ApiConfig;
            initialize(config: ApiConfig, onInit: () => void): void;
            requestSession(success: (session: Session) => void, error: (err: Error) => void): void;
            ReceiverAvailability: { AVAILABLE: string };
            media: {
                DEFAULT_MEDIA_RECEIVER_APP_ID: string;
                MediaInfo: new (contentId: string, contentType: string) => MediaInfo;
                LoadRequest: new (mediaInfo: MediaInfo) => LoadRequest;
            };
        }
        interface SessionRequest {}
        interface ApiConfig {}
        interface Session {
            loadMedia(request: media.LoadRequest, success: (media: media.Media) => void, error: (err: Error) => void): void;
            stop(success: () => void, error: () => void): void;
        }
        interface Error {
            code?: string;
        }
        namespace media {
            interface MediaInfo {}
            interface LoadRequest {}
            interface Media {
                stop(success: () => void, error: () => void): void;
            }
        }
    }
}
