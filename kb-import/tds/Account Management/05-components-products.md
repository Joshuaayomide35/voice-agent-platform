pages: components-products
# Services — Components (Products)

**People ask this as:** components, products, add a product, lesson components, items we sell

**Page location:** Account Management > Services > Components (Products)
**Page URL:** https://www.tds.ms/CentralizeAdmin/Quiz/GetServiceManagementPage

**How to get here:** Left menu: Account Management > Services > Components (Products).

![How to get here: Account Management > Services > Components (Products)](/kb-media/NAV-05-components-products.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Account Management > Services > Components (Products)
**URL pattern:** `/CentralizeAdmin/Quiz/GetServiceManagementPage?encID=...&sm=Products_COMPonents&tab=COMPONENT`
**Page heading:** "Service Management"
**Screenshots:** `05-components-list.png`, `05-components-add-modal.png`

> **Known gaps:** The meaning of MTO is not documented. Sub Type options weren't captured. "Hide Classes in Student Portal" and the Duration column have no captured field. The tax field layout comes from the notes, not a screenshot. The form wasn't saved, though a confirmation "Are you sure you want to continue?" exists in the page. The (i) tooltips just repeat the label.

**Page tabs (shared by docs 05–09):** COMPONENTS (PRODUCTS), FEES, DISCOUNTS, MISCELLANEOUS, QUIZ EXAMS, QUIZ REPORT, SERVICES (PACKAGES). Quiz Exams and Quiz Report were not visited. (The sidebar calls the quiz item "Online Quiz / Tests".)

## 1. Purpose and when to use it in onboarding
Components are the basic sellable items (individual lessons, classes, online courses) that you then bundle into Services (Packages).
**Order:** Set up Locations, Staff, and Vehicles first. Then set up **Components**, then Fees, Discounts, and Miscellaneous, then **Services (Packages)**, which combine components. Set up taxes in Account Settings and the payment gateway before you sell online.

## 2. Step-by-step walkthrough
1. Go to Account Management > Services > **Components (Products)**.
2. Click **+ Add New**. The ADD COMPONENT form opens.
3. Enter the Component Name, Item#/Code, Status, and Price (all required).
4. Choose the **Type**, then the **Sub Type** (both required).
5. Tick Item Is Taxable if it applies and pick the state rate.
6. Add the Public Name and Description, the Enrollment Email Content, and set Web and Portal purchase to Yes or No.
7. Click **SAVE**. Use the copy icon in the list to clone a similar item.

## 3. Field-by-field reference — Add Component

### 3.1 Component Name
- **What it is:** The internal name of a sellable component (product), e.g. a lesson block or a course.
- **Type and options:** Text box. Tooltip: "Enter Component Name".
- **Required?** **Yes** (red *)
- **What to enter:** A descriptive internal name.
- **How it's used in the system:** Shown in the Item Name list column. Picked in Services (Packages) > Service Items(Components) *(general guidance)*.
- **Example:** Teen BTW 2-Hour Lesson
- **Tips / common mistakes:** Use a consistent naming pattern, e.g. type plus length.

### 3.2 Item#/Code
- **What it is:** An item number or code.
- **Type and options:** Text box. Tooltip: "Enter Item#/Code".
- **Required?** **Yes** (red *)
- **What to enter:** A unique code.
- **How it's used in the system:** Shown in the Code/Number list column.
- **Example:** BTW-2H
- **Tips / common mistakes:** Keep codes unique.

### 3.3 Public Name
- **What it is:** The name students see.
- **Type and options:** Text box. Tooltip: "Enter Public Name".
- **Required?** No
- **What to enter:** A customer-friendly name.
- **How it's used in the system:** Shown in the Web Name list column. Probably shown in online enrollment and the student portal *(general guidance)*.
- **Example:** 2-Hour Driving Lesson
- **Tips / common mistakes:** Fill it in if the item can be bought online.

### 3.4 Status
- **What it is:** Whether this component is available.
- **Type and options:** Dropdown: Please Select, Active, Deleted, Inactive (shown as "InActive" on some forms), Pending. Tooltip: "Select Status".
- **Required?** **Yes** (red *)
- **What to enter:** Active for anything you're offering now.
- **How it's used in the system:** Shown in the Status list column (badge) and used by the Status filter. Inactive, Pending, or Deleted items are probably not offered for sale or enrollment *(general guidance)*.
- **Example:** Active
- **Tips / common mistakes:** Use Inactive to retire an item. Use Deleted only if you're sure.

### 3.5 Price
- **What it is:** The sale price.
- **Type and options:** Currency text box ($). Tooltip: "Enter Price".
- **Required?** **Yes** (red *)
- **What to enter:** The price in dollars.
- **How it's used in the system:** Shown in the Price list column. Used in tax totals.
- **Example:** 120.00
- **Tips / common mistakes:** Enter just the number, without the $.

### 3.6 MTO Required
- **What it is:** A requirement flag labelled "MTO".
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it only if you know you need it.
- **How it's used in the system:** **Meaning of MTO is not documented.**
- **Example:** —
- **Tips / common mistakes:** Ask support what MTO means for your region.

### 3.7 Item Is Taxable
- **What it is:** Marks the item as taxable.
- **Type and options:** Checkbox. Ticking it reveals the tax fields below.
- **Required?** No
- **What to enter:** Tick it if sales tax applies.
- **How it's used in the system:** Turns on tax calculation for this item on enrollments and invoices *(general guidance)*.
- **Example:** Ticked for a taxable fee
- **Tips / common mistakes:** Check with your accountant which items are taxable.

### 3.8 State tax (revealed)
- **What it is:** Chooses which state tax rate applies.
- **Type and options:** Dropdown, only shown when Item Is Taxable is ticked. Options seen: AK 0.00 %, AL 0.00 %, AR 5.00 %, CA 0.00 %, CO 55.00 %, DC 1.00 %, HI 0.00 %, IL 0.00 %, MA 0.00 %, MD 0.00 %, NY 10.00 %, OH 0.00 %, ON 0.00 %, WA 6.50 % (the rates configured in this account; they match Account Settings > State Tax).
- **Required?** No (shown only when taxable)
- **What to enter:** Your state's rate.
- **How it's used in the system:** The rates come from Account Settings > State Tax.
- **Example:** IL, 0.00 %
- **Tips / common mistakes:** If your state's rate is missing, update Account Settings first. Note: the CO 55.00 % rate in the captured account looks like test data.

### 3.9 Additional Tax (%) (revealed)
- **What it is:** An extra tax percentage, e.g. a local tax.
- **Type and options:** Text box (%), shown when taxable. Tooltip: "Additional Tax".
- **Required?** No
- **What to enter:** A percentage, or 0.
- **How it's used in the system:** Added to the state rate *(general guidance)*. Related to Account Settings > Additional Tax *(general guidance)*.
- **Example:** 1.5
- **Tips / common mistakes:** —

### 3.10 Total Tax Amount (revealed)
- **What it is:** The calculated tax.
- **Type and options:** Display or calculated field, shown when taxable. Tooltip: "Total Tax Amount".
- **Required?** —
- **What to enter:** Nothing. It's calculated.
- **How it's used in the system:** Price × tax rate (calculation inferred) *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.11 Total Item Price Including Tax (revealed)
- **What it is:** Price plus tax.
- **Type and options:** Display or calculated field. Tooltip: "Total Item Price Including Tax".
- **Required?** —
- **What to enter:** Nothing.
- **How it's used in the system:** The amount the customer pays *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** Check it before saving.

### 3.12 Public Description
- **What it is:** A description customers see.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** A short sales description.
- **How it's used in the system:** Shown online or in the portal *(general guidance)*.
- **Example:** "One 2-hour behind-the-wheel lesson."
- **Tips / common mistakes:** —

### 3.13 Enrollment Email Content
- **What it is:** Text added to the enrollment email for this item.
- **Type and options:** Rich-text editor (style, bold, underline, clear, font, colour, lists, align, table, link, picture, HR, fullscreen, code view, help).
- **Required?** No
- **What to enter:** A message for buyers.
- **How it's used in the system:** Probably added to the registration or enrollment email *(general guidance)*. Compare the Services (Packages) tooltip for Enrollment Email Content2.
- **Example:** "Bring your permit to your first lesson."
- **Tips / common mistakes:** —

### 3.14 Allow Web Purchase
- **What it is:** Whether it can be bought on the public web or online enrollment.
- **Type and options:** Radio: Yes / No.
- **Required?** No
- **What to enter:** Yes to sell it online.
- **How it's used in the system:** Shown as a ✓/✗ icon in the Web Purchase list column.
- **Example:** Yes
- **Tips / common mistakes:** You also need a payment gateway set up (see doc 12).

### 3.15 Allow Portal Purchase
- **What it is:** Whether students can buy it in the student portal.
- **Type and options:** Radio: Yes / No.
- **Required?** No
- **What to enter:** Yes or No.
- **How it's used in the system:** Controls whether it appears for purchase in the portal *(general guidance)*.
- **Example:** Yes
- **Tips / common mistakes:** —

### 3.16 Notes
- **What it is:** Internal notes.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** Notes.
- **How it's used in the system:** Internal only *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.17 Type
- **What it is:** The service category.
- **Type and options:** Dropdown: Please Select, BTW, CR, Web Based. Tooltip: "Select Type".
- **Required?** **Yes** (red *)
- **What to enter:** BTW = behind-the-wheel, CR = classroom, Web Based = online.
- **How it's used in the system:** Shown in the Type of Service list column. Decides which Sub Types are offered. Probably decides how the item is scheduled (driving lessons vs classes) *(general guidance)*.
- **Example:** BTW
- **Tips / common mistakes:** Choose Type first, because Sub Type depends on it.

### 3.18 Sub Type
- **What it is:** The sub-category.
- **Type and options:** Dropdown that depends on Type and stays empty until you pick a Type. Options weren't captured; values seen in the list include Adult BTW, Adult CR, D2L. Tooltip: "Select Sub Type".
- **Required?** **Yes** (red *)
- **What to enter:** The matching sub-type.
- **How it's used in the system:** Shown in the Sub Type list column.
- **Example:** Adult BTW
- **Tips / common mistakes:** —

### 3.19 Hide Classes in Student Portal
- **What it is:** A setting that appears for certain types (only its tooltip was seen).
- **Type and options:** Not captured (it appears conditionally).
- **Required?** Unknown
- **What to enter:** —
- **How it's used in the system:** **Not captured.** The name suggests it hides class listings in the portal *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** Gap.

## 4. List columns reference

### 4.1 Columns

#### 4.1.1 Item Name
Component Name.

#### 4.1.2 Web Purchase
✓/✗ from Allow Web Purchase.

#### 4.1.3 Code/Number
Item#/Code.

#### 4.1.4 Web Name
Public Name.

#### 4.1.5 Price
Price.

#### 4.1.6 Type of Service
Type.

#### 4.1.7 Sub Type
Sub Type.

#### 4.1.8 Status
Status badge.

#### 4.1.9 Duration
Duration. **No matching field was seen in the Add Component form.**

#### 4.1.10 Action
Edit (pencil), Delete (red trash), Copy/clone.

**Form buttons:** SAVE, CLOSE

**List toolbar:** Status filter, + Add New, Search, Show (10/25/50/100, 25 by default), pagination.

## Dependencies and common mistakes
- You have to pick Type before Sub Type will fill in.
- Set up taxes in Account Settings first.
- Allowing web purchase without a payment gateway set up won't let anyone pay *(general guidance)*.
- Use the copy icon to make variations quickly.

## Sample customer questions (spoken-style answers)
- **"What's a component?"** — "It's one sellable item, like a single lesson or a class. You combine components into packages."
- **"Why is Sub Type empty?"** — "Choose the Type first, either BTW, CR, or Web Based. Then the sub types appear."
- **"How do I sell it online?"** — "Set Allow Web Purchase to Yes, and make sure your payment gateway is connected."
- **"What is MTO Required?"** — "I don't have a definition for MTO. Please check with support."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** show or hide fields, make them read-only or required, and choose list columns.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/View on this page.

Full details, option by option: **S05-components-products-settings**.

## Screenshots
- `05-components-list.png`: Components list
- `05-components-add-modal.png`: Add Component
