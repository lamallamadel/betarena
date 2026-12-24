import type { Timestamp } from 'firebase/firestore';

export const NEWS_CATEGORIES = ['botola', 'europe', 'fantazia', 'guides'] as const;
export type NewsCategory = typeof NEWS_CATEGORIES[number];

/** Texte brut. Dans `body`, une ligne vide sépare les paragraphes et « ## » ouvre un intertitre. */
export interface NewsText {
    title: string;
    summary: string;
    body: string;
}

/** Ce que l'admin saisit. Le français est obligatoire ; l'arabe est complet ou vide. */
export interface NewsContent {
    category: NewsCategory;
    fr: NewsText;
    ar: NewsText;
    /** Adresse https, ou fichier du site (/images/…). Vide : photo par défaut. */
    image_url: string;
    image_credit: string;
    league_id: number | null;
    team_id: number | null;
}

/** Document `public/data/news/{slug}`, écrit seulement par les admins (firestore.rules). */
export interface Article extends NewsContent {
    /** Identique à l'identifiant du document : permet de chercher un article sans lecture directe. */
    slug: string;
    /** `test` : article d'exemple, demandé seulement en dev. */
    status: 'draft' | 'published' | 'test';
    published_at: Timestamp | null;
    updated_at: Timestamp | null;
}
