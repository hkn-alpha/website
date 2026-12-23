import { readFileSync } from "node:fs";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import type { RulesTestEnvironment } from "@firebase/rules-unit-testing";

export const ADMIN = "admin@example.com";
export const AUTH_URL = "http://127.0.0.1:9099/emulator/v1/projects/demo-hkn";

/** Connects to the Firestore emulator with the real security rules */
export const startEnvironment = () =>
  initializeTestEnvironment({
    projectId: "demo-hkn",
    firestore: {
      host: "127.0.0.1",
      port: 8080,
      rules: readFileSync("firestore.rules", "utf8"),
    },
  });

/** Tries twice: the emulator can fail if a listener is disconnecting at that moment */
export const clearDatabase = (env: RulesTestEnvironment) =>
  env.clearFirestore().catch(() => env.clearFirestore());

/** Deletes every sign-in account in the emulator */
export const clearAccounts = () => fetch(`${AUTH_URL}/accounts`, { method: "DELETE" });

export async function createVerifiedAccount(email: string, password: string) {
  const response = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-hkn/accounts",
    {
      method: "POST",
      // The auth emulator accepts this fixed token in place of admin credentials
      headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, emailVerified: true }),
    }
  );
  if (!response.ok) throw new Error(await response.text());
}
