import admin from 'firebase-admin';

const firebaseConfigJson = process.env.FIREBASE_CONFIG;
if (!firebaseConfigJson) {
  throw new Error('FIREBASE_CONFIG env var required');
}

const serviceAccount = JSON.parse(firebaseConfigJson);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: process.env.FIREBASE_DATABASE_URL,
});

export const db = admin.database();
export const auth = admin.auth();

export default admin;
