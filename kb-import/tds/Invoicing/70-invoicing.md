pages: invoicing, /CentralizeAdmin/Invoice
# Invoice — Invoicing

**People ask this as:** invoicing, invoices, bill a client, create invoice

**Page location:** Invoice > Invoicing
**Page URL:** https://www.tds.ms/CentralizeAdmin/Invoice

**How to get here:** Left menu: Invoice > Invoicing.

![How to get here: Invoice > Invoicing](/kb-media/NAV-70-invoicing.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Invoice > Invoicing
**URL pattern:** `/CentralizeAdmin/Invoice`
**Page heading:** Invoicing
**Screenshots:** `158-invoicing-main.png`, `159-invoicing-payment-method-add-menu.png`, `160-invoicing-apply-payment-menu.png`

> **Known gaps:** The payment-method and Apply Payment forms weren't opened (to avoid a charge). The invoice rows weren't shown. This page seems to be for the school's own TDS subscription invoices, with a SELECT SCHOOL list of 863 schools; it may be a vendor/admin view *(general guidance)*.

## 1. Purpose and when to use it in onboarding
Shows invoices and balances, and saves the payment methods used to pay them.

**Onboarding order:** Not a setup step. Use it for billing *(general guidance)*.

## 2. Step-by-step walkthrough
1. SELECT SCHOOL.
2. Filter by MONTH/YEAR.
3. Add a payment method or APPLY PAYMENT (not captured).

## 3. Controls

### 3.1 SELECT SCHOOL
- **What it is:** The **SELECT SCHOOL** setting on this page.
- **Type and options:** Searchable select.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.2 MONTH / YEAR
- **What it is:** The **MONTH / YEAR** setting on this page.
- **Type and options:** Selects (Jan–Dec; 2018–2026).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.3 Payment Methods — ADD NEW
- **What it is:** The **Payment Methods — ADD NEW** setting on this page.
- **Type and options:** Menu: FluidPay Credit Card, FluidPay ACH Information.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Shows "No payment methods saved yet."
- **Example:** —
- **Tips / common mistakes:** —

### 3.4 Totals
- **What it is:** The **Totals** setting on this page.
- **Type and options:** Display: Total Balance, Invoice Balance.
- **Required?** —
- **What to enter:** Pick or type a value. It's required.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.5 APPLY PAYMENT
- **What it is:** The **APPLY PAYMENT** setting on this page.
- **Type and options:** Menu: FluidPay Card, FluidPay ACH.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** FILTER, CLEAR.

## 4. List columns reference

### 4.1 Invoices

#### 4.1.1 Invoice#
Invoice#

#### 4.1.2 Description
Description

#### 4.1.3 Month
Month

#### 4.1.4 Year
Year

#### 4.1.5 Amount
Amount

#### 4.1.6 Action
Action

## Dependencies and common mistakes
No special dependencies were recorded in the notes.




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** change the page-specific options listed in the S doc.
- **User Rights:** User Rights controls which staff types can Edit on this page.

Full details, option by option: **S70-invoicing-settings**.

## Screenshots
- `158-invoicing-main.png`: Invoicing
- `159-invoicing-payment-method-add-menu.png`: Add payment method menu
- `160-invoicing-apply-payment-menu.png`: Apply Payment menu
