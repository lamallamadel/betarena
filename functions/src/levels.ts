/** RG-E02 : passer du niveau n au suivant demande 100 × n^1,5 XP. Même calcul dans src/utils/levels.ts. */
export const levelFor = (xp: unknown): number => {
    let remaining = Number(xp) || 0;
    let level = 1;
    for (let needed = 100; remaining >= needed; needed = Math.floor(100 * Math.pow(level, 1.5))) {
        remaining -= needed;
        level++;
    }
    return level;
};
