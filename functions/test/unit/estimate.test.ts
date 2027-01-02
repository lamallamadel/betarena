import assert from "node:assert/strict";
import { test } from "node:test";
import { estimate } from "../../../src/next/team/estimate";
import { pointsFor, sumPoints } from "../../src/fantasyScoring";

const match = { home: "A", away: "B" };
const event = { id: "1", team: "home", player_main: "Ali", type: "GOAL" };
for (const position of ["GK","DEF","MID","FWD"] as const) {
    const p = { slot: 1, player: { name: "Ali", club: "A", id: "a", position } };
    const team = { captain_id: "a", players: [p] };
    test("Estimation "+position+" : doublé du capitaine, cartons et corrections", () => {
        const points = pointsFor(position,{minutes:90, goals:1, yellow:1, red:1, assists:0, conceded:0});
        const events = [event,event,{...event,id:"2",type:"CARD_YELLOW"},{...event,id:"3",type:"CARD_RED"}];
        assert.equal(estimate(team,match,events).total,2*sumPoints({goals:points.goals,yellow:points.yellow,red:points.red}));
        for (const change of [{is_cancelled:true},{team:"away"},{detail:"Own Goal"},{detail:"Missed Penalty"}]) {
            assert.equal(estimate(team,match,[event,{...event,...change}]).scores.size,0);
        }
        for (const players of [[p,p],[{...p,slot:12}]]) assert.equal(estimate({...team,players},match,[event]).scores.size,0);
    });
}
