import standard from './locales/en';
import zhCn from './locales/zh-cn';
import zhTw from './locales/zh-tw';
import koKr from './locales/ko-kr';
import de from './locales/de';
import ja from './locales/ja';
import ru from './locales/ru';

export type { TranslationKey } from './locales/en';

type TranslationMap = Partial<Record<string, string>>;
const translations: Record<string, TranslationMap> = {
    en: standard,
    'zh-cn': zhCn,
    'zh-tw': zhTw,
    'ko-kr': koKr,
    de,
    ja,
    ru,
};

export class i18n {
    private lang: string;
    private fallbackLang: string;

    constructor(lang: string) {
        this.lang = lang;
        this.fallbackLang = lang.includes('-') ? lang.split('-')[0] : lang;
    }

    tran = (key: string): string => {
        const lower = key.toLowerCase();
        return translations[this.lang]?.[lower] ?? translations[this.fallbackLang]?.[lower] ?? translations.en[lower] ?? key;
    };
}
