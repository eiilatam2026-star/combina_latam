import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json';

function readPrivateKey(): string | undefined {
  const base64Key = process.env.FIREBASE_PRIVATE_KEY_BASE64?.trim();
  if (base64Key) {
    return Buffer.from(base64Key, 'base64').toString('utf8');
  }

  return process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n').trim();
}

const projectId = process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
const privateKey = readPrivateKey();

const firebaseAdminApp = getApps()[0] ?? initializeApp(
  clientEmail && privateKey
    ? {
        credential: cert({ projectId, clientEmail, privateKey }),
        projectId,
      }
    : {
        credential: applicationDefault(),
        projectId,
      },
);

export const adminAuth = getAuth(firebaseAdminApp);
