pages: fees
# Services — Fees

**People ask this as:** add a fee, late fee, cancellation fee, extra charges, set up fees

**Page location:** Account Management > Services > Fees
**Page URL:** https://www.tds.ms/CentralizeAdmin/Quiz/GetServiceManagementPage

**How to get here:** Left menu: Account Management > Services > Fees.

![How to get here: Account Management > Services > Fees](/kb-media/NAV-06-fees.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Account Management > Services > Fees
**URL pattern:** `/CentralizeAdmin/Quiz/GetServiceManagementPage?encID=...&tab=FEES`
**Page heading:** "Service Management"
**Screenshots:** `06-fees-list.png`, `06-fees-add-modal.png`

> **Known gaps:** The Sub Type, Item Code, Web Purchased Allowed, and Is Enrolled columns have no matching field in the form. How fees get charged (automatically or by hand) is not documented. The tax-field layout comes from the notes. Not saved.

**Page tabs (shared by docs 05–09):** COMPONENTS (PRODUCTS), FEES, DISCOUNTS, MISCELLANEOUS, QUIZ EXAMS, QUIZ REPORT, SERVICES (PACKAGES). Quiz Exams and Quiz Report were not visited. (The sidebar calls the quiz item "Online Quiz / Tests".)

## 1. Purpose and when to use it in onboarding
Fees are extra charges, such as admin, late, or test fees, linked to services or packages.
**Order:** After you've created your Services (Packages), because Apply to Service lists packages. You can also create fees early and edit them later.

## 2. Step-by-step walkthrough
1. Go to Account Management > Services > **Fees**.
2. Click **+ Add New**.
3. Enter the Fees Name, Status, and Fee Amount.
4. Set taxable if it applies.
5. Move the services this fee applies to into **Selected**.
6. Click **SAVE**.

## 3. Field-by-field reference — Add Fee

### 3.1 Fees Name
- **What it is:** The fee's name.
- **Type and options:** Text box. Tooltip: "Enter Fee Name".
- **Required?** **Yes** (red *)
- **What to enter:** A clear name.
- **How it's used in the system:** Shown in the Item Name list column.
- **Example:** Late Cancellation Fee
- **Tips / common mistakes:** —

### 3.2 Status
- **What it is:** Whether this fee is available.
- **Type and options:** Dropdown: Please Select, Active, Deleted, Inactive (shown as "InActive" on some forms), Pending. Tooltip: "Select Status".
- **Required?** **Yes** (red *)
- **What to enter:** Active for anything you're offering now.
- **How it's used in the system:** Shown in the Status list column (badge) and used by the Status filter. Inactive, Pending, or Deleted items are probably not offered for sale or enrollment *(general guidance)*.
- **Example:** Active
- **Tips / common mistakes:** Use Inactive to retire an item. Use Deleted only if you're sure.

### 3.3 Fee Amount
- **What it is:** The amount of the fee.
- **Type and options:** Currency ($). Tooltip: "Enter Fee Amount".
- **Required?** **Yes** (red *)
- **What to enter:** Dollars.
- **How it's used in the system:** Shown in the Price list column.
- **Example:** 50.00
- **Tips / common mistakes:** —

### 3.4 Item Is Taxable
- **What it is:** Marks the item as taxable.
- **Type and options:** Checkbox. Ticking it reveals the tax fields below.
- **Required?** No
- **What to enter:** Tick it if sales tax applies.
- **How it's used in the system:** Turns on tax calculation for this item on enrollments and invoices *(general guidance)*.
- **Example:** Ticked for a taxable fee
- **Tips / common mistakes:** Check with your accountant which items are taxable.

### 3.5 State tax (revealed)
- **What it is:** Chooses which state tax rate applies.
- **Type and options:** Dropdown, only shown when Item Is Taxable is ticked. Options seen: AK 0.00 %, AL 0.00 %, AR 5.00 %, CA 0.00 %, CO 55.00 %, DC 1.00 %, HI 0.00 %, IL 0.00 %, MA 0.00 %, MD 0.00 %, NY 10.00 %, OH 0.00 %, ON 0.00 %, WA 6.50 % (the rates configured in this account; they match Account Settings > State Tax).
- **Required?** No (shown only when taxable)
- **What to enter:** Your state's rate.
- **How it's used in the system:** The rates come from Account Settings > State Tax.
- **Example:** IL, 0.00 %
- **Tips / common mistakes:** If your state's rate is missing, update Account Settings first. Note: the CO 55.00 % rate in the captured account looks like test data.

### 3.6 Total Tax Amount (revealed)
- **What it is:** The calculated tax.
- **Type and options:** Display or calculated field, shown when taxable. Tooltip: "Total Tax Amount".
- **Required?** —
- **What to enter:** Nothing. It's calculated.
- **How it's used in the system:** Price × tax rate (calculation inferred) *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.7 Total Item Price Including Tax (revealed)
- **What it is:** Price plus tax.
- **Type and options:** Display or calculated field. Tooltip: "Total Item Price Including Tax".
- **Required?** —
- **What to enter:** Nothing.
- **How it's used in the system:** The amount the customer pays *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** Check it before saving.

### 3.8 Apply to Service
- **What it is:** The services or packages this fee applies to.
- **Type and options:** Dual listbox ("Click to select" on the left, "Selected" on the right, ⇄). About 339 services/packages were listed in the captured account.
- **Required?** **Yes** (red *)
- **What to enter:** Move the items you want to the right.
- **How it's used in the system:** Probably added to, or available on, enrollments in the selected services *(general guidance)*. Required (*).
- **Example:** Teen Full Package
- **Tips / common mistakes:** Create the packages first, or come back and edit the fee later.

### 3.9 Notes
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
Fees Name.

#### 4.1.2 Price
Fee Amount.

#### 4.1.3 Sub Type
Sub type. **No matching field in the Add Fee form**; probably set automatically *(general guidance)*.

#### 4.1.4 Status
Status.

#### 4.1.5 Item Code
Item code. **No matching field in the form.**

#### 4.1.6 Web Purchased Allowed
Icon. **No matching field in the form.**

#### 4.1.7 Is Enrolled
Icon, probably meaning it's already used on an enrollment *(general guidance)*.

#### 4.1.8 Action
Edit, Delete.

**Form buttons:** SAVE, CLOSE

**List toolbar:** Status filter, + Add New, Search, Show (10/25/50/100), pagination.

## Dependencies and common mistakes
- Apply to Service is required, so you need packages first.
- The Fee Amount must be a plain number.

## Sample customer questions (spoken-style answers)
- **"How do I add a registration fee?"** — "Go to Services, then Fees, and click Add New. Enter a name, status, and amount, choose the services it applies to, and save."
- **"Can a fee be taxed?"** — "Yes. Tick Item Is Taxable and pick the state rate."





## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** use the shared screen documented in S05-components-products-settings.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/View on this page.

Full details, option by option: **S06-fees-settings**.

## Screenshots
- `06-fees-list.png`: Fees list
- `06-fees-add-modal.png`: Add Fee
