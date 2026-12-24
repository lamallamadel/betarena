/** Une journée se joue du jour limite aux jours suivants (du vendredi au lundi). */
const GAMEWEEK_DAYS = 4;

export const gameweekWindow = (deadline: number) => {
    const start = new Date(deadline);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + GAMEWEEK_DAYS);
    return { start, end };
};
