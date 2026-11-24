import { initReactI18next } from 'react-i18next';
import i18n from 'i18next';
import zh_cn from './locales/zh_cn.json';
import en from './locales/en.json';
import ja from './locales/ja.json';
import ko from './locales/ko.json';
import vi from './locales/vi.json';

i18n.use(initReactI18next).init({
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    resources: Object.fromEntries(
        Object.entries({ en, vi, ja, ko, zh_cn }).map(([language, translation]) => [language, { translation }])
    ),
});

export default i18n;
