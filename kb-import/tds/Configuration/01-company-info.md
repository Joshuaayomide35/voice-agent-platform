pages: company-info
# Company Info

**People ask this as:** company info, school name and address, business details, company logo, update our contact info

**Page location:** Configuration > Company Info
**Page URL:** https://www.tds.ms/CentralizeAdmin/CompanyInfo

**How to get here:** Left menu: Configuration > Company Info.

![How to get here: Configuration > Company Info](/kb-media/NAV-01-company-info.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Configuration > Company Info. The sidebar under Configuration also has **Integrate Payment** and **Marketplace**, which open the tabs of the same name.
**URL pattern:** `/CentralizeAdmin/CompanyInfo?encID=...&sm=manage_companyinfo` (`tab=PP` = Integrate Payment, `tab=MP` = Marketplace)
**Page heading:** "Company Info". Tabs: COMPANY INFO (`#companyinfo`), INTEGRATE PAYMENT (`#paymentprocessor`), MARKETPLACE (`#marketplace`)
**Screenshots:** `01-company-info-main.png`, `01-company-info-integrate-payment.png`, `01-company-info-marketplace.png`

> **Known gaps:** The (i) tooltip text was not captured. SAVE, the provider tiles, VIEW LOGS, and the marketplace tiles were not clicked, so those flows and validation are unknown. The meaning of School Code isn't documented. No required-field asterisks were visible. The fields look greyed out, like read-only fields, and whether they can be edited depends on permissions (not confirmed). The header LEARN MORE and gear buttons were not documented.

## 1. Purpose and when to use it in onboarding
This is the school's identity record (name, license, owner, address, contacts). It's also where you set up the payment gateway and third-party Marketplace connections.
**Onboarding order:** Do this **first**. Then do Locations, Staff, and Vehicles. Book the payment and marketplace setup for when the owner or the registered-phone holder is available.

## 2. Step-by-step walkthrough
**Company Info tab:** 1) Go to Configuration > Company Info. 2) Make sure the COMPANY INFO tab is selected. 3) Fill in the left column: Company Name, License Number, Owner Name, Address, City, State/Zip Code, School Code. 4) Fill in the right column: Email, Phone, Fax, Other, Web Site, Notes. 5) Click **SAVE**.
**Integrate Payment tab:** 1) Open the tab. 2) Check the Registered Authentication Cell Phone. 3) Click **Stripe** or **Authorize.net** (the next steps weren't captured). 4) Use **VIEW LOGS** for history.
**Marketplace tab:** 1) Open the tab. 2) Find the services you use. A ✓ means connected. 3) Click a tile to connect it (flow not captured).

## 3. Field-by-field reference — Company Info tab (left column, then right column)

### 3.1 Company Name
- **What it is:** The school's business or trading name.
- **Type and options:** Text box (placeholder "Enter Company Name"), with an (i) icon (tooltip not captured).
- **Required?** Not marked (no red * seen)
- **What to enter:** The name customers know you by.
- **How it's used in the system:** Shown as the account identity. The portal header shows the company name at top right *(general guidance)*. It may also appear on invoices, emails, and the student portal *(general guidance)*.
- **Example:** Main Street Driving Academy
- **Tips / common mistakes:** Use the official spelling. It's the name students see.

### 3.2 License Number
- **What it is:** The school's state-issued driving-school license number.
- **Type and options:** Text box, (i) icon.
- **Required?** Not marked (no red * seen)
- **What to enter:** Your state license number.
- **How it's used in the system:** Compliance record. May print on certificates or reports *(general guidance)*.
- **Example:** DS-12345
- **Tips / common mistakes:** This is the school-wide license. Each site's license goes in Locations > Location License Number.

### 3.3 Owner Name
- **What it is:** The business owner's name.
- **Type and options:** Text box, (i) icon.
- **Required?** Not marked (no red * seen)
- **What to enter:** The owner's full name.
- **How it's used in the system:** Contact and reference record *(general guidance)*.
- **Example:** Jane Owner
- **Tips / common mistakes:** —

### 3.4 Address
- **What it is:** The main business street address.
- **Type and options:** Text box, (i) icon.
- **Required?** Not marked (no red * seen)
- **What to enter:** The street address.
- **How it's used in the system:** Company mailing address *(general guidance)*. Each physical site is set up separately in Locations.
- **Example:** 100 Main St
- **Tips / common mistakes:** —

### 3.5 City
- **What it is:** The city of the business address.
- **Type and options:** Text box, (i) icon.
- **Required?** Not marked (no red * seen)
- **What to enter:** The city.
- **How it's used in the system:** Part of the address.
- **Example:** Springfield
- **Tips / common mistakes:** —

