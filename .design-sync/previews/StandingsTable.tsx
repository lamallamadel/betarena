import React, { useState } from 'react';
import { StandingsTable } from 'funkora';
import { standings } from './_data';
export const Complet = () => <StandingsTable standings={standings} highlightTeamId={3} />;
export const Compact = () => <div style={{ maxWidth: 340 }}><StandingsTable compact standings={standings} /></div>;
