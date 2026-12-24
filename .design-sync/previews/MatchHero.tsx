import React, { useState } from 'react';
import { MatchHero } from 'funkora';
import { live, next, events } from './_data';
export const EnDirect = () => <MatchHero match={{ ...live, league_id: 200 }} events={events}><a href="#" className="flex min-h-12 items-center rounded-xs bg-white px-5 font-display text-lg font-bold text-[#0a0f14]">Ouvrir le direct</a></MatchHero>;
export const AVenir = () => <MatchHero match={{ ...next, league_id: 39, competition: 'Premier League', home: 'Arsenal', away: 'Chelsea', homeLogo: '🔴', awayLogo: '🔵' }} events={[]} />;
