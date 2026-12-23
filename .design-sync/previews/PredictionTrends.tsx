import React from 'react';
import { PredictionTrends } from 'funkora';

// Reads public vote % from MOCK_PREDICTION_STATS by matchId (ids 1-3); unknown ids show an even split.
const Frame = ({ children }: { children: React.ReactNode }) => (
  <div className="bg-slate-950" style={{ width: 380, padding: 12 }}>{children}</div>
);

export const HomeFavourite = () => <Frame><PredictionTrends matchId={1} /></Frame>;
export const Balanced = () => <Frame><PredictionTrends matchId={3} /></Frame>;
export const NoVotesYet = () => <Frame><PredictionTrends matchId="new-match" /></Frame>;
