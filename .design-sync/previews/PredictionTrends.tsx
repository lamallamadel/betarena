import React from 'react';
import { PredictionTrends } from 'funkora';

const Frame = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-surface text-ink" style={{ width: 380 }}>{children}</div>
);

export const HomeFavourite = () => <Frame><PredictionTrends match={{ home: 'Raja CA', away: 'Wydad AC', votes: { h: 52, n: 21, a: 27 } }} /></Frame>;
export const Balanced = () => <Frame><PredictionTrends match={{ home: 'AS FAR', away: 'RS Berkane', votes: { h: 34, n: 32, a: 34 } }} /></Frame>;
export const NoVotesYet = () => <Frame><PredictionTrends match={{ home: 'MAS Fès', away: 'FUS Rabat' }} /></Frame>;
