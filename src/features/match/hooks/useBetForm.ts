import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { intlLocale } from '../../../i18n';
import type { Prediction } from '../../../types/types';
import { DEFAULT_STAKE, EXACT_SCORE_MULTIPLIER, isValidStake, MAX_STAKE, MIN_STAKE, possibleGain } from '../bet';
import { is1N2Open, isExactScoreOpen, multiplierOf, type Choice } from '../status';
import type { Match } from '../types';

export type BetType = '1N2' | 'EXACT_SCORE';

export interface BetFormInput {
    match: Match;
    coins: number;
    /** Pronostics du joueur sur ce match, résolus ou non. */
    predictions: Prediction[];
    /** Choix touché dans la liste des matchs (?choix=). */
    initialChoice?: Choice;
    onPlaceBet: (type: BetType, selection: string, amount: number) => Promise<void>;
}

/**
 * État du formulaire de pronostic, partagé par l'écran actuel et le nouvel écran du match :
 * type, choix, mise, gain possible et libellé du bouton. Les règles elles-mêmes sont dans ../bet et ../status.
 */
export const useBetForm = ({ match, coins, predictions, initialChoice, onPlaceBet }: BetFormInput) => {
    const { t, i18n } = useTranslation();
    const locale = intlLocale(i18n.language);
    const number = (value: number, digits = 0) => new Intl.NumberFormat(locale, { minimumFractionDigits: 0, maximumFractionDigits: digits }).format(value);

    const isOpen = { '1N2': is1N2Open(match), EXACT_SCORE: isExactScoreOpen(match) };
    const [type, setType] = useState<BetType>(isOpen['1N2'] ? '1N2' : 'EXACT_SCORE');
    // null = pas encore touché : on affiche le pronostic déjà enregistré, sinon la valeur par défaut
    const [choice, setChoice] = useState<Choice | null>(initialChoice ?? null);
    const [goals, setGoals] = useState<{ h: number; a: number } | null>(null);
    const [stakeInput, setStakeInput] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    const existing = predictions.find((p) => p.type === type);
    const [savedHome, savedAway] = type === 'EXACT_SCORE' && existing ? existing.selection.split('-').map(Number) : [0, 0];
    const score = goals ?? { h: savedHome, a: savedAway };
    const selection = type === '1N2' ? choice ?? existing?.selection ?? null : `${score.h}-${score.a}`;

    const stakeText = stakeInput ?? String(existing?.amount ?? DEFAULT_STAKE);
    const stake = Number(stakeText);
    const isStakeValid = isValidStake(stake);
    // Changer de pronostic rembourse l'ancienne mise (RG-A03)
    const available = coins + (existing?.status === 'PENDING' ? existing.amount : 0);

    const nameOf = (c: Choice) => (c === 'N' ? t('match.draw') : c === '1' ? match.home : match.away);
    const multiplier = type === 'EXACT_SCORE' ? EXACT_SCORE_MULTIPLIER : selection ? multiplierOf(match, selection as Choice) : null;
    const isUnchanged = !!existing && existing.selection === selection && existing.amount === stake;

    const submit = async () => {
        if (!selection) return;
        setSaving(true);
        try {
            await onPlaceBet(type, selection, stake);
        } finally {
            setSaving(false);
        }
    };

    const submitLabel = saving ? t('bet.saving')
        : !selection ? t('bet.pickFirst')
        : !isStakeValid ? t('bet.invalidStake', { min: number(MIN_STAKE), max: number(MAX_STAKE) })
        : stake > available ? t('bet.notEnough')
        : isUnchanged ? t('bet.saved')
        // Isolat Unicode : un nom latin reste lisible dans une phrase arabe
        : t(existing ? 'bet.update' : 'bet.submit', { choice: type === '1N2' ? `\u2068${nameOf(selection as Choice)}\u2069` : `${score.h} - ${score.a}` });

    return {
        number, isOpen, nameOf,
        type, selectType: (value: BetType) => { setType(value); setStakeInput(null); },
        selection, setChoice,
        score, setGoals,
        stakeText, stake, isStakeValid, setStake: setStakeInput,
        /** Pièces disponibles pour ce pronostic : le solde, plus la mise en cours qui serait rendue. */
        available,
        multiplier,
        /** Pièces versées si le pronostic est juste, ou null tant que la mise ou le choix manque. */
        gain: multiplier !== null && isStakeValid ? possibleGain(stake, multiplier) : null,
        submit, submitLabel,
        canSubmit: !saving && !!selection && isStakeValid && stake <= available && !isUnchanged,
    };
};
