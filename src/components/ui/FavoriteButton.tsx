import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useFavorites, type FavoriteEntityType } from '../../hooks/useFavorites';

interface FavoriteButtonProps {
    entityType: FavoriteEntityType;
    entityId: string;
    onGuestBlock?: () => void;
}

/**
 * Bouton étoile pour toggle favori
 * Affiche animation et gère le guest wall
 */
export const FavoriteButton: React.FC<FavoriteButtonProps> = ({
    entityType,
    entityId,
    onGuestBlock
}) => {
    const { t } = useTranslation();
    const { isFavorite, toggleFavorite } = useFavorites();
    const [isAnimating, setIsAnimating] = useState(false);

    const isFav = isFavorite(entityType, entityId);

    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();

        const allowed = toggleFavorite(entityType, entityId);

        if (!allowed) {
            // User is guest - show guest wall
            onGuestBlock?.();
            return;
        }

        // Trigger animation
        setIsAnimating(true);
        setTimeout(() => setIsAnimating(false), 300);
    };

    return (
        <button
            type="button"
            onClick={handleClick}
            aria-pressed={isFav}
            aria-label={t(isFav ? 'favorites.remove' : 'favorites.add')}
            className={`grid size-11 place-items-center transition-transform ${isFav ? 'text-gold' : 'text-muted hover:text-ink'} ${isAnimating ? 'scale-125' : ''}`}
        >
            <Star size={20} className={isFav ? 'fill-current' : ''} />
        </button>
    );
};
