# Adding Nicky to the DSS staging app: developer guide

This guide is for the DSS developers. It covers everything needed to show Nicky
inside the staging Admin Portal. Nothing here changes the CRM database, and no
student data is sent to Nicky.

**Nicky's server (already running):** `https://157-245-34-64.sslip.io`
Below it is called `AGENT`. If Nicky later gets her own domain, only this address
changes.

**Time needed:** about 2 to 4 hours on the CRM side.

---

## What you will do (overview)

| # | Where | What |
|---|---|---|
| 1 | Your server (once) | Make a key pair. Keep the private key and send us the public key. |
| 2 | CRM backend | Add one endpoint that returns a short signed login token for the logged-in admin. |
| 3 | CRM admin layout | Add a small `<script>` block to every Admin Portal page. |
| 4 | CRM web server | Allow your own pages to load inside a frame on the same site (`SAMEORIGIN`). |
| 5 | Tell us | The staging address, the issuer name and the public key. We switch it on. |
| 6 | Together | Test with the checklist at the end. |

---

## Step 1: key pair (once)

Run this on any machine with OpenSSL:

```bash
openssl genrsa -out nicky-private.pem 2048
openssl rsa -in nicky-private.pem -pubout -out nicky-public.pem
```

- `nicky-private.pem` stays on your server. **Never send it to anyone**, and
  don't commit it to git.
- Send us `nicky-public.pem`. It's safe to share.

Also pick an **issuer name**, a short label for your app, for example
`dss-staging`. Use letters, numbers, `.`, `_` and `-` only.

## Step 2: token endpoint

Add an endpoint such as `GET /api/nicky-token`:

- It is only for logged-in admins. If the admin isn't logged in, return 401.
- It returns the token as **plain text**, not JSON.
- The token is valid for 5 minutes. Nicky asks for a new one by herself when she
  needs it.

The token is a standard JWT, signed with **RS256** using the private key.

| Claim | Required | Value |
|---|---|---|
| `iss` | yes | Your issuer name, e.g. `dss-staging` |
| `aud` | yes | Always `chat-agent` |
| `sub` | yes | The admin's user id. It must stay the same for this person forever, because their memory is stored under it. |
| `schoolId` | yes | The school / build id |
| `iat` | yes | Now, in Unix seconds |
| `exp` | yes | Now + 300 |
| `username` | no | Login name |
| `firstName` | no | So Nicky greets them by name |
| `schoolName` | no | So Nicky knows the school's name |
| `level` | no | `new` (not onboarded yet) or `experienced` (already onboarded) |
| `onboarding` | no | Free text, e.g. `"Training #2 in progress"` or `"Onboarding finished"` |

`level` and `onboarding` are what tell Nicky whether to start training or just
help. If you send them, she starts the right way without asking.

**Do not put** passwords, emails, phone numbers or any student data in the
token.

Example in Node.js (with the `jsonwebtoken` package):

```js
const jwt = require("jsonwebtoken");
const PRIVATE_KEY = fs.readFileSync("/secure/path/nicky-private.pem");

app.get("/api/nicky-token", requireAdminLogin, (req, res) => {
  const u = req.user;
  const token = jwt.sign({
    sub: String(u.id), schoolId: String(u.schoolId), username: u.login,
    firstName: u.firstName, schoolName: u.schoolName,
    level: u.onboardingDone ? "experienced" : "new",
    onboarding: u.onboardingStatus || "",
  }, PRIVATE_KEY, { algorithm: "RS256", issuer: "dss-staging", audience: "chat-agent", expiresIn: 300 });
  res.type("text/plain").set("Cache-Control", "no-store").send(token);
});
```

Example in PHP (with `firebase/php-jwt`):

```php
use Firebase\JWT\JWT;
$now = time();
$token = JWT::encode([
  'iss' => 'dss-staging', 'aud' => 'chat-agent',
  'sub' => (string)$user->id, 'schoolId' => (string)$user->school_id,
  'username' => $user->login, 'firstName' => $user->first_name, 'schoolName' => $user->school_name,
  'level' => $user->onboarding_done ? 'experienced' : 'new',
  'iat' => $now, 'exp' => $now + 300,
], file_get_contents('/secure/path/nicky-private.pem'), 'RS256');
header('Content-Type: text/plain'); header('Cache-Control: no-store');
echo $token;
```

For any other language, use a standard JWT library with RS256.

## Step 3: the script on every Admin Portal page

Put this at the end of the shared admin layout, just before `</body>`:

