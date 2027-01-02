import React from 'react';
import { useTranslation } from 'react-i18next';

const SOURCE = 'https://commons.wikimedia.org/wiki/File:Wydad_Casablanca_vs_Raja_de_Casablanca,_November_16_2008-';
const LINK = 'underline underline-offset-2 hover:text-ink';

/** Crédit exigé par la licence des photos du derby. */
export const PhotoCredits: React.FC = () => {
    const { t } = useTranslation();
    return (
        <p className="text-sm text-muted">
            {t('footer.photos')} <a className={LINK} href={`${SOURCE}01.jpg`} target="_blank" rel="noreferrer">1</a>, <a className={LINK} href={`${SOURCE}10.jpg`} target="_blank" rel="noreferrer">2</a>{' '}
            <bdi>mustapha_ennaimi</bdi>, <a className={LINK} href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="license noreferrer"><bdi>CC BY 2.0</bdi></a> ({t('footer.cropped')})
        </p>
    );
};
