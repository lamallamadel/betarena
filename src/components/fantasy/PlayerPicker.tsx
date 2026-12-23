import React from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from '../ui/Dialog';
import type { Card, CardScarcity, PlayerPosition } from '../../types/types';

const SCARCITY_COLORS: Record<CardScarcity, string> = {
  COMMON: 'text-muted',
  RARE: 'text-blue-500',
  EPIC: 'text-purple-500',
  LEGENDARY: 'text-gold',
};

interface PlayerPickerProps {
  slot: number;
  position: PlayerPosition;
  availableCards: Card[];
  onSelect: (cardId: string) => void;
  onClose: () => void;
  alreadySelected: string[];
}

export const PlayerPicker: React.FC<PlayerPickerProps> = ({ position, availableCards, onSelect, onClose, alreadySelected }) => {
  const { t } = useTranslation();
  const filtered = availableCards.filter(
    (c) => c.player.position === position && !c.is_locked && !alreadySelected.includes(c.id)
  );

  return (
    <Dialog title={t(`picker.${position}`)} onClose={onClose}>
      {filtered.length === 0 ? (
        <p className="px-4 py-12 text-center text-muted">{t('picker.empty')}</p>
      ) : (
        <ul className="divide-y divide-line">
          {filtered.map((card) => (
            <li key={card.id}>
              <button
                type="button"
                onClick={() => { onSelect(card.id); onClose(); }}
                className="flex min-h-15 w-full items-center gap-4 px-4 py-2 text-start hover:bg-surface-2"
              >
                <span className="flex-1">
                  <span className="block font-semibold">{card.player.name}</span>
                  <span className="block text-sm text-muted">{card.player.club}</span>
                </span>
                <span className={`text-sm font-bold ${SCARCITY_COLORS[card.scarcity]}`}>{card.scarcity}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
};