```html
<script>
  window.NickyConfig = {
    getToken: () => fetch("/api/nicky-token", { credentials: "same-origin" })
                      .then(r => { if (!r.ok) throw new Error("no token"); return r.text(); }),
    persistent: true,                       // Nicky stays open while pages change
    scanRoot: "#main-content",              // CSS selector of the main content area (not the menu)
    pages: [                                // admin pages Nicky can open; id = the help guide page id
      { id: "dashboard",    label: "Dashboard",    url: "/admin/dashboard" },
      { id: "company-info", label: "Company Info", url: "/admin/company-info" },
      { id: "staff",        label: "Staff",        url: "/admin/staff" },
      { id: "locations",    label: "Locations",    url: "/admin/locations" },
      { id: "vehicle-list", label: "Vehicle List", url: "/admin/vehicles" }
      // ...add the rest of the admin menu
    ]
  };
</script>
<script src="https://157-245-34-64.sslip.io/embed.js" async></script>
```

Notes:

- `url` is the real address of each page in your app. Nicky uses it to know
  which page the admin is on and to open pages for them.
- `id` should match the page ids in the help guides (we'll send you the full list
  of ids). If you can't match them all, start with the main menu pages.
- `scanRoot` lets Nicky read the fields on the current page, like a trainer
  looking at the screen. By default she **only sees field names and labels, not
  what is typed in them**, and **not table rows**. So she never sees student
  data.
- If the app is a single-page app (routing without full page loads), also add
  `navigate: (id) => yourRouter.go(...)` and `currentPageId: () => "..."`.

## Step 4: web server headers

Persistent mode loads your admin pages inside a full-screen frame on **your own
site**, so Nicky can stay open while pages change.

- Send `X-Frame-Options: SAMEORIGIN` (or CSP `frame-ancestors 'self'`).
  **Do not use `DENY`.**
- Remove any "frame-buster" script, like `if (top !== self) top.location = ...`.
- If you send a `Content-Security-Policy` header, add the agent address to
  `script-src`, `frame-src` and `connect-src`:
  `https://157-245-34-64.sslip.io`
- Nicky's window shows pictures and videos from her own server. Nothing extra
  is needed on your side.
- If you send a `Permissions-Policy` header, allow the microphone for the agent:
  `microphone=(self "https://157-245-34-64.sslip.io")`

If framing is blocked anyway, Nicky falls back to normal mode by herself. Nothing
breaks, but she'll reconnect on each page change.

## Step 5: tell us three things

1. The staging address, e.g. `https://staging.drivingschoolsoftware.com`
2. The issuer name you chose, e.g. `dss-staging`
3. The file `nicky-public.pem`

We then run one command on Nicky's server (`deploy/connect-crm.sh`). It trusts
your key **only** for your issuer and allows only your staging address to embed
Nicky. The test CRM keeps working too.

## Step 6: test checklist

- [ ] Open the staging Admin Portal as an admin. A round Nicky button appears in
      the bottom-right corner.
- [ ] Click it. Nicky greets the admin by their first name.
- [ ] Type "Where do I add a new location?" She answers with the menu path and
      shows a picture.
- [ ] Open Account Management, then Locations. Nicky stays open and the chat
      keeps going.
- [ ] Say "Explain the fields on this page." She names the fields that are
      actually on your screen.
- [ ] Press the mic and talk. The voice works (allow the microphone when the
      browser asks).
- [ ] Press F5. Only the CRM page reloads, and Nicky stays.
- [ ] Log in as a different admin. That admin has their own memory.
- [ ] Browser console: no red errors mentioning Nicky.

## Doing tasks in the CRM (optional, later)

Nicky can do tasks for the admin, like the "create a classroom class" demo. For
each task you add an entry to `NickyConfig.actions`, with a `run(details)`
function that calls **your own API**. Nicky only collects the details, reads them
back, waits for a clear "yes", and then calls `run`. She can only do what you list
here, and your API still checks the admin's permissions as usual.

```js
actions: [{
  name: "create_classroom",
  label: "Create a classroom class",
  description: "Adds a new class under Classroom > Class List.",
  fields: [
    { name: "class_name", label: "Class name", required: true },
    { name: "location", label: "Location", required: true, options: ["Main Office", "North Branch"] },
    { name: "start_date", label: "Start date (YYYY-MM-DD)", required: true },
    { name: "seats", label: "Number of seats", required: true }
  ],
  run: (d) => fetch("/api/classrooms", { method: "POST", credentials: "same-origin",
                headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) }).then(r => r.json())
}]
```

The admin can also attach an Excel or CSV file in the chat. Nicky then calls the
same action once per row, after one "yes" for the whole list. So each action you
add also works for bulk entry, with nothing extra to build.

`run` should return a small object such as `{ ok: true, message: "Class created" }`
or `{ ok: false, error: "Location is full" }`. Nicky reads it back to the admin.

## Who to contact

Joshua (Echospectra): send your questions on Upwork. Please send all three
items from step 5 together.
