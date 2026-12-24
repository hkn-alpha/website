import type { RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { deleteDoc, doc, setDoc } from "firebase/firestore";
import { get } from "svelte/store";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { auth } from "../../src/lib/firebase";
import {
  checkPasswordLink,
  choosePassword,
  describeError,
  refreshSession,
  sendPasswordLink,
  session,
  signIn,
  signOut,
} from "../../src/lib/initiation/session";
import { ADMIN, AUTH_URL, clearAccounts, clearDatabase, startEnvironment } from "./helpers";

const ADA = "ada@illinois.edu";

let env: RulesTestEnvironment;

beforeAll(async () => {
  vi.stubGlobal("window", { location: { origin: "http://localhost:5173" } });
  env = await startEnvironment();
});

afterAll(() => env.cleanup());

beforeEach(async () => {
  await signOut();
  await clearAccounts();
  await clearDatabase(env);
  await asServer(async (db) => {
    await setDoc(doc(db, `admins/${ADMIN}`), {});
    await setDoc(doc(db, `initiates/${ADA}`), {
      name: "Ada",
      level: "undergraduate",
      initiateId: "ada1",
    });
  });
});

const asServer = (run: (db: any) => Promise<void>) =>
  env.withSecurityRulesDisabled((context) => run(context.firestore()));

async function emailedCode(email: string): Promise<string> {
  const { oobCodes } = await (await fetch(`${AUTH_URL}/oobCodes`)).json();
  return oobCodes.filter((c: any) => c.email === email).pop().oobCode;
}

const expectStatus = (status: string) =>
  vi.waitFor(() => expect(get(session).status).toBe(status));

async function signUp(email: string, password: string) {
  await sendPasswordLink(email);
  await choosePassword(await emailedCode(email), email, password);
}

test("signing up through the emailed link gives an initiate access", async () => {
  await sendPasswordLink(" Ada@Illinois.edu ");
  expect(auth.currentUser).toBeNull();

  const code = await emailedCode(ADA);
  expect(await checkPasswordLink(code)).toBe(ADA);
  await choosePassword(code, ADA, "ada-password");
  await expectStatus("initiate");
  expect(get(session)).toMatchObject({ email: ADA, initiate: { name: "Ada" } });

  await signOut();
  await expectStatus("signedOut");
  await signIn("ADA@illinois.edu", "ada-password");
  await expectStatus("initiate");
});

test("a stranger who registered the email first loses access", async () => {
  await createUserWithEmailAndPassword(auth, ADA, "strangers-password");
  await expectStatus("unverified");
  await signOut();

  await signUp(ADA, "ada-password");
  await expectStatus("initiate");
  await signOut();
  await expect(signIn(ADA, "strangers-password")).rejects.toThrow();
});

test("signing up again doesn't change an existing password", async () => {
  await signUp(ADA, "ada-password");
  await signOut();
  await sendPasswordLink(ADA);
  await signIn(ADA, "ada-password");
  await expectStatus("initiate");
});

test("a link works only once", async () => {
  await sendPasswordLink(ADA);
  const code = await emailedCode(ADA);
  await choosePassword(code, ADA, "ada-password");
  const error = await checkPasswordLink(code).catch((e) => e);
  expect(describeError(error)).toContain("expired or was already used");
});

test("someone not on the roster is told so, and gets in once added", async () => {
  await signUp("eve@illinois.edu", "eve-password");
  await expectStatus("notOnRoster");

  await asServer((db) =>
    setDoc(doc(db, "initiates/eve@illinois.edu"), {
      name: "Eve",
      level: "graduate",
      initiateId: "eve1",
    })
  );
  await refreshSession();
  expect(get(session).status).toBe("initiate");
});

test("the admin is recognised, until removed from the admin list", async () => {
  // The admin account is made in the Firebase console, so only a reset is possible here
  await createUserWithEmailAndPassword(auth, ADMIN, "temporary");
  await signOut();
  await signUp(ADMIN, "admin-password");
  await expectStatus("admin");

  await asServer((db) => deleteDoc(doc(db, `admins/${ADMIN}`)));
  await refreshSession();
  expect(get(session).status).toBe("notOnRoster");
});

test("non-Illinois emails can't create an account here", async () => {
  await sendPasswordLink("someone@gmail.com").catch(() => {});
  await expect(signIn("someone@gmail.com", "anything")).rejects.toThrow();
  const { oobCodes } = await (await fetch(`${AUTH_URL}/oobCodes`)).json();
  expect(oobCodes.filter((c: any) => c.email === "someone@gmail.com")).toEqual([]);
});

test("a wrong password gives a helpful message", async () => {
  await signUp(ADA, "ada-password");
  await signOut();
  const error = await signIn(ADA, "wrong").catch((e) => e);
  expect(describeError(error)).toContain("don't match");
});
