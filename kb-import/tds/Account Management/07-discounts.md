pages: discounts
# Services — Discounts

**People ask this as:** add a discount, coupon, promo code, sibling discount, price reduction

**Page location:** Account Management > Services > Discounts
**Page URL:** https://www.tds.ms/CentralizeAdmin/Quiz/GetServiceManagementPage

**How to get here:** Left menu: Account Management > Services > Discounts.

![How to get here: Account Management > Services > Discounts](/kb-media/NAV-07-discounts.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Account Management > Services > Discounts
**URL pattern:** `/CentralizeAdmin/Quiz/GetServiceManagementPage?encID=...&tab=DISCOUNTS`
**Page heading:** "Service Management"
**Screenshots:** `07-discounts-list.png`, `07-discounts-add-modal.png`

> **Known gaps:** Whether a percentage discount exists is unknown (only $ was seen). What the pink rows mean isn't stated. Web Purchased Allowed and Is Enrolled have no matching fields. Whether you can leave the Eligible lists empty (to mean all) isn't documented. Not saved.

**Page tabs (shared by docs 05–09):** COMPONENTS (PRODUCTS), FEES, DISCOUNTS, MISCELLANEOUS, QUIZ EXAMS, QUIZ REPORT, SERVICES (PACKAGES). Quiz Exams and Quiz Report were not visited. (The sidebar calls the quiz item "Online Quiz / Tests".)

## 1. Purpose and when to use it in onboarding
Discounts are promo codes or amounts you can limit to certain services, classes, and locations, with an expiry date.
**Order:** After Locations, Services (Packages), and classes exist, because the eligibility lists come from them.

## 2. Step-by-step walkthrough
1. Go to Account Management > Services > **Discounts**.
2. Click **+ Add New**.
3. Enter the Name, Status, Code, and Amount.
4. Set taxable if it applies.
5. Choose the eligible services, classes, and locations.
6. Set the **Expiration** (required).
7. Click **SAVE**.

## 3. Field-by-field reference — Add Discount

### 3.1 Discount Name
- **What it is:** The discount's name.
- **Type and options:** Text box. Tooltip: "Enter Discount Name".
- **Required?** **Yes** (red *)
- **What to enter:** A name.
- **How it's used in the system:** Shown in the Item Name list column.
- **Example:** Summer Teen Special
- **Tips / common mistakes:** —

### 3.2 Status
- **What it is:** Whether this discount is available.
- **Type and options:** Dropdown: Please Select, Active, Deleted, Inactive (shown as "InActive" on some forms), Pending. Tooltip: "Select Status".
- **Required?** **Yes** (red *)
- **What to enter:** Active for anything you're offering now.
- **How it's used in the system:** Shown in the Status list column (badge) and used by the Status filter. Inactive, Pending, or Deleted items are probably not offered for sale or enrollment *(general guidance)*.
- **Example:** Active
- **Tips / common mistakes:** Use Inactive to retire an item. Use Deleted only if you're sure.

### 3.3 Discount Code
- **What it is:** The code customers enter.
- **Type and options:** Text box. Tooltip: "Enter Discount Code".
- **Required?** **Yes** (red *)
- **What to enter:** A code.
- **How it's used in the system:** Shown in the Discount Code list column. Probably entered at online checkout or enrollment *(general guidance)*.
- **Example:** SUMMER25
- **Tips / common mistakes:** Make it easy to type and unique.

### 3.4 Fee Amount (discount amount)
- **What it is:** The discount value. The label says "Fee Amount", but the tooltip says "Enter Discount Amount".
- **Type and options:** Currency ($).
- **Required?** **Yes** (red *)
- **What to enter:** The dollar amount taken off.
- **How it's used in the system:** Shown in the Discount list column.
- **Example:** 25.00
- **Tips / common mistakes:** This is a dollar amount. A percentage option wasn't seen.

### 3.5 Item Is Taxable
- **What it is:** Marks the item as taxable.
- **Type and options:** Checkbox. Ticking it reveals the tax fields below.
- **Required?** No
- **What to enter:** Tick it if sales tax applies.
- **How it's used in the system:** Turns on tax calculation for this item on enrollments and invoices *(general guidance)*.
- **Example:** Ticked for a taxable fee
- **Tips / common mistakes:** Check with your accountant which items are taxable.

### 3.6 State tax (revealed)
- **What it is:** Chooses which state tax rate applies.
- **Type and options:** Dropdown, only shown when Item Is Taxable is ticked. Options seen: AK 0.00 %, AL 0.00 %, AR 5.00 %, CA 0.00 %, CO 55.00 %, DC 1.00 %, HI 0.00 %, IL 0.00 %, MA 0.00 %, MD 0.00 %, NY 10.00 %, OH 0.00 %, ON 0.00 %, WA 6.50 % (the rates configured in this account; they match Account Settings > State Tax).
- **Required?** No (shown only when taxable)
- **What to enter:** Your state's rate.
- **How it's used in the system:** The rates come from Account Settings > State Tax.
- **Example:** IL, 0.00 %
- **Tips / common mistakes:** If your state's rate is missing, update Account Settings first. Note: the CO 55.00 % rate in the captured account looks like test data.

### 3.7 Additional Tax (%) (revealed)
- **What it is:** An extra tax percentage, e.g. a local tax.
- **Type and options:** Text box (%), shown when taxable. Tooltip: "Additional Tax".
- **Required?** No
- **What to enter:** A percentage, or 0.
- **How it's used in the system:** Added to the state rate *(general guidance)*. Related to Account Settings > Additional Tax *(general guidance)*.
- **Example:** 1.5
- **Tips / common mistakes:** —

### 3.8 Total Tax Amount (revealed)
- **What it is:** The calculated tax.
- **Type and options:** Display or calculated field, shown when taxable. Tooltip: "Total Tax Amount".
- **Required?** —
- **What to enter:** Nothing. It's calculated.
- **How it's used in the system:** Price × tax rate (calculation inferred) *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.9 Total Item Price Including Tax (revealed)
- **What it is:** Price plus tax.
- **Type and options:** Display or calculated field. Tooltip: "Total Item Price Including Tax".
- **Required?** —
- **What to enter:** Nothing.
- **How it's used in the system:** The amount the customer pays *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** Check it before saving.

### 3.10 Eligible Service(s)
- **What it is:** The services or packages the discount can be used on.
- **Type and options:** Dual listbox ("Click to select" on the left, "Selected" on the right, ⇄). About 339 items listed.
- **Required?** No
- **What to enter:** Move the items you want to the right.
- **How it's used in the system:** Limits where the code works *(general guidance)*.
- **Example:** (choose relevant items)
- **Tips / common mistakes:** Only the items in the "Selected" (right-hand) box count.

### 3.11 Eligible Class(es)
- **What it is:** The classes the discount can be used on.
- **Type and options:** Dual listbox ("Click to select" on the left, "Selected" on the right, ⇄). About 466 items listed. Tooltip: "Select Classes".
- **Required?** No
- **What to enter:** Move the items you want to the right.
- **How it's used in the system:** Limits the discount to these classes *(general guidance)*.
- **Example:** (choose relevant items)
- **Tips / common mistakes:** Only the items in the "Selected" (right-hand) box count.

### 3.12 Eligible Class Location(s)
- **What it is:** The class locations where the discount can be used.
- **Type and options:** Dual listbox ("Click to select" on the left, "Selected" on the right, ⇄). About 92 items listed. Tooltip: "Select Locations".
- **Required?** No
- **What to enter:** Move the items you want to the right.
- **How it's used in the system:** Limits the discount by location *(general guidance)*. The options come from Locations.
- **Example:** (choose relevant items)
- **Tips / common mistakes:** Only the items in the "Selected" (right-hand) box count.

### 3.13 Expiration
- **What it is:** The discount's expiry date.
- **Type and options:** Date picker (MM/DD/YYYY). Tooltip: "Select Discount Expiry".
- **Required?** **Yes** (red *)
- **What to enter:** The last valid date.
- **How it's used in the system:** The code probably stops working after this date. Highlighted rows in the list may be expired discounts *(general guidance)*.
- **Example:** 12/31/2026
- **Tips / common mistakes:** —

### 3.14 Notes
- **What it is:** Internal notes.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** Notes.
- **How it's used in the system:** Internal.
- **Example:** —
- **Tips / common mistakes:** —

## 4. List columns reference

### 4.1 Columns

#### 4.1.1 Item Name
Discount Name.

#### 4.1.2 Discount
The amount.

#### 4.1.3 Discount Code
The code.

#### 4.1.4 Sub Type
Shows "Discount Product".

#### 4.1.5 Web Purchased Allowed
Icon. **No matching form field.**

#### 4.1.6 Is Enrolled
Icon, probably meaning it's in use *(general guidance)*.

#### 4.1.7 Status
Status.

#### 4.1.8 Action
Edit, Delete.

### 4.2 Row highlighting

#### 4.2.1 Pink/red rows
Some rows are highlighted. **The meaning isn't stated**; they may be expired discounts *(general guidance)*.

**Form buttons:** SAVE, CLOSE

**List toolbar:** Status filter, + Add New, Search, Show, pagination.

## Dependencies and common mistakes
- Expiration is required.
- The amount field is labelled Fee Amount, but it's the discount amount.
- Services (Packages) also have an Eligible Discounts list, so you link packages from that side too.

## Sample customer questions (spoken-style answers)
- **"How do I create a promo code?"** — "Go to Services, then Discounts, and click Add New. Enter a name, code, amount, and expiration date, choose where it applies, and save."
- **"Can I do a percent off?"** — "I've only seen a dollar amount field. Please check with support about percentages."
- **"Why are some discounts pink?"** — "The page doesn't say. They may be expired."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** use the shared screen documented in S05-components-products-settings.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/View on this page.

Full details, option by option: **S07-discounts-settings**.

## Screenshots
- `07-discounts-list.png`: Discounts list
- `07-discounts-add-modal.png`: Add Discount
