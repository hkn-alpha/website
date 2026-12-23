import { FirebaseError } from "firebase/app";
import {
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  verifyPasswordResetCode,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { writable } from "svelte/store";
import type { Readable } from "svelte/store";
import { auth, db } from "../firebase";
import { cleanEmail, isIllinoisEmail } from "./email";
import type { Initiate } from "./types";

export type Session =
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "unverified"; email: string }
  | { status: "notOnRoster"; email: string }
  | { status: "initiate"; email: string; initiate: Initiate }
  | { status: "admin"; email: string }
  | { status: "error" };

const store = writable<Session>({ status: "loading" });

/** Who is signed in, and what they have access to */
export const session: Readable<Session> = { subscribe: store.subscribe };

let latestCheck = 0;
let creatingAccount = false;

/** Looks up the signed-in person's access again, for example after a roster change */
export async function refreshSession(): Promise<void> {
  // Sign-up briefly signs the new account in; the page shouldn't react to that
  if (creatingAccount) return;

  const check = ++latestCheck;
  store.set({ status: "loading" });
  let result: Session;
  try {
    result = await findSession();
  } catch (e) {
    // Expected if they signed out while this was loading
    if (check === latestCheck) console.error("Couldn't look up access:", e);
    result = { status: "error" };
  }
  // Someone may have signed in or out while this was loading
  if (check === latestCheck) store.set(result);
}

async function findSession(): Promise<Session> {
  const user = auth.currentUser;
  if (!user?.email) return { status: "signedOut" };

  const { email } = user;
  if (!user.emailVerified) return { status: "unverified", email };

  const [admin, initiate] = await Promise.all([
    getDoc(doc(db, "admins", email)),
    getDoc(doc(db, "initiates", email)),
  ]);
  if (admin.exists()) return { status: "admin", email };
  if (initiate.exists()) {
    return { status: "initiate", email, initiate: initiate.data() as Initiate };
  }
  return { status: "notOnRoster", email };
}

onAuthStateChanged(auth, refreshSession);

export async function signIn(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(auth, cleanEmail(email), password);
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(auth);
}

/**
 * Emails a link for choosing a password, for both new accounts and forgotten
 * passwords. Nobody types a password when signing up, because then a stranger could
 * register someone else's email with a password of their own. Only a person who can
 * open the inbox gets to choose it, and following the link also verifies the email.
 */
export async function sendPasswordLink(address: string): Promise<void> {
  const email = cleanEmail(address);
  if (isIllinoisEmail(email)) await createAccountIfMissing(email);
  await sendPasswordResetEmail(auth, email, {
    url: `${window.location.origin}/initiates`,
  });
}

async function createAccountIfMissing(email: string): Promise<void> {
  creatingAccount = true;
  try {
    // Never shown or stored, and replaced through the emailed link
    const unusedPassword = `Aa1!${crypto.randomUUID()}`;
    await createUserWithEmailAndPassword(auth, email, unusedPassword);
    await firebaseSignOut(auth);
  } catch (e) {
    if (errorCode(e) !== "auth/email-already-in-use") throw e;
  } finally {
    creatingAccount = false;
  }
}

/** Returns the email that a password link belongs to. Throws if it has expired. */
export function checkPasswordLink(code: string): Promise<string> {
  return verifyPasswordResetCode(auth, code);
}

export async function choosePassword(
  code: string,
  email: string,
  password: string
): Promise<void> {
  await confirmPasswordReset(auth, code, password);
  await signIn(email, password);
}

const errorCode = (e: unknown) => (e instanceof FirebaseError ? e.code : "");

export function describeError(e: unknown): string {
  switch (errorCode(e)) {
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "That email and password don't match. If you haven't set an HKN password yet, create your account first.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/weak-password":
    case "auth/password-does-not-meet-requirements":
      return "Please choose a stronger password.";
    case "auth/expired-action-code":
    case "auth/invalid-action-code":
      return "This link has expired or was already used. Please request a new one.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a few minutes and try again.";
    case "auth/user-disabled":
      return "This account has been disabled. Please contact the HKN board.";
    case "auth/network-request-failed":
      return "We couldn't connect. Please check your internet connection and try again.";
    default:
      console.error(e);
      return "Something went wrong. Please try again.";
  }
}
