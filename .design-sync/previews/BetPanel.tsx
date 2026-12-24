import React, { useState } from 'react';
import { BetPanel } from 'funkora';
import { next } from './_data';
export const Vainqueur = () => <div style={{ ['--bar-bottom' as any]: '0px' }}><BetPanel match={next} coins={1240} predictions={[]} initialChoice="1" onPlaceBet={async () => {}} /></div>;
