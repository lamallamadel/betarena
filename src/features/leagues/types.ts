export interface LeagueMember {
    pseudo: string;
    avatar: string | null;
    joinedAt: number;
    points: number;
    exact: number;
    winners: number;
}

/** Document `private_leagues/{id}`, écrit seulement par le serveur (functions/src/leagues.ts). */
export interface League {
    id: string;
    name: string;
    code: string;
    ownerId: string;
    memberIds: string[];
    members: Record<string, LeagueMember>;
}

export interface RankedMember extends LeagueMember {
    uid: string;
    rank: number;
}
