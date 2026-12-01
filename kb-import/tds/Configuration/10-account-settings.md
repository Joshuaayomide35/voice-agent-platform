pages: account
# Account Settings

**People ask this as:** account settings, general settings, school preferences, default settings

**Page location:** Configuration > Account Settings
**Page URL:** https://www.tds.ms/CentralizeAdmin/GraphicalSchedulerSettings/LoadDefaultSettingsView

**How to get here:** Left menu: Configuration > Account Settings.

![How to get here: Configuration > Account Settings](/kb-media/NAV-10-account-settings.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Configuration > Account Settings
**URL pattern:** `/CentralizeAdmin/GraphicalSchedulerSettings/LoadDefaultSettingsView?encID=...&tab=AccountSettings`
**Page heading:** "Settings" > section "ACCOUNT SETTINGS"
**Screenshots:** `10-account-settings.png`

> **Known gaps:** Phone Default Area Code and User Session Time Out are in the page code but not visible. Where State Tax rates are edited isn't documented. The Payment Methods tiles weren't clicked. The tooltips just repeat the labels. Not saved. The User Rights and Zip Codes views in the dropdown weren't captured.

**Settings-page dropdown (top): Please Select Settings, Account Settings, Scheduler Settings, User Rights, Zip Codes.**

## 1. Purpose and when to use it in onboarding
These are school-wide settings: time zone, hours, time increments, accepted cards, languages, state coverage, taxes, refunds, email, and the payment gateway.
**Order:** Do this early, right after Company Info and before Services and Scheduler Settings, because the tax rates and time settings feed those pages.

## 2. Step-by-step walkthrough
1. Go to Configuration > **Account Settings**, or pick it from the Settings dropdown.
2. Set the Time Zone, Working Hours, and Time Increments.
3. Choose the accepted cards, languages, and state coverage.
4. Check the State Tax list and set Additional Tax and Partial Refund.
5. Enter the Office Email.
6. Choose your payment gateway tile.
7. Click **SAVE**.

## 3. Field-by-field reference — Account Settings (left column, then right column, then the bottom)

### 3.1 School Time Zone
- **What it is:** The school's time zone.
- **Type and options:** Dropdown: Select, Alaska - AST, Alberta - ABT, Atlantic - AST, Central - CST, Central Africa Time - CAT, Eastern - EST, Hawaii - HST, Mountain - MST, Pacific - PCT, Pacific - PST. Each option shows the current time there. (i) tooltip repeats the label.
- **Required?** No (no required markers on this page)
- **What to enter:** Your local zone.
- **How it's used in the system:** Probably the basis for all appointment times, emails, and reminders *(general guidance)*.
- **Example:** Eastern - EST
- **Tips / common mistakes:** Getting this wrong shifts every appointment time *(general guidance)*.

### 3.2 Adjust Daylight Saving Time Manually
- **What it is:** Lets you override daylight-saving time by hand.
- **Type and options:** YES/NO toggle (default NO). When YES, a dropdown appears: -5 hours backward … No Adjustments … 5 hours forward.
- **Required?** No (no required markers on this page)
- **What to enter:** Normally NO.
- **How it's used in the system:** Shifts the displayed time *(general guidance)*.
- **Example:** NO
- **Tips / common mistakes:** Only use it if the times look off by an hour.

### 3.3 School Working Hours
- **What it is:** The school's opening hours (start and end).
- **Type and options:** Two dropdowns (start / end): Select, then every 5 minutes from 12:00 AM to 11:55 PM.
- **Required?** No (no required markers on this page)
- **What to enter:** Your opening and closing times.
- **How it's used in the system:** Probably limits the time range shown in the scheduler *(general guidance)*.
- **Example:** 8:00 AM – 8:00 PM
- **Tips / common mistakes:** —

### 3.4 Time Increments
- **What it is:** The scheduler's time-slot step.
- **Type and options:** Dropdown: Select, 5, 10, 15, 30, 60 Minutes.
- **Required?** No (no required markers on this page)
- **What to enter:** The slot size you want.
- **How it's used in the system:** The grid step for booking appointments *(general guidance)*.
- **Example:** 15 Minutes
- **Tips / common mistakes:** —

### 3.5 Credit Card Acceptance
- **What it is:** The card brands you accept.
- **Type and options:** Dual listbox: American Express, Discover, Master Card, Other, Sears Card, Visa.
- **Required?** No (no required markers on this page)
- **What to enter:** Move the accepted cards to the right.
- **How it's used in the system:** Probably the card types offered at payment *(general guidance)*.
- **Example:** Visa, Master Card, Discover, American Express
- **Tips / common mistakes:** —

### 3.6 Email Properties — Office Email
- **What it is:** The school's office email for system mail.
- **Type and options:** Text box.
- **Required?** No (no required markers on this page)
- **What to enter:** Your office email.
- **How it's used in the system:** Probably the reply-to or recipient for school notifications *(general guidance)*.
- **Example:** office@example.com
- **Tips / common mistakes:** —

### 3.7 Email Properties — Email From
- **What it is:** The sender address for system emails.
- **Type and options:** Read-only text (a system domain address).
- **Required?** No (no required markers on this page)
- **What to enter:** Nothing. You can't edit it.
- **How it's used in the system:** The From address of emails the system sends.
- **Example:** (system address)
- **Tips / common mistakes:** To change it, contact support *(general guidance)*.

### 3.8 Manage Language
- **What it is:** The languages enabled.
- **Type and options:** Dual listbox: English, French, Spanish.
- **Required?** No (no required markers on this page)
- **What to enter:** Move the languages you offer to the right.
- **How it's used in the system:** Portal or communication languages *(general guidance)*.
- **Example:** English, Spanish
- **Tips / common mistakes:** —

### 3.9 State Coverage
- **What it is:** The states and provinces you operate in.
- **Type and options:** Dual listbox: US states and territories plus Canadian provinces AB, BC, MB, NB, NL, NS, NT, NU, ON, PE, QC, SK, YT.
- **Required?** No (no required markers on this page)
- **What to enter:** Move your states to the right.
- **How it's used in the system:** Probably controls which states appear in address and tax pickers *(general guidance)*.
- **Example:** IL
- **Tips / common mistakes:** —

### 3.10 State Tax
- **What it is:** The tax rates configured per state.
- **Type and options:** Read-only list (this account: AK 0.00%, AL 0.00%, AR 5.00%, CA 0.00%, CO 55.00%, DC 1.00%, HI 0.00%, IL 0.00%, MA 0.00%, MD 0.00%, NY 10.00%, OH 0.00%, ON 0.00%, WA 6.50%).
- **Required?** No (no required markers on this page)
- **What to enter:** Nothing here. **Where the rates are edited isn't documented.**
- **How it's used in the system:** The source of the state tax dropdowns on Components, Fees, Discounts, and Miscellaneous.
- **Example:** IL, 0.00%
- **Tips / common mistakes:** Ask support to correct a wrong rate.

### 3.11 Additional Tax
- **What it is:** An extra tax percentage.
- **Type and options:** Text box (%). Tooltip repeats the label.
- **Required?** No (no required markers on this page)
- **What to enter:** A percentage, or 0.
- **How it's used in the system:** Probably added on top of the state tax *(general guidance)*.
- **Example:** 0.00
- **Tips / common mistakes:** —

### 3.12 Partial Refund
- **What it is:** Allows partial refunds.
- **Type and options:** YES/NO toggle (default NO).
- **Required?** No (no required markers on this page)
- **What to enter:** YES if you give partial refunds.
- **How it's used in the system:** Turns on partial-refund options in payments *(general guidance)*.
- **Example:** YES
- **Tips / common mistakes:** —

### 3.13 Phone Default Area Code
- **What it is:** The default area code for phone fields.
- **Type and options:** Hidden on the page (exists in the page code, not visible).
- **Required?** No (no required markers on this page)
- **What to enter:** —
- **How it's used in the system:** **Not visible, so not documented.** Probably pre-fills phone area codes *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** Gap.

### 3.14 User Session Time Out
- **What it is:** How long before an idle user is signed out.
- **Type and options:** Dropdown (in the page code, not visible on the screenshot): Select, 15 Minutes, 30 Minutes, 1 Hour, 2 Hours, 4 Hours.
- **Required?** No (no required markers on this page)
- **What to enter:** Your timeout.
- **How it's used in the system:** Auto sign-out after inactivity *(general guidance)*.
- **Example:** 30 Minutes
- **Tips / common mistakes:** Gap: not visible on screen.

### 3.15 Payment Methods
- **What it is:** The payment gateway tiles. A ✓ marks the connected one.
- **Type and options:** Logo tiles: Authorize 2.0, Authorize.net, CeleroNMI, Clover 2.0, CloverApi, eazyPay, FluidPay (✓ in the captured account), HeartLand, Moneris, Moneris 2.0, PayPal, PayPal 2.0, Payscape, SquareAPI, Stripe, Transnational, USAePay 2.0, USePay, VirtualMerchant.
- **Required?** No (no required markers on this page)
- **What to enter:** Click your gateway (the flow wasn't captured).
- **How it's used in the system:** Connects payment processing. This is a longer list than Company Info > Integrate Payment, which only shows Stripe and Authorize.net. See doc 12.
- **Example:** FluidPay ✓
- **Tips / common mistakes:** Tiles weren't clicked, so credential fields weren't captured.

**Buttons:** SAVE. **List columns:** None.

## Dependencies and common mistakes
- Getting the time zone wrong shifts schedules.
- The tax rates here feed every taxable item.
- The payment tiles here are a longer list than Company Info > Integrate Payment shows.

## Sample customer questions (spoken-style answers)
- **"Where do I set my time zone?"** — "Go to Configuration, then Account Settings. Pick your time zone and press Save."
- **"Which payment processors can I use?"** — "Account Settings lists many, including Stripe, Authorize.net, Square, PayPal, Clover, Moneris, FluidPay, and more."
- **"How do I change a state tax rate?"** — "The rates show here, but I don't know where they're edited. Please contact support."
- **"Can I offer Spanish?"** — "Yes. Move Spanish into the selected box under Manage Language."





## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** nothing page-specific. Page Settings opens the generic enrollment settings screen (S00-generic-page-settings).
- **User Rights:** User Rights controls which staff types can Edit on this page.

Full details, option by option: **S10-account-settings-settings**.

## Screenshots
- `10-account-settings.png`: Account Settings
