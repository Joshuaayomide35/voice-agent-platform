pages: miscellaneous
# Services — Miscellaneous

**People ask this as:** miscellaneous items, misc charges, other services, add miscellaneous item

**Page location:** Account Management > Services > Miscellaneous
**Page URL:** https://www.tds.ms/CentralizeAdmin/Quiz/GetServiceManagementPage

**How to get here:** Left menu: Account Management > Services > Miscellaneous.

![How to get here: Account Management > Services > Miscellaneous](/kb-media/NAV-08-miscellaneous.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Account Management > Services > Miscellaneous
**URL pattern:** `/CentralizeAdmin/Quiz/GetServiceManagementPage?encID=...&tab=MISCELLANEOUS`
**Page heading:** "Service Management"
**Screenshots:** `08-miscellaneous-list.png`, `08-miscellaneous-add-modal.png`

> **Known gaps:** How miscellaneous items are sold (point of sale, portal, invoice) isn't documented. The purpose of the iReferal type isn't documented. The form has no web/portal purchase flags. Not saved.

**Page tabs (shared by docs 05–09):** COMPONENTS (PRODUCTS), FEES, DISCOUNTS, MISCELLANEOUS, QUIZ EXAMS, QUIZ REPORT, SERVICES (PACKAGES). Quiz Exams and Quiz Report were not visited. (The sidebar calls the quiz item "Online Quiz / Tests".)

## 1. Purpose and when to use it in onboarding
Miscellaneous items are things you sell that aren't lessons, such as books, apparel, CDs and DVDs, and other goods.
**Order:** Any time after Account Settings taxes are set up.

## 2. Step-by-step walkthrough
1. Go to Account Management > Services > **Miscellaneous**.
2. Click **+ Add New**.
3. Enter the Name, Type, Status, and Price.
4. Set taxable if it applies.
5. Click **SAVE**.

## 3. Field-by-field reference — Add Miscellaneous

### 3.1 Name
- **What it is:** The item's name.
- **Type and options:** Text box. Tooltip: "Enter Miscellaneous Name".
- **Required?** **Yes** (red *)
- **What to enter:** A name.
- **How it's used in the system:** Shown in the Item Name list column.
- **Example:** Driver's Handbook
- **Tips / common mistakes:** —

### 3.2 Type
- **What it is:** The kind of item.
- **Type and options:** Dropdown: Please Select, Apparel, Book, CD, DVD, iReferal, Other.
- **Required?** **Yes** (red *)
- **What to enter:** The category.
- **How it's used in the system:** Shown in the Sub Type list column *(general guidance)*.
- **Example:** Book
- **Tips / common mistakes:** "iReferal" is spelled that way on screen. Its purpose isn't documented.

### 3.3 Status
- **What it is:** Whether this item is available.
- **Type and options:** Dropdown: Please Select, Active, Deleted, Inactive (shown as "InActive" on some forms), Pending. Tooltip: "Select Status".
- **Required?** **Yes** (red *)
- **What to enter:** Active for anything you're offering now.
- **How it's used in the system:** Shown in the Status list column (badge) and used by the Status filter. Inactive, Pending, or Deleted items are probably not offered for sale or enrollment *(general guidance)*.
- **Example:** Active
- **Tips / common mistakes:** Use Inactive to retire an item. Use Deleted only if you're sure.

### 3.4 Price
- **What it is:** The sale price.
- **Type and options:** Currency ($).
- **Required?** **Yes** (red *)
- **What to enter:** Dollars.
- **How it's used in the system:** Shown in the Price list column.
- **Example:** 15.00
- **Tips / common mistakes:** —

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

### 3.7 Total Tax Amount (revealed)
- **What it is:** The calculated tax.
- **Type and options:** Display or calculated field, shown when taxable. Tooltip: "Total Tax Amount".
- **Required?** —
- **What to enter:** Nothing. It's calculated.
- **How it's used in the system:** Price × tax rate (calculation inferred) *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.8 Total Item Price Including Tax (revealed)
- **What it is:** Price plus tax.
- **Type and options:** Display or calculated field. Tooltip: "Total Item Price Including Tax".
- **Required?** —
- **What to enter:** Nothing.
- **How it's used in the system:** The amount the customer pays *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** Check it before saving.

## 4. List columns reference

### 4.1 Columns

#### 4.1.1 Item Name
Name.

#### 4.1.2 Sub Type
Probably the Type *(general guidance)*.

#### 4.1.3 Price
Price.

#### 4.1.4 Status
Status.

#### 4.1.5 Action
Edit, Delete.

**Form buttons:** SAVE, CLOSE

**List toolbar:** Status filter, + Add New, Search, Show (25), pagination.

## Sample customer questions (spoken-style answers)
- **"Where do I add a handbook I sell?"** — "Go to Services, then Miscellaneous, and click Add New. Choose the type Book, enter a price, and save."
- **"What types are there?"** — "Apparel, Book, CD, DVD, iReferal, and Other."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** use the shared screen documented in S05-components-products-settings.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/View on this page.

Full details, option by option: **S08-miscellaneous-settings**.

## Screenshots
- `08-miscellaneous-list.png`: Miscellaneous list
- `08-miscellaneous-add-modal.png`: Add Miscellaneous
