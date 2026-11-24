import { invoke } from '@tauri-apps/api/core';

import { readImage } from './gemini';
import detect from './lang_detect';
import { osType } from './env';

export const ENGINE_GEMINI = 'gemini';
export const ENGINE_SYSTEM = 'system';

// Language names understood by the OCR of each operating system.
const LINUX = {
    zh_cn: 'chi_sim',
    zh_tw: 'chi_tra',
    en: 'eng',
    ja: 'jpn',
    ko: 'kor',
    fr: 'fra',
    es: 'spa',
    ru: 'rus',
    de: 'deu',
    it: 'ita',
    tr: 'tur',
    pt_pt: 'por',
    pt_br: 'por',
    vi: 'vie',
    id: 'ind',
    th: 'tha',
    ms: 'msa',
    ar: 'ara',
    hi: 'hin',
    uk: 'ukr',
    he: 'heb',
};
const WINDOWS = {
    zh_cn: 'zh-CN',
    zh_tw: 'zh-TW',
    en: 'en-US',
    ja: 'ja-JP',
    ko: 'ko-KR',
    fr: 'fr-FR',
    es: 'es-ES',
    ru: 'ru-RU',
    de: 'de-DE',
    it: 'it-IT',
    tr: 'tr-TR',
    pt_pt: 'pt-PT',
    pt_br: 'pt-BR',
    vi: 'vi-VN',
    id: 'id-ID',
    th: 'th-TH',
    ms: 'ms-MY',
    ar: 'ar-SA',
    hi: 'hi-IN',
    uk: 'uk-UA',
    he: 'he-IL',
};
const MACOS = { ...WINDOWS, zh_cn: 'zh-Hans', zh_tw: 'zh-Hant' };

// Recognizes the last captured area, which the Rust side keeps on disk.
async function readWithSystem(language) {
    const names = { Linux: LINUX, Darwin: MACOS, Windows_NT: WINDOWS }[osType];
    const lang = language === 'auto' ? 'auto' : names[language];
    if (!lang) throw new Error('Language not supported');
    const text = (await invoke('system_ocr', { lang })).trim();
    if (osType === 'Darwin') return text;
    // These engines put spaces between characters of languages that do not use them.
    const actual = language === 'auto' ? await detect(text) : language;
    const unspaced = osType === 'Linux' ? ['zh_cn', 'zh_tw'] : ['zh_cn', 'zh_tw', 'ja'];
    return unspaced.includes(actual) ? text.replaceAll(' ', '') : text;
}

/**
 * Read the text of the last captured area.
 * AI Studio comes first; when it fails, System OCR is used and `fallback` holds the error.
 */
export async function recognize(base64, language, engine) {
    if (engine === ENGINE_SYSTEM) {
        return { text: await readWithSystem(language), fallback: null };
    }
    try {
        return { text: await readImage(base64, language), fallback: null };
    } catch (error) {
        return { text: await readWithSystem(language), fallback: error };
    }
}

export const joinLines = (text) => text.replace(/-\s+/g, '').replace(/\s+/g, ' ');