### 3.6 State
- **What it is:** The state of the business address. The label on screen is "State/Zip Code" (one row with two inputs).
- **Type and options:** Dropdown of codes: AL AK AR AS AZ CA CO CT DC DE FL FM GA GU HI IA ID IL IN KS KY LA MA MD ME MH MI MN MO MP MS MT NC ND NE NH NJ NM NV NY OH OK OR PA PR PW QB RI SC SD TN TX UT VA VI VT WA WI WV WY (US states, DC, territories, plus QB).
- **Required?** Not marked (no red * seen)
- **What to enter:** Your two-letter state code.
- **How it's used in the system:** Part of the address. May influence state-specific settings *(general guidance)*.
- **Example:** IL
- **Tips / common mistakes:** The default shows the first code (AL), so make sure you change it.

### 3.7 Zip Code
- **What it is:** The ZIP for the business address (second input on the State/Zip Code row).
- **Type and options:** Text box.
- **Required?** Not marked (no red * seen)
- **What to enter:** 5-digit ZIP.
- **How it's used in the system:** Part of the address.
- **Example:** 62701
- **Tips / common mistakes:** —

### 3.8 School Code
- **What it is:** The school's code or identifier.
- **Type and options:** Text box, (i) icon.
- **Required?** Not marked (no red * seen)
- **What to enter:** The code you were given or use. **Exact meaning not documented.**
- **How it's used in the system:** An identifier, possibly used for reporting or integrations *(general guidance)*.
- **Example:** SCH001
- **Tips / common mistakes:** If you're not sure what to enter, ask support.

### 3.9 Email
- **What it is:** The main business email.
- **Type and options:** Text box, (i) icon.
- **Required?** Not marked (no red * seen)
- **What to enter:** Your office email address.
- **How it's used in the system:** Company contact. May be used as the sender or reply-to on communications *(general guidance)*.
- **Example:** office@example.com
- **Tips / common mistakes:** Use a shared mailbox someone checks, not a personal address.

### 3.10 Phone
- **What it is:** The main business phone.
- **Type and options:** Phone text box, (i) icon.
- **Required?** Not marked (no red * seen)
- **What to enter:** Your main number.
- **How it's used in the system:** Company contact, possibly shown to students *(general guidance)*.
- **Example:** (555) 010-1000
- **Tips / common mistakes:** This is **not** the Registered Authentication Cell Phone used for payment setup.

### 3.11 Fax
- **What it is:** The fax number.
- **Type and options:** Phone text box, (i) icon.
- **Required?** Not marked (no red * seen)
- **What to enter:** Your fax number, or leave it blank.
- **How it's used in the system:** Contact record.
- **Example:** (555) 010-1001
- **Tips / common mistakes:** —

### 3.12 Other
- **What it is:** Another contact number.
- **Type and options:** Phone text box, (i) icon.
- **Required?** Not marked (no red * seen)
- **What to enter:** An alternate number.
- **How it's used in the system:** Contact record.
- **Example:** (555) 010-1002
- **Tips / common mistakes:** —

### 3.13 Web Site
- **What it is:** The school's website URL.
- **Type and options:** Text box, (i) icon.
- **Required?** Not marked (no red * seen)
- **What to enter:** Full URL including https://.
- **How it's used in the system:** Contact record. May be linked from communications *(general guidance)*.
- **Example:** https://www.example.com
- **Tips / common mistakes:** Include https://.

### 3.14 Notes
- **What it is:** Internal notes about the company.
- **Type and options:** Multi-line textarea (resizable).
- **Required?** Not marked (no red * seen)
- **What to enter:** Any free-text notes.
- **How it's used in the system:** Internal reference *(general guidance)*.
- **Example:** Office hours Mon–Sat 9–6
- **Tips / common mistakes:** —

## 4. Element reference — Integrate Payment tab

### 4.1 Help banner
- **What it is:** Yellow instructions box.
- **Type and options:** Static text.
- **Required?** —
- **What to enter:** Nothing. Read it.
- **How it's used in the system:** Explains: click the button that matches your gateway. Only the owner or authorized user whose phone is listed can enter this information. To change the number, email support@drivingschoolsoftware.com or contact your account manager.
- **Example:** —
- **Tips / common mistakes:** —

### 4.2 Registered Authentication Cell Phone
- **What it is:** The phone authorized for payment setup.
- **Type and options:** Read-only display, masked, e.g. (XXX) XXX-1234.
- **Required?** —
- **What to enter:** Nothing. You can't edit it here.
- **How it's used in the system:** Only the person with this phone can set up the gateway. It's probably used for a verification code *(general guidance)*.
- **Example:** (XXX) XXX-1234
- **Tips / common mistakes:** To change it, email support@drivingschoolsoftware.com.

