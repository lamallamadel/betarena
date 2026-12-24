import React from 'react';
import { ChoiceLinks } from 'funkora';
import { next } from './_data';
export const AvecVotes = () => <div style={{ padding: 16 }}><ChoiceLinks match={next} selected="1" showLogos /></div>;
export const SansVote = () => <div style={{ padding: 16 }}><ChoiceLinks match={{ ...next, votes: undefined }} /></div>;
