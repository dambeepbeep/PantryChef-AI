import 'server-only';
import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import type { FirebaseProfile, SessionPort } from './session-service';
function firebaseCredential() {
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!serviceAccountJson) return applicationDefault();
  try { return cert(JSON.parse(serviceAccountJson)); }
  catch { throw new Error('Firebase server credentials are invalid.'); }
}
export function adminServices() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error('Firebase server configuration is missing.');
  const app = getApps().find(app => app.name === 'pantrychef') ?? initializeApp({ credential: firebaseCredential(), projectId }, 'pantrychef');
  return { auth: getAuth(app), db: getFirestore(app), projectId };
}
export function firebasePort(): SessionPort {
  const { auth, db, projectId } = adminServices();
  return {
    projectId, verifyIdToken: token => auth.verifyIdToken(token, true), getUser: uid => auth.getUser(uid),
    createSessionCookie: (token, expiresIn) => auth.createSessionCookie(token, { expiresIn }),
    verifySessionCookie: token => auth.verifySessionCookie(token, true),
    readProfile: async uid => { const snapshot = await db.doc(`users/${uid}`).get(); return snapshot.exists ? { ...snapshot.data(), id: uid } as FirebaseProfile : null; },
    ensureProfile: async (uid, profile) => { const ref = db.doc(`users/${uid}`); await db.runTransaction(async transaction => { if (!(await transaction.get(ref)).exists) transaction.create(ref, profile); }); }
  };
}
