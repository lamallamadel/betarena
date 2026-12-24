import React, { useState } from 'react';
import { LeagueTable } from 'funkora';
import { members } from './_data';
export const Ligue = () => <LeagueTable members={members} userId="u3" />;
