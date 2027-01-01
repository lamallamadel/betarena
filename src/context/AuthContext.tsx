import React, { createContext, useContext, useEffect, useState } from 'react';
import {
    type User, onAuthStateChanged, GoogleAuthProvider, EmailAuthProvider,
    linkWithCredential, linkWithPopup, signInWithCredential, signInWithPopup,
    createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { auth, db, APP_ID, functions } from '../config/firebase';
import i18n from '../i18n';

import type { UserProfile } from '../types/types';

interface AuthContextType {
    user: User | null;
    profile: UserProfile | null;
    loading: boolean;
    isOnboarding: boolean; // <-- NOUVEAU : Dit si on doit afficher l'écran de bienvenue
    isAdmin: boolean; // <-- NOUVEAU : Dit si l'utilisateur est admin
    completeOnboarding: (pseudo: string, referralCode?: string) => Promise<void>; // <-- NOUVEAU : Action pour valider le pseudo
    isAnonymous: boolean; // Ancien compte sans identifiant, non récupérable
    /**
     * Lie le compte courant à Google (garde l'uid, donc pièces et paris).
     * Si ce compte Google a déjà un profil BetArena, bascule dessus : le compte
     * anonyme courant est alors abandonné. Renvoie 'linked' ou 'switched'.
     */
    continueWithGoogle: () => Promise<'linked' | 'switched'>;
    signInWithEmail: (email: string, password: string) => Promise<void>;
    /** Crée le compte. Un compte anonyme ouvert reçoit cet identifiant et garde son uid. */
    signUpWithEmail: (email: string, password: string) => Promise<void>;
    resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [isOnboarding, setIsOnboarding] = useState(true);
    // État séparé : après linkWithPopup l'objet User est le même, React ne re-rendrait pas
    const [isAnonymous, setIsAnonymous] = useState(true);

    // 1. Session Firebase. Plus de compte anonyme créé d'office : sans session, l'app montre la
    // connexion. Les comptes anonymes d'avant restent ouverts et se rattachent à un identifiant.
    useEffect(() => onAuthStateChanged(auth, (u) => {
        setUser(u);
        setIsAnonymous(u?.isAnonymous ?? false);
        setProfile(null);
        setIsOnboarding(true);
        // Avec une session, l'écoute du profil ci-dessous termine le chargement
        setLoading(u !== null);
    }), []);

    // 2. Écoute du Profil Firestore
    useEffect(() => {
        if (!user) return;

        const userRef = doc(db, 'artifacts', APP_ID, 'users', user.uid, 'data', 'profile');

        const unsubscribe = onSnapshot(userRef, (docSnap) => {
            if (docSnap.exists()) {
                setProfile({ uid: user.uid, id: user.uid, ...docSnap.data() } as UserProfile);
                setIsOnboarding(false);
            } else {
                setProfile(null);
                setIsOnboarding(true);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    // 3. Création du profil : faite par le serveur (createProfile), qui fixe les pièces
    // de départ et vérifie le code de parrainage. Le client ne peut plus créer son profil.
    const completeOnboarding = async (pseudo: string, referralCodeInput?: string) => {
        if (!user) return;
        if (!pseudo.trim()) throw new Error("Pseudo requis");
        await httpsCallable(functions, 'createProfile')({
            pseudo: pseudo.trim(),
            referralCode: referralCodeInput?.trim() || undefined,
        });
    };

    // 4. Connexion Google
    const continueWithGoogle = async (): Promise<'linked' | 'switched'> => {
        const provider = new GoogleAuthProvider();
        const current = auth.currentUser;
        if (!current?.isAnonymous) {
            await signInWithPopup(auth, provider);
            return 'switched';
        }
        try {
            await linkWithPopup(current, provider);
            // Même uid : le profil Firestore ne bouge pas. Rafraîchir l'état "anonyme".
            setIsAnonymous(false);
            return 'linked';
        } catch (err) {
            const code = (err as { code?: string }).code;
            if (code === 'auth/credential-already-in-use' || code === 'auth/email-already-in-use') {
                // Ce compte Google existe déjà : on s'y connecte (le compte anonyme est abandonné)
                const credential = GoogleAuthProvider.credentialFromError(err as Parameters<typeof GoogleAuthProvider.credentialFromError>[0]);
                if (!credential) throw err;
                await signInWithCredential(auth, credential);
                return 'switched';
            }
            throw err;
        }
    };

    // 5. Connexion par e-mail
    const signInWithEmail = async (email: string, password: string) => {
        await signInWithEmailAndPassword(auth, email, password);
    };
    const signUpWithEmail = async (email: string, password: string) => {
        const current = auth.currentUser;
        const { user: created } = current?.isAnonymous
            ? await linkWithCredential(current, EmailAuthProvider.credential(email, password))
            : await createUserWithEmailAndPassword(auth, email, password);
        setIsAnonymous(false);
        auth.languageCode = i18n.language;
        // Le compte est déjà créé : un e-mail de vérification non parti ne doit pas le bloquer
        await sendEmailVerification(created).catch((err) => console.error('Verification email error:', err));
    };
    const resetPassword = async (email: string) => {
        auth.languageCode = i18n.language;
        await sendPasswordResetEmail(auth, email);
    };

    // Compute isAdmin from profile
    const isAdmin = profile?.isAdmin === true;

    return (
        <AuthContext.Provider value={{
            user, profile, loading, isOnboarding, isAdmin, completeOnboarding,
            isAnonymous,
            continueWithGoogle, signInWithEmail, signUpWithEmail, resetPassword,
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);