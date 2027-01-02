import { PHOTOS, type Photo } from '../../components/ui/photos';
import type { NewsCategory } from './types';

/** Photo d'un article qui n'en a pas, selon sa rubrique. */
const DEFAULT_PHOTOS: Record<NewsCategory, Photo> = {
    botola: PHOTOS.duel,
    europe: PHOTOS.night,
    fantazia: PHOTOS.ballLine,
    guides: PHOTOS.ballPitch,
};

/** Une rubrique inconnue (donnée ancienne ou écrite à la main) ne doit pas faire tomber la page. */
export const photoFor = (category: string): Photo => DEFAULT_PHOTOS[category as NewsCategory] ?? PHOTOS.duel;
