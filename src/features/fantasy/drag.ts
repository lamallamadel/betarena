import type React from 'react';

export interface SlotHandlers {
    selected: number | null;
    onSelect: (slot: number) => void;
    /** Carte en cours de glissement, et places où elle peut aller. */
    canDrop: (slot: number) => boolean;
    onDragStart: (cardId: string) => void;
    onDragEnd: () => void;
    onDrop: (slot: number) => void;
}

/** Attributs de glisser-déposer d'une place, sur le terrain comme sur le banc. */
export const dragProps = (slot: number, cardId: string | undefined, handlers: SlotHandlers) => ({
    draggable: cardId !== undefined,
    onDragStart: (e: React.DragEvent) => {
        if (!cardId) return;
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', cardId);
        handlers.onDragStart(cardId);
    },
    onDragEnd: handlers.onDragEnd,
    onDragOver: (e: React.DragEvent) => { if (handlers.canDrop(slot)) e.preventDefault(); },
    onDrop: (e: React.DragEvent) => { e.preventDefault(); handlers.onDrop(slot); },
});