### 4.3 VIEW LOGS
- **What it is:** A button that shows the integration logs.
- **Type and options:** Button.
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Shows the history of gateway setup activity *(general guidance)*. The log view wasn't captured.
- **Example:** —
- **Tips / common mistakes:** Useful for troubleshooting.

### 4.4 Stripe
- **What it is:** The Stripe gateway tile.
- **Type and options:** Clickable tile.
- **Required?** —
- **What to enter:** Click it if Stripe is your processor.
- **How it's used in the system:** Connects Stripe for taking payments, e.g. online enrollment and invoices *(general guidance)*. The flow wasn't captured.
- **Example:** —
- **Tips / common mistakes:** Have your Stripe login ready, and have the registered-phone owner present.

### 4.5 Authorize.net
- **What it is:** The Authorize.net gateway tile ("A Visa Solution").
- **Type and options:** Clickable tile.
- **Required?** —
- **What to enter:** Click it if Authorize.net is your processor.
- **How it's used in the system:** Connects Authorize.net for payments *(general guidance)*. The flow wasn't captured.
- **Example:** —
- **Tips / common mistakes:** You'll probably need your API credentials *(general guidance)*.

## 5. Element reference — Marketplace tab (tiles in on-screen order)

### 5.1 Registered Authentication Cell Phone
- **What it is:** The same masked authorized phone shown on the payment tab.
- **Type and options:** Read-only display.
- **Required?** —
- **What to enter:** Nothing.
- **How it's used in the system:** Only the owner or authorized user can connect services.
- **Example:** (XXX) XXX-1234
- **Tips / common mistakes:** Change it through support.

### 5.2 Zoom tile
- **What it is:** Marketplace connection tile. Status in the captured account: ✓ connected.
- **Type and options:** Clickable tile. A green ✓ badge means connected.
- **Required?** No (optional)
- **What to enter:** Click it to connect, if you use this service.
- **How it's used in the system:** Video meetings for remote classes. Related to Locations (Zoom Email, Remote Class) and Staff (Zoom Host URL, Zoom PMI) *(general guidance)*. What the service does in TDS and the connect flow were **not captured**.
- **Example:** —
- **Tips / common mistakes:** Only connect services you have an account with.

### 5.3 Training Provider Registry tile
- **What it is:** Marketplace connection tile. Status in the captured account: ✓.
- **Type and options:** Clickable tile. A green ✓ badge means connected.
- **Required?** No (optional)
- **What to enter:** Click it to connect, if you use this service.
- **How it's used in the system:** Training provider registry reporting *(general guidance)*. What the service does in TDS and the connect flow were **not captured**.
- **Example:** —
- **Tips / common mistakes:** Only connect services you have an account with.

### 5.4 SADD tile
- **What it is:** Marketplace connection tile. Status in the captured account: ✓.
- **Type and options:** Clickable tile. A green ✓ badge means connected.
- **Required?** No (optional)
- **What to enter:** Click it to connect, if you use this service.
- **How it's used in the system:** SADD organization service *(general guidance)*. What the service does in TDS and the connect flow were **not captured**.
- **Example:** —
- **Tips / common mistakes:** Only connect services you have an account with.

### 5.5 Coaching New Drivers tile
- **What it is:** Marketplace connection tile. Status in the captured account: ✓.
- **Type and options:** Clickable tile. A green ✓ badge means connected.
- **Required?** No (optional)
- **What to enter:** Click it to connect, if you use this service.
- **How it's used in the system:** New-driver coaching service *(general guidance)*. What the service does in TDS and the connect flow were **not captured**.
- **Example:** —
- **Tips / common mistakes:** Only connect services you have an account with.

### 5.6 TrypScore tile
- **What it is:** Marketplace connection tile. Status in the captured account: not connected.
- **Type and options:** Clickable tile. A green ✓ badge means connected.
- **Required?** No (optional)
- **What to enter:** Click it to connect, if you use this service.
- **How it's used in the system:** Third-party service *(general guidance)*. What the service does in TDS and the connect flow were **not captured**.
- **Example:** —
- **Tips / common mistakes:** Only connect services you have an account with.

### 5.7 Drug-Free World tile
- **What it is:** Marketplace connection tile. Status in the captured account: not connected.
- **Type and options:** Clickable tile. A green ✓ badge means connected.
- **Required?** No (optional)
- **What to enter:** Click it to connect, if you use this service.
- **How it's used in the system:** Third-party service *(general guidance)*. What the service does in TDS and the connect flow were **not captured**.
- **Example:** —
- **Tips / common mistakes:** Only connect services you have an account with.

