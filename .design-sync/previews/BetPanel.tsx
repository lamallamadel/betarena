import React, { useState } from 'react';
import { BetPanel } from 'funkora';
import { next } from './_data';
export const Vainqueur = () => <BetPanel match={next} coins={1240} predictions={[]} initialChoice="1" onPlaceBet={async () => {}} />;
