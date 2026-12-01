pages: integrate-payment
# Integrate Payment

**People ask this as:** payment gateway, accept credit cards, connect stripe, integrate payment, online payments

**Page location:** Configuration > Integrate Payment
**Page URL:** https://www.tds.ms/CentralizeAdmin/CompanyInfo

**How to get here:** Left menu: Configuration > Integrate Payment.

![How to get here: Configuration > Integrate Payment](/kb-media/NAV-12-integrate-payment.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Configuration > Integrate Payment (opens Company Info > INTEGRATE PAYMENT tab)
**URL pattern:** `/CentralizeAdmin/CompanyInfo?encID=...&tab=PP&sm=payment_processing`
**Page heading:** "Company Info", INTEGRATE PAYMENT tab
**Screenshots:** `12-integrate-payment.png`

> **Known gaps:** The tiles weren't clicked, so the verification and credential fields aren't documented. The log view wasn't captured. Why this page shows only 2 gateways when Account Settings > Payment Methods lists 19 isn't explained.

## 1. Purpose and when to use it in onboarding
This connects your payment gateway so you can take card payments for enrollment, the portal, and invoices *(general guidance)*. It's the same screen as Company Info > Integrate Payment (see **doc 01, section 4**). Account Settings > Payment Methods (see **doc 10**) shows a longer list of 19 gateway tiles.
**Order:** Before you turn on Allow Web Purchase or Portal Purchase on Components and Packages. The registered-phone holder must be there.

## 2. Step-by-step walkthrough
1. Go to Configuration > **Integrate Payment**.
2. Check the registered phone.
3. Click your gateway tile (Stripe or Authorize.net). If your gateway isn't here, look at Account Settings > Payment Methods.
4. Complete the steps the gateway asks for (not captured).
5. Use **VIEW LOGS** to check.

## 3. Element reference — Integrate Payment

### 3.1 Help banner
- **What it is:** Instructions.
- **Type and options:** Static yellow text.
- **Required?** No (no required markers on this page)
- **What to enter:** Read it.
- **How it's used in the system:** Says only the owner or authorized user whose phone is listed can enter gateway information. To change the number, email support@drivingschoolsoftware.com or your account manager.
- **Example:** —
- **Tips / common mistakes:** —

### 3.2 Registered Authentication Cell Phone
- **What it is:** The authorized phone (masked).
- **Type and options:** Read-only, e.g. (XXX) XXX-1234.
- **Required?** No (no required markers on this page)
- **What to enter:** Nothing.
- **How it's used in the system:** Only that person can integrate a gateway. It's probably used for phone verification *(general guidance)*.
- **Example:** (XXX) XXX-1234
- **Tips / common mistakes:** Change it through support.

### 3.3 VIEW LOGS
- **What it is:** Integration logs.
- **Type and options:** Button.
- **Required?** No (no required markers on this page)
- **What to enter:** —
- **How it's used in the system:** Shows gateway setup history *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.4 Stripe
- **What it is:** The Stripe tile.
- **Type and options:** Clickable tile (not clicked).
- **Required?** No (no required markers on this page)
- **What to enter:** Click it if Stripe is your gateway.
- **How it's used in the system:** Starts the integration. **The fields behind it weren't documented** (probably phone verification and credentials *(general guidance)*).
- **Example:** —
- **Tips / common mistakes:** —

### 3.5 Authorize.net
- **What it is:** The Authorize.net tile.
- **Type and options:** Clickable tile (not clicked).
- **Required?** No (no required markers on this page)
- **What to enter:** Click it if you use Authorize.net.
- **How it's used in the system:** As above.
- **Example:** —
- **Tips / common mistakes:** —

**List columns:** None.

## Related pages
- Doc 01 Company Info, section 4 (the same tab).
- Doc 10 Account Settings, Payment Methods (19 tiles; FluidPay shows ✓ in the captured account).

## Sample customer questions (spoken-style answers)
- **"How do I connect payments?"** — "Go to Configuration, then Integrate Payment, and click your gateway. The owner, or whoever has the registered phone, needs to do this."
- **"My processor isn't Stripe or Authorize.net."** — "Check Account Settings. Its Payment Methods section lists many more, like Square, PayPal, Clover, and Moneris."
- **"How do I change the authorized phone?"** — "Email support at drivingschoolsoftware.com, or contact your account manager."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** nothing page-specific. Page Settings opens the generic enrollment settings screen (S00-generic-page-settings).
- **User Rights:** User Rights controls which staff types can Edit on this page.

Full details, option by option: **S12-integrate-payment-settings**.

## Screenshots
- `12-integrate-payment.png`: Integrate Payment
