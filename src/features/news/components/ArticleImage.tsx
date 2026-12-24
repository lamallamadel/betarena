import React from 'react';
import { DEFAULT_IMAGE } from '../news';

/** Photo d'un article, décorative : le titre dit déjà le sujet. Lien cassé : photo par défaut. */
export const ArticleImage: React.FC<{ src: string; className: string; eager?: boolean }> = ({ src, className, eager = false }) => (
    <img
        key={src}
        src={src || DEFAULT_IMAGE}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        referrerPolicy="no-referrer"
        onError={(e) => { if (!e.currentTarget.src.endsWith(DEFAULT_IMAGE)) e.currentTarget.src = DEFAULT_IMAGE; }}
        className={`object-cover ${src ? '' : 'object-bottom'} ${className}`}
    />
);
