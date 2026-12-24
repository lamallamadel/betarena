import React, { useState } from 'react';
import { DEFAULT_PHOTOS } from '../news';
import type { NewsCategory } from '../types';

interface ArticleImageProps {
    src: string;
    category: NewsCategory;
    className: string;
    eager?: boolean;
}

/** Photo d'un article, décorative : le titre dit déjà le sujet. Absente ou cassée : photo de la rubrique. */
export const ArticleImage: React.FC<ArticleImageProps> = ({ src, category, className, eager = false }) => {
    const [brokenSrc, setBrokenSrc] = useState('');
    const fallback = DEFAULT_PHOTOS[category];
    const useFallback = !src || src === brokenSrc;
    return (
        <img
            src={useFallback ? fallback.src : src}
            alt=""
            loading={eager ? 'eager' : 'lazy'}
            referrerPolicy="no-referrer"
            onError={() => setBrokenSrc(src)}
            className={`object-cover ${useFallback ? fallback.position : ''} ${className}`}
        />
    );
};
