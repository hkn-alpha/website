import { initializeApp } from "firebase/app";
import type { FirebaseOptions } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

// Firebase treats any project ID starting with "demo-" as fake and never contacts
// a real project for it, so local development cannot touch initiates' data.
const LOCAL_CONFIG: FirebaseOptions = {
  projectId: "demo-hkn",
  apiKey: "demo-key",
};

// Public by design: firestore.rules is what protects the data, not this config.
// apiKey and appId come from the Firebase console, under Project settings.
const LIVE_CONFIG: FirebaseOptions = {
  projectId: "hkn-alpha",
  authDomain: "hkn-alpha.firebaseapp.com",
  apiKey: "",
  appId: "",
};

const useEmulators = import.meta.env.DEV;

if (!useEmulators && !LIVE_CONFIG.apiKey) {
  throw new Error("The live Firebase config is missing from src/lib/firebase.ts");
}

const app = initializeApp(useEmulators ? LOCAL_CONFIG : LIVE_CONFIG);

export const auth = getAuth(app);
export const db = getFirestore(app);

if (useEmulators) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}
