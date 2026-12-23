import React, { createContext, useContext, useEffect, useState } from 'react';
import {
    type User, signInAnonymously, onAuthStateChanged, GoogleAuthProvider,
    linkWithPopup, signInWithCredential, signInWithPopup,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { auth, db, APP_ID, functions } from '../config/firebase';

import type { UserProfile } from '../types/types';

interface AuthContextType {
    user: User | null;
    profile: UserProfile | null;
    loading: boolean;
    isOnboarding: boolean; // <-- NOUVEAU : Dit si on doit afficher l'écran de bienvenue
    isAdmin: boolean; // <-- NOUVEAU : Dit si l'utilisateur est admin
    completeOnboarding: (pseudo: string, referralCode?: string) => Promise<void>; // <-- NOUVEAU : Action pour valider le pseudo
    isAnonymous: boolean; // Compte anonyme (non récupérable) ou lié à Google
    /**
     * Lie le compte courant à Google (garde l'uid, donc pièces et paris).
     * Si ce compte Google a déjà un profil BetArena, bascule dessus : le compte
     * anonyme courant est alors abandonné. Renvoie 'linked' ou 'switched'.
     */
    continueWithGoogle: () => Promise<'linked' | 'switched'>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [isOnboarding, setIsOnboarding] = useState(true);
    // État séparé : après linkWithPopup l'objet User est le même, React ne re-rendrait pas
    const [isAnonymous, setIsAnonymous] = useState(true);

    // 1. Connexion Firebase Anonyme
    useEffect(() => {
        // signInAnonymously seulement si personne n'est connecté : appelé avec un compte
        // Google en session, il créerait un nouveau compte anonyme à sa place.
        const unsubscribe = onAuthStateChanged(auth, (u) => {
            if (!u) {
                signInAnonymously(auth).catch((err) => {
                    console.error("Firebase Auth Error", err);
                    setLoading(false);
                });
                return;
            }
            setUser(u);
            setIsAnonymous(u?.isAnonymous ?? true);
            if (!u) setLoading(false);
        });
        return () => unsubscribe();
    }, []);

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
        if (!current) {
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

    // Compute isAdmin from profile
    const isAdmin = profile?.isAdmin === true;

    return (
        <AuthContext.Provider value={{
            user, profile, loading, isOnboarding, isAdmin, completeOnboarding,
            isAnonymous,
            continueWithGoogle,
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);