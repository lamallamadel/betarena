import { signOut } from 'firebase/auth';
import { useTranslation } from 'react-i18next';
import { auth } from '../config/firebase';
import { useAuth } from '../context/AuthContext';

/** Se déconnecter, après confirmation. Ancien compte anonyme : c'est l'abandonner (pas d'identifiant pour y revenir). */
export const useLogout = () => {
    const { t } = useTranslation();
    const { isAnonymous } = useAuth();
    return async () => {
        if (!window.confirm(t(isAnonymous ? 'settings.logoutConfirmAnonymous' : 'settings.logoutConfirm'))) return;
        try {
            await signOut(auth);
            window.location.reload();
        } catch (e) {
            console.error('Erreur lors de la déconnexion:', e);
            alert(t('settings.logoutFailed'));
        }
    };
};
