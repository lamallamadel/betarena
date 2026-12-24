import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import fr from '../locales/fr.json';
import ar from '../locales/ar.json';

const STORAGE_KEY = 'betarena_lang';

export const LANGUAGES = [
    { code: 'fr', label: 'Français' },
    { code: 'ar', label: 'العربية' },
] as const;

export type Language = (typeof LANGUAGES)[number]['code'];

// Une clé absente du fichier arabe casse la compilation ici.
const arabic: typeof fr = ar;

const applyToDocument = (lang: string) => {
    document.documentElement.lang = lang;
    document.documentElement.dir = i18n.dir(lang);
};

i18n.on('languageChanged', applyToDocument);

i18n.use(initReactI18next).init({
    resources: { fr: { translation: fr }, ar: { translation: arabic } },
    // Français par défaut : l'arabe est un choix explicite du joueur.
    lng: localStorage.getItem(STORAGE_KEY) === 'ar' ? 'ar' : 'fr',
    fallbackLng: 'fr',
    supportedLngs: LANGUAGES.map((l) => l.code),
    interpolation: { escapeValue: false }, // React échappe déjà
});

export const setLanguage = (lang: Language) => {
    localStorage.setItem(STORAGE_KEY, lang);
    void i18n.changeLanguage(lang);
};

/** Locale pour Intl : chiffres latins en arabe, comme c'est l'usage au Maroc. */
export const intlLocale = (lang: string) => (lang === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-FR');

export default i18n;
