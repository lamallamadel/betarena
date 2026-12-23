import React from 'react';
import { MatchTimeline } from 'funkora';

const EVENTS = [
  { id: 'e1', type: 'COUP D\'ENVOI', team: 'SYSTEM', minute: 0 },
  { id: 'e2', type: 'GOAL', team: 'HOME', playerName: 'Rahimi', minute: 14 },
  { id: 'e3', type: 'CARD_YELLOW', team: 'AWAY', playerName: 'El Karti', minute: 27 },
  { id: 'e4', type: 'VAR', team: 'SYSTEM', playerName: 'Penalty vérifié', minute: 39 },
  { id: 'e5', type: 'GOAL', team: 'AWAY', playerName: 'Aftati', minute: 40 },
  { id: 'e6', type: 'CARD_RED', team: 'HOME', playerName: 'Boulacsoute', minute: 66 },
];
const Frame = ({ children }: { children: React.ReactNode }) => (
  <div style={{ width: 400, height: 420, display: 'flex', flexDirection: 'column' }}>{children}</div>
);

export const AllEvents = () => <Frame><MatchTimeline events={EVENTS} filterHighlights={false} onToggleFilter={() => {}} /></Frame>;
export const Highlights = () => <Frame><MatchTimeline events={EVENTS} filterHighlights onToggleFilter={() => {}} /></Frame>;
