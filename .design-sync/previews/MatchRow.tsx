import React, { useState } from 'react';
import { MatchRow } from 'funkora';
import { live, next, done } from './_data';
export const Liste = () => <div className="divide-y divide-line">
  <MatchRow match={live} hideScore={false} />
  <MatchRow match={next} hideScore={false} predictions={[{ id: 'p', matchId: 'm2', type: '1N2', selection: '1', amount: 100, status: 'PENDING' }]} />
  <MatchRow match={done} hideScore={false} />
</div>;
