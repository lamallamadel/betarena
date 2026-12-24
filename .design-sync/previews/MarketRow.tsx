import React from 'react';
import { MarketRow } from 'funkora';
// Noms et prix inventés
const none = () => {};
export const Etats = () => <ul>
    <MarketRow player={{ id: 'a', name: 'H. Bouzidi', club: 'Wydad AC', position: 'FWD', price: 10 }} inTeam={false} refusal={null} swaps={false} onToggle={none} />
    <MarketRow player={{ id: 'b', name: 'R. Senhaji', club: 'Wydad AC', position: 'MID', price: 8.5 }} inTeam refusal={null} swaps={false} onToggle={none} />
    <MarketRow player={{ id: 'c', name: 'D. Amrani', club: 'FUS Rabat', position: 'FWD', price: 6.5 }} inTeam={false} refusal="Il te manque 1,5" swaps={false} onToggle={none} />
</ul>;
