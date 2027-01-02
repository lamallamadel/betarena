/** RG-E02 : passer du niveau n au suivant demande 100 × n^1,5 XP. Même calcul que functions/src/levels.ts. */
export const levelProgress = (xp: number) => {
    let current = Math.max(0, xp);
    let level = 1;
    let needed = 100;
    while (current >= needed) {
        current -= needed;
        level++;
        needed = Math.floor(100 * Math.pow(level, 1.5));
    }
    return { level, current, needed };
};
