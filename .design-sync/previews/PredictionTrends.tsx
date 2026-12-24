import React, { useState } from 'react';
import { PredictionTrends } from 'funkora';
import { next } from './_data';
export const Votes = () => <PredictionTrends match={next} />;
export const SansVote = () => <PredictionTrends match={{ home: 'Raja CA', away: 'Wydad AC' }} />;
