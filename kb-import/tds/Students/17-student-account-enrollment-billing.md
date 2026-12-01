pages: student-account-enrollment-billing
# Student Account — Enrollment/Billing

**People ask this as:** student billing, enrollment billing, payments, take a payment, student balance

**Page location:** Student Account > Enrollment/Billing
**Page URL:** https://www.tds.ms/CentralizeAdmin/StudentAccount/StudentAccount

**How to get here:** Left menu: Student Account > Enrollment/Billing. Open a student first (search or Advanced Search), then use the Student Account menu.

![How to get here: Student Account > Enrollment/Billing](/kb-media/NAV-17-student-account-enrollment-billing.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Student Account > Enrollment/Billing (tab=EB)
**URL pattern:** `…/StudentAccount?…&tab=EB`
**Page heading:** ENROLLMENT and BILLING panels
**Screenshots:** `22-student-enrollment-billing.png`, `23-student-enrollment-add-modal.png`, `24-student-billing-add-new-menu.png`, `53-student-enroll-modal-class-selection.png`, `54-student-enroll-modal-misc.png`, `55-pay-credit-card.png`, `56-pay-swiped.png`, `57-pay-cash.png`, `58-pay-check.png`, `59-pay-echeck.png`, `60-pay-rewards-cash.png`, `61-pay-gift-card.png`, `62-pay-debit-card.png`, `63-pay-adjustment.png`, `64-pay-send-payment-link.png`, `65-pay-ach.png`

> **Known gaps:** All 11 payment forms and the Class Selection and MISC tabs are now documented (opened and closed; nothing was charged or sent). Remaining gaps: the **header APPLY PAYMENT menu** wasn't opened. Swiped Card Type options and Adjustment Sub Adjustment Type options weren't enumerated. Some hidden fields (Gift Card #, Transaction Number, Account#) exist only in the page code. PAY LINK STATUS and REFUND aren't documented. All records are test data.

## 1. Purpose and when to use it in onboarding
This tab manages what a student has bought (enrollments) and what they've paid (billing). The totals show in the headers.

## 2. Step-by-step walkthrough
1. Open the student, then **ENROLLMENT/BILLING**.
2. To add an item, click **+ ADD NEW** (Enrollment), choose the tab and item, and click **ENROLL**.
3. To take a payment, click **+ ADD NEW** (Billing) and pick a method.
4. Use EMAIL or PRINT for statements, and REFUND for refunds.

## 3. Field-by-field reference — ENROLLMENT modal

### 3.1 ENROLLMENT modal — tabs
- **What it is:** Choose a package, a class, or a misc item.
- **Type and options:** Tabs: PACKAGE SELECTION, CLASS SELECTION, MISC.
- **Required?** No
- **What to enter:** Pick a tab.
- **How it's used in the system:** Tooltips: "Package Selection: Choose a package first, then a class (if applicable)." "Class Selection: Choose a class here, then a package." "MISC Selection: Select Misc. Product Subtype."
- **Example:** PACKAGE SELECTION
- **Tips / common mistakes:** —

### 3.2 Package Selection
- **What it is:** The item to enroll in.
- **Type and options:** Dropdown. Tooltip: "Names Selection: Select the Product/Item for enrollment."
- **Required?** No
- **What to enter:** The item.
- **How it's used in the system:** Adds an enrollment row.
- **Example:** —
- **Tips / common mistakes:** —

### 3.3 Sold by
- **What it is:** The staff member who made the sale.
- **Type and options:** Dropdown. Tooltip: "Choose sold by here."
- **Required?** No
- **What to enter:** Staff.
- **How it's used in the system:** The Sold By column. Possibly used for commissions or reports *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.4 Recurring frequency
- **What it is:** How often the item recurs.
- **Type and options:** Dropdown: Select, Monthly, Quarterly, Half Yearly, Yearly, Every 2 Year.
- **Required?** No
- **What to enter:** A frequency, if it's recurring.
- **How it's used in the system:** The Recurring column.
- **Example:** —
- **Tips / common mistakes:** —

### 3.5 Notes
- **What it is:** Notes.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** —
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

## 4. ENROLLMENT modal — CLASS SELECTION and MISC tabs

### 4.1 Class Selection tab
- **What it is:** Enroll in a class.
- **Type and options:** Class Description banner; "Class Selection" dropdown, (i) icon.
- **Required?** No
- **What to enter:** The class.
- **How it's used in the system:** Adds an enrollment.
- **Example:** —
- **Tips / common mistakes:** —

### 4.2 Enable Recurring
- **What it is:** Makes the enrollment recurring.
- **Type and options:** Toggle (default NO). When on: frequency Select/Monthly/Quarterly/Half Yearly/Yearly/Every 2 Year.
- **Required?** No
- **What to enter:** Only for recurring items.
- **How it's used in the system:** Recurring column.
- **Example:** —
- **Tips / common mistakes:** —

### 4.3 MISC — Miscellaneous Selection
- **What it is:** The misc product subtype.
- **Type and options:** Dropdown: Book, CD, DVD, Fee Miscellaneous, Apparel, Discount Product, Other, (i) icon.
- **Required?** No
- **What to enter:** The type.
- **How it's used in the system:** Fills in Names Selection.
- **Example:** —
- **Tips / common mistakes:** —

### 4.4 MISC — Names Selection
- **What it is:** The specific item.
- **Type and options:** Dropdown (fills in after you choose the type), (i) icon.
- **Required?** No
- **What to enter:** The item.
- **How it's used in the system:** Adds the item (see doc 08 Miscellaneous).
- **Example:** —
- **Tips / common mistakes:** —

### 4.5 MISC — Notes
- **What it is:** Notes.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

## 5. Payment form — Process Credit Card

### 5.1 Card brand logos
- **What it is:** The accepted card brands.
- **Type and options:** Display.
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Matches Account Settings > Credit Card Acceptance *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.2 Amount
- **What it is:** The payment amount.
- **Type and options:** Currency ($), pre-filled with the current balance. Tooltip: "Please enter Amount".
- **Required?** **Yes** (red *)
- **What to enter:** The amount being paid.
- **How it's used in the system:** Billing table Amount. Lowers the balance.
- **Example:** 240.00
- **Tips / common mistakes:** —

### 5.3 Handling & Processing fee line
- **What it is:** The fee and the total.
- **Type and options:** Display, e.g. "Handling & Processing Fee Basic Tab: $4.80, TOTAL PAYMENT: $244.80".
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Fee added to card payments (it comes from the Fees setup *(general guidance)*).
- **Example:** —
- **Tips / common mistakes:** —

### 5.4 Card number / MM/YY / CVV
- **What it is:** Card details.
- **Type and options:** Embedded secure payment fields.
- **Required?** **Yes** (red *)
- **What to enter:** The card details.
- **How it's used in the system:** Charged through the payment gateway (doc 12).
- **Example:** —
- **Tips / common mistakes:** Never write card numbers in notes.

### 5.5 Name on Card
- **What it is:** Cardholder name.
- **Type and options:** Text box. Tooltip: "Enter name as shown on a card".
- **Required?** **Yes** (red *)
- **What to enter:** Name.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 5.6 Zip
- **What it is:** Billing ZIP.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** ZIP.
- **How it's used in the system:** Card verification *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.7 Note
- **What it is:** A payment note.
- **Type and options:** Textarea. Tooltip: "Note: Add a note if needed."
- **Required?** No
- **What to enter:** Optional.
- **How it's used in the system:** Billing Payment Note column.
- **Example:** —
- **Tips / common mistakes:** —

### 5.8 Do not send email
- **What it is:** Skips the receipt email.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it to skip the email.
- **How it's used in the system:** Otherwise a receipt is probably emailed *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.9 Receipt #
- **What it is:** An optional receipt number.
- **Type and options:** Text box (tooltip seen). "Software automatically generates a unique Transaction ID#, so this is not required except by certain states including NY."
- **Required?** No
- **What to enter:** Only if your state requires it.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** SAVE, CLOSE (SAVE wasn't clicked; nothing was charged).

## 6. Payment form — Swiped Transaction

### 6.1 Banner
- **What it is:** Notice.
- **Type and options:** Yellow banner: "This form will NOT process credit cards. This form is used ONLY to record credit card transactions, already processed on another terminal."
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Record only.
- **Example:** —
- **Tips / common mistakes:** —

### 6.2 Amount
- **What it is:** The payment amount.
- **Type and options:** Currency ($), pre-filled with the current balance. Tooltip: "Please enter Amount".
- **Required?** **Yes** (red *)
- **What to enter:** The amount being paid.
- **How it's used in the system:** Billing table Amount. Lowers the balance.
- **Example:** 240.00
- **Tips / common mistakes:** —

### 6.3 Card Last 4 Digits
- **What it is:** The last 4 digits of the card.
- **Type and options:** Text box. Tooltip: "Enter the last 4 digits of the card that was swiped."
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 6.4 Card Type
- **What it is:** The card brand.
- **Type and options:** Dropdown (Select plus types; **options not enumerated**). Tooltip: "Enter the card type."
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 6.5 Date
- **What it is:** The date it was swiped.
- **Type and options:** Date. Tooltip: "Enter the date the card was swiped."
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 6.6 Transaction#
- **What it is:** The terminal transaction number.
- **Type and options:** Text box. Tooltip: "…not required."
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 6.7 Note
- **What it is:** A payment note.
- **Type and options:** Textarea. Tooltip: "Note: Add a note if needed."
- **Required?** No
- **What to enter:** Optional.
- **How it's used in the system:** Billing Payment Note column.
- **Example:** —
- **Tips / common mistakes:** —

### 6.8 Do not send email
- **What it is:** Skips the receipt email.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it to skip the email.
- **How it's used in the system:** Otherwise a receipt is probably emailed *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.9 Terminal # (example)
- **What it is:** A generic field for school-specific needs.
- **Type and options:** Text box. Tooltip: "Generic box for school specific needs".
- **Required?** No
- **What to enter:** Optional.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 6.10 Account Nickname (example)
- **What it is:** An extra generic field.
- **Type and options:** Text box. Tooltip: "Enter Additional field value".
- **Required?** No
- **What to enter:** Optional.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** SAVE, CLOSE (SAVE wasn't clicked; nothing was charged).

## 7. Payment form — Cash Payment

### 7.1 Cash Amount
- **What it is:** The payment amount.
- **Type and options:** Currency ($), pre-filled with the current balance. Tooltip: "Please enter Amount".
- **Required?** **Yes** (red *)
- **What to enter:** The amount being paid.
- **How it's used in the system:** Billing table Amount. Lowers the balance.
- **Example:** 240.00
- **Tips / common mistakes:** —

### 7.2 Date Paid
- **What it is:** Date the payment was taken. Tooltip: "Enter the date the cash was accepted.".
- **Type and options:** Date picker (default today).
- **Required?** No
- **What to enter:** The date.
- **How it's used in the system:** Billing Date Paid column.
- **Example:** 11-01-2026
- **Tips / common mistakes:** —

### 7.3 Accepted by
- **What it is:** The staff member who took the payment.
- **Type and options:** Dropdown of staff (default: current user). Tooltip: "Select the Staff member who accepted the cash payment."
- **Required?** No
- **What to enter:** Staff.
- **How it's used in the system:** Reporting / cash drawer *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.4 Note
- **What it is:** A payment note.
- **Type and options:** Textarea. Tooltip: "Note: Add a note if needed."
- **Required?** No
- **What to enter:** Optional.
- **How it's used in the system:** Billing Payment Note column.
- **Example:** —
- **Tips / common mistakes:** —

### 7.5 Do not send email
- **What it is:** Skips the receipt email.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it to skip the email.
- **How it's used in the system:** Otherwise a receipt is probably emailed *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** SAVE, CLOSE (SAVE wasn't clicked; nothing was charged).

## 8. Payment form — Check Payment

### 8.1 Check Amount
- **What it is:** The payment amount.
- **Type and options:** Currency ($), pre-filled with the current balance. Tooltip: "Please enter Amount".
- **Required?** **Yes** (red *)
- **What to enter:** The amount being paid.
- **How it's used in the system:** Billing table Amount. Lowers the balance.
- **Example:** 240.00
- **Tips / common mistakes:** —

### 8.2 Date Paid
- **What it is:** Date the payment was taken. Tooltip: "Date paid".
- **Type and options:** Date picker (default today).
- **Required?** No
- **What to enter:** The date.
- **How it's used in the system:** Billing Date Paid column.
- **Example:** 11-01-2026
- **Tips / common mistakes:** —

### 8.3 Accepted by
- **What it is:** The staff member who took the payment.
- **Type and options:** Dropdown of staff (default: current user). Tooltip: "Select the Staff member who accepted the cash payment."
- **Required?** No
- **What to enter:** Staff.
- **How it's used in the system:** Reporting / cash drawer *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.4 Check#
- **What it is:** The check number.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** The number.
- **How it's used in the system:** Reference.
- **Example:** 1042
- **Tips / common mistakes:** —

### 8.5 Note
- **What it is:** A payment note.
- **Type and options:** Textarea. Tooltip: "Note: Add a note if needed."
- **Required?** No
- **What to enter:** Optional.
- **How it's used in the system:** Billing Payment Note column.
- **Example:** —
- **Tips / common mistakes:** —

### 8.6 Check Deposited
- **What it is:** An internal flag that the check was deposited.
- **Type and options:** Checkbox. Tooltip: "Check this box as an internal indication that the check was deposited."
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 8.7 Do not send email
- **What it is:** Skips the receipt email.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it to skip the email.
- **How it's used in the system:** Otherwise a receipt is probably emailed *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** SAVE, CLOSE (SAVE wasn't clicked; nothing was charged).

## 9. Payment form — E-Check

### 9.1 E-Check Amount
- **What it is:** The payment amount.
- **Type and options:** Currency ($), pre-filled with the current balance. Tooltip: "Please enter Amount".
- **Required?** **Yes** (red *)
- **What to enter:** The amount being paid.
- **How it's used in the system:** Billing table Amount. Lowers the balance.
- **Example:** 240.00
- **Tips / common mistakes:** —

### 9.2 Date Paid
- **What it is:** Date the payment was taken. Tooltip: "Enter the date the E-Check was accepted.".
- **Type and options:** Date picker (default today).
- **Required?** No
- **What to enter:** The date.
- **How it's used in the system:** Billing Date Paid column.
- **Example:** 11-01-2026
- **Tips / common mistakes:** —

### 9.3 Accepted by
- **What it is:** The staff member who took the payment.
- **Type and options:** Dropdown of staff (default: current user). Tooltip: "Select the Staff member who accepted the cash payment."
- **Required?** No
- **What to enter:** Staff.
- **How it's used in the system:** Reporting / cash drawer *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 9.4 Note
- **What it is:** A payment note.
- **Type and options:** Textarea. Tooltip: "Note: Add a note if needed."
- **Required?** No
- **What to enter:** Optional.
- **How it's used in the system:** Billing Payment Note column.
- **Example:** —
- **Tips / common mistakes:** —

### 9.5 Do not send email
- **What it is:** Skips the receipt email.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it to skip the email.
- **How it's used in the system:** Otherwise a receipt is probably emailed *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 9.6 Transaction Number (hidden)
- **What it is:** A tooltip exists in the page code.
- **Type and options:** Not visible.
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Gap.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** SAVE, CLOSE (SAVE wasn't clicked; nothing was charged).

## 10. Payment form — Rewards Cash

### 10.1 Cash Amount
- **What it is:** The payment amount.
- **Type and options:** Currency ($), pre-filled with the current balance. Tooltip: "Please enter Amount".
- **Required?** **Yes** (red *)
- **What to enter:** The amount being paid.
- **How it's used in the system:** Billing table Amount. Lowers the balance.
- **Example:** 240.00
- **Tips / common mistakes:** —

### 10.2 Date Paid
- **What it is:** Date the payment was taken. Tooltip: "Date paid".
- **Type and options:** Date picker (default today).
- **Required?** No
- **What to enter:** The date.
- **How it's used in the system:** Billing Date Paid column.
- **Example:** 11-01-2026
- **Tips / common mistakes:** —

### 10.3 Accepted by
- **What it is:** The staff member who took the payment.
- **Type and options:** Dropdown of staff (default: current user). Tooltip: "Select the Staff member who accepted the cash payment."
- **Required?** No
- **What to enter:** Staff.
- **How it's used in the system:** Reporting / cash drawer *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 10.4 Note
- **What it is:** A payment note.
- **Type and options:** Textarea. Tooltip: "Note: Add a note if needed."
- **Required?** No
- **What to enter:** Optional.
- **How it's used in the system:** Billing Payment Note column.
- **Example:** —
- **Tips / common mistakes:** —

### 10.5 Do not send email
- **What it is:** Skips the receipt email.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it to skip the email.
- **How it's used in the system:** Otherwise a receipt is probably emailed *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 10.6 Receipt# / Account# / Reference (hidden)
- **What it is:** Hidden tooltips: "Account# / Reference: Add an Account# / reference".
- **Type and options:** Not visible.
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Gap.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** SAVE, CLOSE (SAVE wasn't clicked; nothing was charged).

## 11. Payment form — Gift Card

### 11.1 Cash Amount
- **What it is:** The payment amount.
- **Type and options:** Currency ($), pre-filled with the current balance. Tooltip: "Please enter Amount".
- **Required?** **Yes** (red *)
- **What to enter:** The amount being paid.
- **How it's used in the system:** Billing table Amount. Lowers the balance.
- **Example:** 240.00
- **Tips / common mistakes:** —

### 11.2 Date Paid
- **What it is:** Date the payment was taken. Tooltip: "Date paid".
- **Type and options:** Date picker (default today).
- **Required?** No
- **What to enter:** The date.
- **How it's used in the system:** Billing Date Paid column.
- **Example:** 11-01-2026
- **Tips / common mistakes:** —

### 11.3 Accepted by
- **What it is:** The staff member who took the payment.
- **Type and options:** Dropdown of staff (default: current user). Tooltip: "Select the Staff member who accepted the cash payment."
- **Required?** No
- **What to enter:** Staff.
- **How it's used in the system:** Reporting / cash drawer *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 11.4 Note
- **What it is:** A payment note.
- **Type and options:** Textarea. Tooltip: "Note: Add a note if needed."
- **Required?** No
- **What to enter:** Optional.
- **How it's used in the system:** Billing Payment Note column.
- **Example:** —
- **Tips / common mistakes:** —

### 11.5 Do not send email
- **What it is:** Skips the receipt email.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it to skip the email.
- **How it's used in the system:** Otherwise a receipt is probably emailed *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 11.6 Gift Card # (hidden)
- **What it is:** Hidden tooltip: "Gift Card #: Add a Gift Card# if needed…".
- **Type and options:** Not visible.
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Gap.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** SAVE, CLOSE (SAVE wasn't clicked; nothing was charged).

## 12. Payment form — Debit Card

### 12.1 Banner
- **What it is:** Notice.
- **Type and options:** "This form will NOT process debit cards… ONLY to record… already processed on another terminal."
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Record only.
- **Example:** —
- **Tips / common mistakes:** —

### 12.2 Amount
- **What it is:** The payment amount.
- **Type and options:** Currency ($), pre-filled with the current balance. Tooltip: "Please enter Amount".
- **Required?** **Yes** (red *)
- **What to enter:** The amount being paid.
- **How it's used in the system:** Billing table Amount. Lowers the balance.
- **Example:** 240.00
- **Tips / common mistakes:** —

### 12.3 Card Last 4 Digits
- **What it is:** Last 4.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 12.4 Name On Card
- **What it is:** Cardholder.
- **Type and options:** Text box. Tooltip: "Enter the Name On Debit Card."
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 12.5 Date
- **What it is:** Date.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 12.6 Transaction#
- **What it is:** Transaction number.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 12.7 Note
- **What it is:** A payment note.
- **Type and options:** Textarea. Tooltip: "Note: Add a note if needed."
- **Required?** No
- **What to enter:** Optional.
- **How it's used in the system:** Billing Payment Note column.
- **Example:** —
- **Tips / common mistakes:** —

### 12.8 Do not send email
- **What it is:** Skips the receipt email.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it to skip the email.
- **How it's used in the system:** Otherwise a receipt is probably emailed *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** SAVE, CLOSE (SAVE wasn't clicked; nothing was charged).

## 13. Payment form — Adjustment

### 13.1 Amount
- **What it is:** The payment amount.
- **Type and options:** Currency ($), pre-filled with the current balance. Tooltip: "Please enter Amount".
- **Required?** **Yes** (red *)
- **What to enter:** The amount being paid.
- **How it's used in the system:** Billing table Amount. Lowers the balance.
- **Example:** 240.00
- **Tips / common mistakes:** —

### 13.2 Date Paid
- **What it is:** Date the payment was taken. Tooltip: "Date paid".
- **Type and options:** Date picker (default today).
- **Required?** No
- **What to enter:** The date.
- **How it's used in the system:** Billing Date Paid column.
- **Example:** 11-01-2026
- **Tips / common mistakes:** —

### 13.3 Type
- **What it is:** The adjustment type.
- **Type and options:** Dropdown: Select; Discount (Subtract from balance); Refund (Add to balance); Lead Discount (Subtract from balance); Other (Subtract from balance); Wrong Charge (Subtract from balance); Hours Forfeit (Subtract from balance). Tooltip: "Select Adjustment Type".
- **Required?** **Yes** (red *)
- **What to enter:** The type.
- **How it's used in the system:** Changes the balance in the direction shown.
- **Example:** Wrong Charge
- **Tips / common mistakes:** Refund **adds** to the balance.

### 13.4 Sub Adjustment Type
- **What it is:** A sub-type.
- **Type and options:** Dropdown (tooltip "Select Sub Adjustment Type"). **Options not enumerated.**
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 13.5 Note
- **What it is:** The reason.
- **Type and options:** Textarea.
- **Required?** **Yes** (red *)
- **What to enter:** Why you made the adjustment.
- **How it's used in the system:** Audit.
- **Example:** —
- **Tips / common mistakes:** —

### 13.6 Do not send email
- **What it is:** Skips the receipt email.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it to skip the email.
- **How it's used in the system:** Otherwise a receipt is probably emailed *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** SAVE, CLOSE (SAVE wasn't clicked; nothing was charged).

## 14. Payment form — Send Payment Link

### 14.1 Balance header
- **What it is:** The current balance.
- **Type and options:** Display, e.g. "Balance: $240.00".
- **Required?** —
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 14.2 Full Balance
- **What it is:** Request the whole balance.
- **Type and options:** Radio.
- **Required?** **Yes** (red *)
- **What to enter:** Pick one of the three options.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 14.3 Specific Amount
- **What it is:** Request a set amount.
- **Type and options:** Radio plus $ input.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 14.4 Select Enrollment
- **What it is:** Request payment for particular enrollments.
- **Type and options:** Radio plus dropdown "Select Enrollment(s)".
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 14.5 Link Expiration
- **What it is:** How long the link stays valid.
- **Type and options:** Dropdown: Select Expiration # of Hours, 1/2/4/6/12/24/48 Hours….
- **Required?** **Yes** (red *)
- **What to enter:** Hours.
- **How it's used in the system:** The link stops working after this *(general guidance)*.
- **Example:** 24 Hours
- **Tips / common mistakes:** —

### 14.6 Link Delivery
- **What it is:** How the link is sent and who gets it.
- **Type and options:** Preview phone/email icons plus a checkbox for the student's email.
- **Required?** No
- **What to enter:** Tick the recipients.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 14.7 Payment to be sent
- **What it is:** The calculated amount.
- **Type and options:** Display ($).
- **Required?** —
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 14.8 Confirmation notice
- **What it is:** A reminder to check before sending.
- **Type and options:** Yellow text: "I have reviewed the above information and confirmed its accuracy. In case that link was sent in error, please contact student or their guardians immediately."
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Buttons: SEND, CLOSE. (Not sent.)
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** SAVE, CLOSE (SAVE wasn't clicked; nothing was charged).

## 15. Payment form — Process with ACH

### 15.1 Amount
- **What it is:** The payment amount.
- **Type and options:** Currency ($), pre-filled with the current balance. Tooltip: "Please enter Amount".
- **Required?** **Yes** (red *)
- **What to enter:** The amount being paid.
- **How it's used in the system:** Billing table Amount. Lowers the balance.
- **Example:** 240.00
- **Tips / common mistakes:** —

### 15.2 Account type
- **What it is:** Bank account type.
- **Type and options:** Dropdown (Checking/…).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 15.3 Account Number / Verify Account Number
- **What it is:** Bank account number, entered twice.
- **Type and options:** Text boxes.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 15.4 Routing Number / Verify Routing Number
- **What it is:** Routing number, entered twice.
- **Type and options:** Text boxes.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 15.5 Zip
- **What it is:** ZIP.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 15.6 Note
- **What it is:** Note.
- **Type and options:** Textarea, (i) icon.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 15.7 Do not send email
- **What it is:** Skips the receipt email.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it to skip the email.
- **How it's used in the system:** Otherwise a receipt is probably emailed *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** SAVE, CLOSE (SAVE wasn't clicked; nothing was charged).

## 16. List columns reference

### 16.1 ENROLLMENT table

#### 16.1.1 (expand)
Shows row details.

#### 16.1.2 Created By
The staff member who created it.

#### 16.1.3 Package
The package or item.

#### 16.1.4 Product Code(s)
Codes.

#### 16.1.5 Date Created
Timestamp.

#### 16.1.6 Price
Price.

#### 16.1.7 Sold By
Seller.

#### 16.1.8 Recurring
A red ✗ means not recurring.

#### 16.1.9 (magnifier)
View.

#### 16.1.10 EDIT
Dropdown of edit actions (not opened).

### 16.2 BILLING table

#### 16.2.1 DB ID
Payment ID.

#### 16.2.2 Type
Card or refund icon.

#### 16.2.3 Payer Name
Payer.

#### 16.2.4 Ref#
Reference.

#### 16.2.5 Cash Drawer Location
See Locations > Cash Drawer Location.

#### 16.2.6 Amount
Amount (refunds in red).

#### 16.2.7 Date Paid
Date.

#### 16.2.8 Payment Note
Note.

#### 16.2.9 Receipt #
Receipt.

#### 16.2.10 EDIT
Dropdown.

**Buttons:** Enrollment: + ADD NEW, EMAIL, PRINT; modal ENROLL, CLOSE. Billing: PAY LINK STATUS, + ADD NEW (Process Credit Card, Swiped Transaction, Cash Payment, Check Payment, E-Check, Rewards Cash, Gift Card, Debit Card, Adjustment, Send Payment Link, Process with ACH), EMAIL, PRINT, REFUND

## Sample customer questions (spoken-style answers)
- **"How do I add a package to an existing student?"** — "Open their Enrollment/Billing tab, click Add New under Enrollment, choose the package, and press Enroll."
- **"Can I send a payment link?"** — "Yes. Under Billing, click Add New and choose Send Payment Link."
- **"How do I record a cash payment?"** — "Billing, Add New, then Cash Payment."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** use the shared screen documented in S16-student-account-profile-settings.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/Read All/Read Own/View on this page.

Full details, option by option: **S17-student-account-enrollment-billing-settings**.

## Screenshots
- `22-student-enrollment-billing.png`: Enrollment/Billing
- `23-student-enrollment-add-modal.png`: Add enrollment
- `24-student-billing-add-new-menu.png`: Billing Add New menu