### 5.8 Traffic Safety Education Foundation tile
- **What it is:** Marketplace connection tile. Status in the captured account: not connected.
- **Type and options:** Clickable tile. A green ✓ badge means connected.
- **Required?** No (optional)
- **What to enter:** Click it to connect, if you use this service.
- **How it's used in the system:** Third-party service *(general guidance)*. What the service does in TDS and the connect flow were **not captured**.
- **Example:** —
- **Tips / common mistakes:** Only connect services you have an account with.

### 5.9 SPIDER (Driver Ed by IMPROV Learning) tile
- **What it is:** Marketplace connection tile. Status in the captured account: not connected.
- **Type and options:** Clickable tile. A green ✓ badge means connected.
- **Required?** No (optional)
- **What to enter:** Click it to connect, if you use this service.
- **How it's used in the system:** Third-party driver-ed service *(general guidance)*. What the service does in TDS and the connect flow were **not captured**.
- **Example:** —
- **Tips / common mistakes:** Only connect services you have an account with.

### 5.10 CalAmp tile
- **What it is:** Marketplace connection tile. Status in the captured account: ✓.
- **Type and options:** Clickable tile. A green ✓ badge means connected.
- **Required?** No (optional)
- **What to enter:** Click it to connect, if you use this service.
- **How it's used in the system:** GPS tracker. Appears as a GPS Tracker option in Add Vehicle *(general guidance)*. What the service does in TDS and the connect flow were **not captured**.
- **Example:** —
- **Tips / common mistakes:** Only connect services you have an account with. Connect it before choosing it as the GPS Tracker on a vehicle.

### 5.11 Samsara tile
- **What it is:** Marketplace connection tile. Status in the captured account: ✓.
- **Type and options:** Clickable tile. A green ✓ badge means connected.
- **Required?** No (optional)
- **What to enter:** Click it to connect, if you use this service.
- **How it's used in the system:** GPS tracker. Appears in Add Vehicle *(general guidance)*. What the service does in TDS and the connect flow were **not captured**.
- **Example:** —
- **Tips / common mistakes:** Only connect services you have an account with. Connect it before choosing it as the GPS Tracker on a vehicle.

### 5.12 Zubie tile
- **What it is:** Marketplace connection tile. Status in the captured account: ✓.
- **Type and options:** Clickable tile. A green ✓ badge means connected.
- **Required?** No (optional)
- **What to enter:** Click it to connect, if you use this service.
- **How it's used in the system:** GPS tracker. Appears in Add Vehicle *(general guidance)*. What the service does in TDS and the connect flow were **not captured**.
- **Example:** —
- **Tips / common mistakes:** Only connect services you have an account with. Connect it before choosing it as the GPS Tracker on a vehicle.

### 5.13 Okta tile
- **What it is:** Marketplace connection tile. Status in the captured account: ✓.
- **Type and options:** Clickable tile. A green ✓ badge means connected.
- **Required?** No (optional)
- **What to enter:** Click it to connect, if you use this service.
- **How it's used in the system:** Identity/sign-in provider *(general guidance)*. What the service does in TDS and the connect flow were **not captured**.
- **Example:** —
- **Tips / common mistakes:** Only connect services you have an account with.

**Buttons:** SAVE (Company Info tab). In the header: LEARN MORE and a gear icon (purpose not documented).
**List columns:** None. This page has no tables.

## 6. Dependencies and common mistakes
- Do this first. It doesn't depend on any other page.
- Connect Zoom before relying on the Zoom fields in Locations and Staff. Connect CalAmp, Samsara, or Zubie before setting GPS trackers on vehicles.
- Payment setup needs the registered-phone holder. You can only change that phone through support.
- Remember to change State from its default of AL, and click SAVE.

## 7. Sample customer questions (spoken-style answers)
- **"Where do I put my school's name and address?"** — "Open Configuration and click Company Info. Fill in the fields, then press Save."
- **"How do I connect Stripe?"** — "Open the Integrate Payment tab and click Stripe. Only the owner or the authorized user with the registered phone can do this."
- **"The phone on the payment tab is wrong."** — "You can't edit that one yourself. Email support at drivingschoolsoftware.com, or contact your account manager."
- **"Which payment providers do you support?"** — "The tab shows two: Stripe and Authorize.net."
- **"What does the checkmark on a marketplace tile mean?"** — "It means that service is already connected."
- **"What's School Code?"** — "It's your school's identifier code. I don't have an exact definition, so check the info icon or ask support."
- **"What does the little 'i' say?"** — "It's a help tip. Hover over it to read it."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** nothing page-specific. Page Settings opens the generic enrollment settings screen (S00-generic-page-settings).
- **User Rights:** User Rights controls which staff types can Edit on this page.

Full details, option by option: **S01-company-info-settings**.

## 8. Screenshots
- Company Info tab: `01-company-info-main.png`
- Integrate Payment: `01-company-info-integrate-payment.png`
- Marketplace: `01-company-info-marketplace.png`
