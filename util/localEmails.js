// Prints the password links that the local site would have emailed.
// Only works with the local emulators (`npm run emulators`).

const url = "http://127.0.0.1:9099/emulator/v1/projects/demo-hkn/oobCodes";

let codes;
try {
  codes = (await (await fetch(url)).json()).oobCodes;
} catch {
  console.error("The emulators aren't running. Start them with: npm run emulators");
  process.exit(1);
}

const links = codes.filter((c) => c.requestType === "PASSWORD_RESET");
if (links.length === 0) console.log("No password links have been sent yet.");
for (const { email, oobCode } of links) {
  console.log(`${email}\n  http://localhost:5173/initiates?mode=resetPassword&oobCode=${oobCode}\n`);
}
