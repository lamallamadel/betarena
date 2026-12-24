import { collection, doc, serverTimestamp } from 'firebase/firestore';
import { db, APP_ID } from '../config/firebase';

export interface Admin {
    uid: string;
    name: string;
}

// RG-G01 : le journal est écrit dans la même opération que l'action
export const newLog = () => doc(collection(db, 'artifacts', APP_ID, 'public', 'data', 'admin_logs'));
export const logEntry = (admin: Admin, action: string, targetId: string, diff: Record<string, unknown>) => ({
    adminId: admin.uid, adminName: admin.name, action, targetId, diff, timestamp: serverTimestamp(),
});
