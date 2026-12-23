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
        type SessionRequest = object;
        type ApiConfig = object;
        interface Session {
            loadMedia(request: media.LoadRequest, success: (media: media.Media) => void, error: (err: Error) => void): void;
            stop(success: () => void, error: () => void): void;
        }
        interface Error {
            code?: string;
        }
        namespace media {
            type MediaInfo = object;
            type LoadRequest = object;
            interface Media {
                stop(success: () => void, error: () => void): void;
            }
        }
    }
}
