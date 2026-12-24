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
// It comes from the Firebase console, under Project settings. Analytics is left out on
// purpose, so that initiates aren't tracked.
const LIVE_CONFIG: FirebaseOptions = {
  projectId: "hkn-alpha-4b8ff",
  authDomain: "hkn-alpha-4b8ff.firebaseapp.com",
  apiKey: "AIzaSyDGxCiQFWBRqYLukVgudBje4SVgDqcseG0",
  appId: "1:299259523937:web:4ca9eadf8add688f384b20",
};

const useEmulators = import.meta.env.DEV;

const app = initializeApp(useEmulators ? LOCAL_CONFIG : LIVE_CONFIG);

export const auth = getAuth(app);
export const db = getFirestore(app);

if (useEmulators) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}
