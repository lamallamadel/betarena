import React from 'react';
import { ShoppingBag } from 'lucide-react';

interface AvatarDisplayProps {
    size?: string;
    avatar: React.ReactNode;
    frame: string;
    level: number;
    showShop?: boolean;
    onShopClick?: () => void;
}

export const AvatarDisplay: React.FC<AvatarDisplayProps> = ({ size = "w-10 h-10", avatar, frame, level, showShop = false, onShopClick }) => (
    <div className="relative">
        <div className={`${size} flex items-center justify-center overflow-hidden rounded-full border-4 bg-surface-2 text-xl ${frame}`}>
            {avatar}
        </div>
        <div className="absolute -end-1 -bottom-1 rounded-xs bg-accent px-1 text-xs font-bold text-on-accent">{level}</div>
        {showShop && (
            <button type="button" onClick={onShopClick} aria-label="Boutique" className="absolute -end-2 top-0 rounded-full bg-gold p-1.5 text-app">
                <ShoppingBag size={12} />
            </button>
        )}
    </div>
);
