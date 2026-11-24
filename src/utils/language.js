// App language codes and the BCP 47 tags used to look up their names.
const TAGS = {
    vi: 'vi',
    en: 'en',
    ja: 'ja',
    ko: 'ko',
    zh_cn: 'zh-Hans',
    zh_tw: 'zh-Hant',
    fr: 'fr',
    es: 'es',
    ru: 'ru',
    de: 'de',
    it: 'it',
    tr: 'tr',
    pt_pt: 'pt-PT',
    pt_br: 'pt-BR',
    id: 'id',
    th: 'th',
    ms: 'ms',
    ar: 'ar',
    hi: 'hi',
    km: 'km',
    mn_cy: 'mn-Cyrl',
    mn_mo: 'mn-Mong',
    nb_no: 'nb',
    nn_no: 'nn',
    fa: 'fa',
    sv: 'sv',
    pl: 'pl',
    nl: 'nl',
    uk: 'uk',
    he: 'he',
};

export const languageList = Object.keys(TAGS);

export const UI_LANGUAGES = [
    { value: 'en', label: 'English' },
    { value: 'vi', label: 'Tiếng Việt' },
    { value: 'ja', label: '日本語' },
    { value: 'ko', label: '한국어' },
    { value: 'zh_cn', label: '简体中文' },
];

// Name of a language written in the UI language; also used (in English) in prompts.
export function languageName(code, uiLanguage = 'en') {
    const tag = TAGS[code];
    if (!tag) return code;
    const name = new Intl.DisplayNames([TAGS[uiLanguage] ?? 'en'], { type: 'language' }).of(tag);
    return name.charAt(0).toLocaleUpperCase() + name.slice(1);
}
