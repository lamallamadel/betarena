import React from 'react';
import { TimelineEvent } from 'funkora';

const Frame = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-slate-950" style={{ width: 380, padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>{children}</div>
);

export const Goal = () => <Frame><TimelineEvent event={{ id: '1', type: 'GOAL', text: 'But !', minute: 14, team: 'home', player_main: 'Rahimi', player_assist: 'Zrida' } as any} /></Frame>;
export const AwayCards = () => (
  <Frame>
    <TimelineEvent event={{ id: '2', type: 'CARD_YELLOW', text: 'Carton jaune', minute: 27, team: 'away', player_main: 'El Karti' } as any} />
    <TimelineEvent event={{ id: '3', type: 'CARD_RED', text: 'Carton rouge', minute: 66, team: 'away', player_main: 'Attiyat Allah' } as any} />
  </Frame>
);
export const VarCancelledGoal = () => <Frame><TimelineEvent event={{ id: '4', type: 'GOAL', text: 'But annulé', minute: 52, team: 'away', player_main: 'Aftati', is_cancelled: true } as any} /></Frame>;
export const Substitution = () => <Frame><TimelineEvent event={{ id: '5', type: 'SUBSTITUTION', text: 'Remplacement', minute: 70, team: 'home', player_main: 'Moufid', player_assist: 'Benhalib' } as any} /></Frame>;
export const SystemEvents = () => (
  <Frame>
    <TimelineEvent event={{ id: '6', type: 'WHISTLE', minute: 45, team: 'system', text: 'Mi-temps' } as any} />
    <TimelineEvent event={{ id: '7', type: 'VAR', minute: 39, team: 'system', text: 'Penalty vérifié' } as any} />
  </Frame>
);
