"use strict";
// Creates the password hash for the settings page.
//   npm run admin-password
// Then put the two printed lines in .env and restart the service.
const readline = require("readline");
const { hashPassword } = require("../src/admin");

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
rl.question("Settings page user name: ", (u) => {
  rl.stdoutMuted = true;
  process.stdout.write("Password (at least 12 characters): ");
  rl._writeToOutput = (s) => { if (!rl.stdoutMuted) process.stdout.write(s); };
  rl.question("", (pw) => {
    rl.close();
    process.stdout.write("\n");
    if (!/^[A-Za-z0-9._@-]{3,60}$/.test(u.trim())) { console.error("User name: 3 to 60 letters, numbers, . _ @ -"); process.exit(1); }
    if (pw.length < 12) { console.error("The password must be at least 12 characters."); process.exit(1); }
    console.log("\nAdd these lines to .env:\n");
    console.log("ADMIN_USER=" + u.trim());
    console.log("ADMIN_PASSWORD_HASH=" + hashPassword(pw));
  });
});
