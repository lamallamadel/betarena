import React, { useState } from 'react';
import { TimelineEvent } from 'funkora';
export const Resume = () => <div className="divide-y divide-line">
  <TimelineEvent logo="⚫" score="2 - 1" event={{ id: 'a', type: 'GOAL', minute: 61, team: 'home', player_main: 'Haddad', player_assist: 'Naciri' }} />
  <TimelineEvent logo="🟠" event={{ id: 'b', type: 'CARD_YELLOW', minute: 26, team: 'away', player_main: 'Tazi' }} />
</div>;
