/** Tirage des joueurs d'un pack. Calcul pur, sans accès à la base. */

import { HttpsError } from "firebase-functions/https";

export interface PackItem {
    scarcity: string;
    count: number;
    /** Poste garanti ; absent : n'importe quel poste. */
    position?: string;
}

export interface PackPlayer {
    id: string;
    position: string;
    /** Retiré des packs par un admin ; ses cartes déjà distribuées restent valables. */
    retired?: boolean;
}

/** Un joueur différent par carte : une équipe ne peut pas aligner deux fois le même. */
export const drawPack = <P extends PackPlayer>(contents: PackItem[], players: P[], random = Math.random): { player: P; scarcity: string }[] => {
    const left = players.filter((p) => !p.retired);
    // Les postes garantis d'abord, pour que les cartes libres ne les épuisent pas
    const items = [...contents].sort((a, b) => Number(Boolean(b.position)) - Number(Boolean(a.position)));
    return items.flatMap(({ scarcity, count, position }) => Array.from({ length: count }, () => {
        const candidates = position ? left.filter((p) => p.position === position) : left;
        if (candidates.length === 0) throw new HttpsError("failed-precondition", "Not enough players to fill this selection.");
        const player = candidates[Math.floor(random() * candidates.length)];
        left.splice(left.indexOf(player), 1);
        return { player, scarcity };
    }));
};
