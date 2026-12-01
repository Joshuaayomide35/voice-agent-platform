pages: security-policies, /Enrollment/ManagePasswordPolicies
# Security Policies

**People ask this as:** security policies, password policy, login security, password rules

**Page location:** Configuration > Security Policies
**Page URL:** https://www.tds.ms/CentralizeAdmin/Enrollment/ManagePasswordPolicies

**How to get here:** Left menu: Configuration > Security Policies.

![How to get here: Configuration > Security Policies](/kb-media/NAV-57-security-policies.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Configuration > Security Policies
**URL pattern:** `/Enrollment/ManagePasswordPolicies`
**Page heading:** STAFF PASSWORD POLICIES / STUDENT PASSWORD POLICIES
**Screenshots:** `131-security-policies-staff.png`, `134-security-policies-student.png`

> **Known gaps:** The 2FA revealed fields weren't expanded. Some toggle tooltips are paraphrased. Nothing was updated.

## 1. Purpose and when to use it in onboarding
Password rules and 2FA for staff, admins, and students.

**Onboarding order:** Do it before you give staff their logins (03) *(general guidance)*. 2FA needs an SMS number (doc 30) and staff cell numbers.

## 2. Step-by-step walkthrough
1. Open Security Policies.
2. Set the STAFF tab, then UPDATE.
3. Set the STUDENT tab, then UPDATE.

## 3. STAFF PASSWORD POLICIES

### 3.1 Password History Policy
- **What it is:** The **Password History Policy** setting on this page.
- **Type and options:** Number (1 seen).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "The Enforce Password History policy will set how often an old password can be reused…minimum of 10 previous passwords remembered…"
- **Example:** 10
- **Tips / common mistakes:** —

### 3.2 Max Password Age Policy
- **What it is:** The **Max Password Age Policy** setting on this page.
- **Type and options:** Select (1 Month…6 Month; 2 MONTH seen).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** The tooltip mentions 90 days.
- **Example:** 3 MONTH
- **Tips / common mistakes:** —

### 3.3 Min Password Length Policy
- **What it is:** The **Min Password Length Policy** setting on this page.
- **Type and options:** Number (7 staff / 8 student seen).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "…at least eight characters…"
- **Example:** 8
- **Tips / common mistakes:** —

### 3.4 Reset Password Link Age (Hours) Policy
- **What it is:** The **Reset Password Link Age (Hours) Policy** setting on this page.
- **Type and options:** Number (2).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** "Reset Password Link will get expired in specified number of hours"
- **Example:** —
- **Tips / common mistakes:** —

### 3.5 Lowercase Letters
- **What it is:** The **Lowercase Letters** setting on this page.
- **Type and options:** YES/NO toggle.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** "Password should have at least one lowercase letter"
- **Example:** —
- **Tips / common mistakes:** —

### 3.6 Uppercase Letters
- **What it is:** The **Uppercase Letters** setting on this page.
- **Type and options:** YES/NO toggle.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.7 Numbers
- **What it is:** The **Numbers** setting on this page.
- **Type and options:** YES/NO toggle.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** "…at least one number"
- **Example:** —
- **Tips / common mistakes:** —

### 3.8 Symbols
- **What it is:** The **Symbols** setting on this page.
- **Type and options:** YES/NO toggle.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** "…at least one symbole(For example: !, @, #, $, %, ^, &, *)"
- **Example:** —
- **Tips / common mistakes:** —

### 3.9 Enable reCaptcha
- **What it is:** The **Enable reCaptcha** setting on this page.
- **Type and options:** YES/NO toggle.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.10 Enable Two Factor Authentication (2FA) for Staff
- **What it is:** The **Enable Two Factor Authentication (2FA) for Staff** setting on this page.
- **Type and options:** YES/NO toggle.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: after the staff username and password, a one-time password (OTP) is sent to Staff Info > Cell Number. If that field is empty, the staff member can't log in. Requires an SMS Number in SMS General Settings (doc 30).
- **Example:** —
- **Tips / common mistakes:** —

### 3.11 Enable Two Factor Authentication (2FA) for Admin
- **What it is:** The **Enable Two Factor Authentication (2FA) for Admin** setting on this page.
- **Type and options:** YES/NO toggle.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** The same, for the admin portal.
- **Example:** —
- **Tips / common mistakes:** —

### 3.12 Revealed 2FA fields (not expanded)
- **What it is:** Appear when 2FA is on.
- **Type and options:** Send OTP via email too; SMS content ("Please DO NOT delete [OTP]"); trusted-login time limit; OTP validity limit.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

**Button:** UPDATE.

## 4. STUDENT PASSWORD POLICIES

### 4.1 Student Password History Policy
- **What it is:** The **Student Password History Policy** setting on this page.
- **Type and options:** Number (1 seen).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "The Enforce Password History policy will set how often an old password can be reused…minimum of 10 previous passwords remembered…"
- **Example:** 10
- **Tips / common mistakes:** —

### 4.2 Max Password Age Policy
- **What it is:** The **Max Password Age Policy** setting on this page.
- **Type and options:** Select (1 Month…6 Month; 2 MONTH seen).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** The tooltip mentions 90 days.
- **Example:** 3 MONTH
- **Tips / common mistakes:** —

### 4.3 Min Password Length Policy
- **What it is:** The **Min Password Length Policy** setting on this page.
- **Type and options:** Number (7 staff / 8 student seen).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "…at least eight characters…"
- **Example:** 8
- **Tips / common mistakes:** —

### 4.4 Reset Password Link Age (Hours) Policy
- **What it is:** The **Reset Password Link Age (Hours) Policy** setting on this page.
- **Type and options:** Number (2).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** "Reset Password Link will get expired in specified number of hours"
- **Example:** —
- **Tips / common mistakes:** —

### 4.5 Lowercase Letters
- **What it is:** The **Lowercase Letters** setting on this page.
- **Type and options:** YES/NO toggle.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** "Password should have at least one lowercase letter"
- **Example:** —
- **Tips / common mistakes:** —

### 4.6 Uppercase Letters
- **What it is:** The **Uppercase Letters** setting on this page.
- **Type and options:** YES/NO toggle.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.7 Numbers
- **What it is:** The **Numbers** setting on this page.
- **Type and options:** YES/NO toggle.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** "…at least one number"
- **Example:** —
- **Tips / common mistakes:** —

### 4.8 Symbols
- **What it is:** The **Symbols** setting on this page.
- **Type and options:** YES/NO toggle.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** "…at least one symbole(For example: !, @, #, $, %, ^, &, *)"
- **Example:** —
- **Tips / common mistakes:** —

### 4.9 Enable reCaptcha
- **What it is:** The **Enable reCaptcha** setting on this page.
- **Type and options:** YES/NO toggle.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.10 Enable Two Factor Authentication
- **What it is:** The **Enable Two Factor Authentication** setting on this page.
- **Type and options:** YES/NO toggle. (NO seen)
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

Seen: length 8, Lowercase and Uppercase YES, Numbers and Symbols NO, reCaptcha YES. **Button:** UPDATE.

## Dependencies and common mistakes
If staff 2FA is on and a staff member has no cell number, they can't log in.

## Sample customer questions (spoken-style answers)
- **"How do I turn on two-factor login for staff?"** — "In Security Policies, on the Staff tab, turn on 2FA for Staff and click Update. Make sure every staff member has a cell number and that your SMS number is set up."





## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** nothing page-specific. Page Settings opens the generic enrollment settings screen (S00-generic-page-settings).
- **User Rights:** User Rights controls which staff types can Edit/View on this page.

Full details, option by option: **S57-security-policies-settings**.

## Screenshots
- `131-security-policies-staff.png`: Staff policies
- `134-security-policies-student.png`: Student policies
