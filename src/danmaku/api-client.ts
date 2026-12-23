import type { ApiBackend, ApiReadOptions, ApiSendOptions, DanmakuItem } from '../types';

interface DanmakuApiResponse {
    code: number;
    msg?: string;
    data?: Array<[number, number, number, string, string]>;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
    const response = await fetch(url, init);
    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
    }
    return response.json() as Promise<T>;
}

const defaultApiBackend: ApiBackend = {
    send(options: ApiSendOptions): void {
        requestJson<DanmakuApiResponse>(options.url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(options.data),
        })
            .then((data) => {
                if (!data || data.code !== 0) {
                    options.error?.(data?.msg);
                    return;
                }
                options.success?.(data);
            })
            .catch((e: Error) => {
                console.error(e);
                options.error?.();
            });
    },

    read(options: ApiReadOptions): void {
        requestJson<DanmakuApiResponse>(options.url)
            .then((data) => {
                if (!data || data.code !== 0) {
                    options.error?.(data?.msg);
                    return;
                }
                options.success?.(
                    (data.data ?? []).map<DanmakuItem>((item) => ({
                        time: item[0],
                        type: item[1] as 0 | 1 | 2,
                        color: item[2],
                        author: item[3],
                        text: item[4],
                    }))
                );
            })
            .catch((e: Error) => {
                console.error(e);
                options.error?.();
            });
    },
};

export default defaultApiBackend;
