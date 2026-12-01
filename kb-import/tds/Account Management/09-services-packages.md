pages: services-packages, /CentralizeAdmin/Packages/AddUpdatePackage
# Services — Services (Packages)

**People ask this as:** create a package, services, driving lesson package, course packages, pricing packages

**Page location:** Account Management > Services > Services (Packages)
**Page URL:** https://www.tds.ms/CentralizeAdmin/Quiz/GetServiceManagementPage

**How to get here:** Left menu: Account Management > Services > Services (Packages).

![How to get here: Account Management > Services > Services (Packages)](/kb-media/NAV-09-services-packages.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Account Management > Services > Services (Packages). Add New opens a full page.
**URL pattern:** `/CentralizeAdmin/Packages/AddUpdatePackage?encID=...&sm=services (list: tab=PACKAGES)`
**Page heading:** "Services (Packages) Management" > "ADD SERVICES (PACKAGES)"
**Screenshots:** `09-services-packages-list.png`, `09-services-packages-add-form-top.png`, `09-services-packages-add-form-scroll1.webp`, `09-services-packages-add-form-scroll2.webp`, `09-services-packages-add-form-bottom.webp`

> **Known gaps:** Some (i) tooltips weren't read. The meanings of COC, TPR (inferred: Training Provider Registry), and Alternative Service Name aren't confirmed. The exact units for the age and deadline selects weren't captured. Where Product Categories are created isn't documented. The expanded row content wasn't documented. Not saved.

**Page tabs (shared by docs 05–09):** COMPONENTS (PRODUCTS), FEES, DISCOUNTS, MISCELLANEOUS, QUIZ EXAMS, QUIZ REPORT, SERVICES (PACKAGES). Quiz Exams and Quiz Report were not visited. (The sidebar calls the quiz item "Online Quiz / Tests".)

## 1. Purpose and when to use it in onboarding
Services (Packages) are what students actually enroll in and buy. A package bundles components, pricing, eligibility, locations, add-ons, discounts, and enrollment emails and contracts.
**Order:** Set up Locations, then Components, then **Packages**. Fees and Discounts link to packages. Set up the payment gateway before you turn on web purchase.

## 2. Step-by-step walkthrough
1. Go to Account Management > Services > **Services (Packages)**.
2. Click **+ Add New**. A full page opens (the BACK button returns you to the list).
3. Enter the Service Name, Code, and Status.
4. Move the components into Service Items.
5. Set the price, taxable, and web and portal purchase options.
6. If it's a CDL package, set the CDL fields and TPR.
7. Add the web name and description. If needed, set Service Criteria to Yes for age limits and a deadline.
8. Fill in **Enrollment Email Content2*** and **Service Notes***.
9. Move locations into **Assign Locations***, and add add-ons and eligible discounts.
10. Choose the OE contract.
11. Click **Save** at the bottom.

## 3. Field-by-field reference — left column

### 3.1 Service Name
- **What it is:** The package or service name.
- **Type and options:** Text box with an (i) icon.
- **Required?** **Yes** (red *)
- **What to enter:** A clear name.
- **How it's used in the system:** Shown in the Service Name list column (expandable +).
- **Example:** Teen Complete Package (30 CR + 6 BTW)
- **Tips / common mistakes:** —

### 3.2 Service Code
- **What it is:** The package code.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** A unique code.
- **How it's used in the system:** Shown in the Code1 list column.
- **Example:** TEEN-FULL
- **Tips / common mistakes:** —

### 3.3 Service Status
- **What it is:** Availability.
- **Type and options:** Dropdown: Please Select, Active, Deleted, Inactive (shown as "InActive" on some forms), Pending.
- **Required?** **Yes** (red *)
- **What to enter:** Active.
- **How it's used in the system:** Probably controls whether it's offered for enrollment *(general guidance)*.
- **Example:** Active
- **Tips / common mistakes:** —

### 3.4 Service Items(Components)
- **What it is:** The components bundled in this package.
- **Type and options:** Dual listbox (CLICK TO SELECT on the left, SELECTED on the right, ⇄). Source: Components (Products) (doc 05).
- **Required?** No
- **What to enter:** Move the items you want to the right.
- **How it's used in the system:** Defines what the student gets: the lessons, classes, or online modules *(general guidance)*.
- **Example:** (choose items)
- **Tips / common mistakes:** Create the components first.

### 3.5 Service Taxable
- **What it is:** Marks the package as taxable.
- **Type and options:** Checkbox with an (i) icon.
- **Required?** No
- **What to enter:** Tick it if tax applies.
- **How it's used in the system:** Tax calculation *(general guidance)*; see Account Settings > State Tax.
- **Example:** —
- **Tips / common mistakes:** —

### 3.6 Service Price
- **What it is:** The package price.
- **Type and options:** Currency ($).
- **Required?** No
- **What to enter:** The price.
- **How it's used in the system:** The price shown and charged at enrollment *(general guidance)*.
- **Example:** 499.00
- **Tips / common mistakes:** It isn't marked required, but you'll almost always fill it in *(general guidance)*.

### 3.7 Allow Web Purchase
- **What it is:** Whether it can be bought online.
- **Type and options:** Radio: Yes / No.
- **Required?** No
- **What to enter:** Yes or No.
- **How it's used in the system:** Lets students buy it through online enrollment *(general guidance)*.
- **Example:** Yes
- **Tips / common mistakes:** You also need a payment gateway.

### 3.8 Allow Portal Purchase
- **What it is:** Whether it can be bought in the student portal.
- **Type and options:** Radio: Yes / No.
- **Required?** No
- **What to enter:** Yes or No.
- **How it's used in the system:** Portal purchase *(general guidance)*.
- **Example:** Yes
- **Tips / common mistakes:** —

### 3.9 Discount Price
- **What it is:** A discounted price.
- **Type and options:** Currency ($).
- **Required?** No
- **What to enter:** The sale price, if any.
- **How it's used in the system:** Probably shown or charged instead of the Service Price *(general guidance)*.
- **Example:** 449.00
- **Tips / common mistakes:** —

### 3.10 BTW Cost/Hr
- **What it is:** Behind-the-wheel cost per hour.
- **Type and options:** Currency ($).
- **Required?** No
- **What to enter:** The hourly rate.
- **How it's used in the system:** Possibly used for extra hours, pricing breakdowns, or reports *(general guidance)*.
- **Example:** 60.00
- **Tips / common mistakes:** —

### 3.11 Bypass Class Selection
- **What it is:** Skips choosing a class during enrollment.
- **Type and options:** Radio: Yes / No.
- **Required?** No
- **What to enter:** Yes or No.
- **How it's used in the system:** With Yes, students probably enroll without picking a class session *(general guidance)*.
- **Example:** No
- **Tips / common mistakes:** —

### 3.12 TPR Required
- **What it is:** A Training Provider Registry requirement flag.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it for CDL packages that need TPR reporting.
- **How it's used in the system:** Related to the Training Provider Registry tile in Marketplace *(general guidance)*.
- **Example:** Ticked for CDL
- **Tips / common mistakes:** —

### 3.13 CDL Road Training
- **What it is:** Marks the package as CDL road (behind-the-wheel) training.
- **Type and options:** Radio: Yes / No.
- **Required?** No
- **What to enter:** Yes or No.
- **How it's used in the system:** CDL program classification *(general guidance)*.
- **Example:** No
- **Tips / common mistakes:** —

### 3.14 CDL Classroom
- **What it is:** Marks the package as CDL classroom (theory) training.
- **Type and options:** Radio: Yes / No.
- **Required?** No
- **What to enter:** Yes or No.
- **How it's used in the system:** CDL classification *(general guidance)*.
- **Example:** No
- **Tips / common mistakes:** —

### 3.15 CDL Program Type (New/Upgrade)
- **What it is:** CDL program type.
- **Type and options:** Dropdown: Please Select, New, Upgrade.
- **Required?** No
- **What to enter:** New for a first CDL, Upgrade for a class upgrade.
- **How it's used in the system:** CDL or TPR reporting *(general guidance)*.
- **Example:** New
- **Tips / common mistakes:** —

### 3.16 CDL Endorsement
- **What it is:** CDL endorsements covered.
- **Type and options:** Dual listbox: A, B, C, P, S, H.
- **Required?** No
- **What to enter:** Move the relevant classes or endorsements to the right.
- **How it's used in the system:** CDL or TPR reporting *(general guidance)*.
- **Example:** A
- **Tips / common mistakes:** —

### 3.17 Web Name
- **What it is:** The public name.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** A customer-friendly name.
- **How it's used in the system:** Shown in online enrollment *(general guidance)*.
- **Example:** Teen Complete Package
- **Tips / common mistakes:** —

### 3.18 Web Description
- **What it is:** The public description.
- **Type and options:** Rich-text editor (style, bold, italic, underline, clear, font family Open Sans, size 13, colour, lists, align, table, link, picture, HR, fullscreen, code view, help).
- **Required?** No
- **What to enter:** A sales description.
- **How it's used in the system:** Shown online *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.19 Online Cost Per Module
- **What it is:** Price per online module.
- **Type and options:** Currency ($).
- **Required?** No
- **What to enter:** The amount.
- **How it's used in the system:** For web-based courses *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.20 Service Criteria
- **What it is:** Turns on enrollment criteria.
- **Type and options:** Radio: Yes / No.
- **Required?** No
- **What to enter:** Yes or No.
- **How it's used in the system:** When Yes, it reveals Min Age, Max Age, and Completion Deadline.
- **Example:** No
- **Tips / common mistakes:** —

### 3.21 Min Age To Enroll (revealed)
- **What it is:** The minimum age.
- **Type and options:** Shown when Service Criteria is Yes. Tooltip: "Min Age on Date of Enrollment". Unit selects were seen; exact units not captured.
- **Required?** No
- **What to enter:** The minimum age.
- **How it's used in the system:** Probably blocks students who are too young at enrollment *(general guidance)*.
- **Example:** 15
- **Tips / common mistakes:** —

### 3.22 Max Age To Enroll (revealed)
- **What it is:** The maximum age.
- **Type and options:** Tooltip: "Max Age on Date of Enrollment".
- **Required?** No
- **What to enter:** The maximum age.
- **How it's used in the system:** Eligibility *(general guidance)*.
- **Example:** 18
- **Tips / common mistakes:** —

### 3.23 Completion Deadline (revealed)
- **What it is:** How long the student has to complete.
- **Type and options:** Value plus unit selects (e.g. Months 0–11, plus other units). Tooltip: "Completion Deadline".
- **Required?** No
- **What to enter:** A duration.
- **How it's used in the system:** Probably sets an expiry for finishing the package *(general guidance)*.
- **Example:** 12 months
- **Tips / common mistakes:** —

### 3.24 Enrollment Email Content
- **What it is:** Text for the enrollment email.
- **Type and options:** Rich-text editor (style, bold, italic, underline, clear, font family Open Sans, size 13, colour, lists, align, table, link, picture, HR, fullscreen, code view, help). (i) icon.
- **Required?** No
- **What to enter:** A message.
- **How it's used in the system:** See Enrollment Email Content2.
- **Example:** —
- **Tips / common mistakes:** —

### 3.25 COC Required
- **What it is:** A Certificate of Completion requirement flag (expansion inferred).
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it if a completion certificate is needed.
- **How it's used in the system:** **The meaning of COC is inferred** *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** Confirm with support.

### 3.26 Product Category
- **What it is:** A category for the package.
- **Type and options:** Dropdown: Please Select plus the categories configured in the account (the captured ones were test values).
- **Required?** No
- **What to enter:** A category.
- **How it's used in the system:** Grouping in the portal, enrollment, or reports *(general guidance)*. Where categories are created isn't documented.
- **Example:** —
- **Tips / common mistakes:** —

### 3.27 Alternative Service Name
- **What it is:** A linked alternative service.
- **Type and options:** Dropdown: Please Select plus existing services (test values captured).
- **Required?** No
- **What to enter:** An alternative, if any.
- **How it's used in the system:** **Purpose not documented.**
- **Example:** —
- **Tips / common mistakes:** —

## 4. Field-by-field reference — right column

### 4.1 Enrollment Email Content2
- **What it is:** A second block of enrollment-email content.
- **Type and options:** Rich-text editor (style, bold, italic, underline, clear, font family Open Sans, size 13, colour, lists, align, table, link, picture, HR, fullscreen, code view, help).
- **Required?** **Yes** (red *)
- **What to enter:** The registration email text for this package.
- **How it's used in the system:** Tooltip: "Text entered into the Enrollment Email Content can appear on the Registration Email of new students enrolling into this specific service/package, whether the student enrolls online or is enrolled by staff internally via the admin portal." Also: it can be used as a dynamic field in email templates by selecting 'EmailContent2'.
- **Example:** "Welcome! Your first class starts…"
- **Tips / common mistakes:** It's required, so add at least a short message.

### 4.2 Additional Info 1
- **What it is:** Extra information block.
- **Type and options:** Rich-text editor (style, bold, italic, underline, clear, font family Open Sans, size 13, colour, lists, align, table, link, picture, HR, fullscreen, code view, help).
- **Required?** No
- **What to enter:** Extra info.
- **How it's used in the system:** Possibly shown to students or used in templates *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.3 Additional Info 2
- **What it is:** A second extra information block.
- **Type and options:** Rich-text editor (style, bold, italic, underline, clear, font family Open Sans, size 13, colour, lists, align, table, link, picture, HR, fullscreen, code view, help).
- **Required?** No
- **What to enter:** Extra info.
- **How it's used in the system:** Same as Additional Info 1 *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.4 Assign Locations
- **What it is:** The locations that offer this package.
- **Type and options:** Dual listbox (CLICK TO SELECT on the left, SELECTED on the right, ⇄). Source: Locations.
- **Required?** **Yes** (red *)
- **What to enter:** Move the items you want to the right.
- **How it's used in the system:** Limits enrollment to these locations *(general guidance)*.
- **Example:** (choose items)
- **Tips / common mistakes:** Only items in the Selected box count.

### 4.5 Add-On Services
- **What it is:** Optional extra services offered with this package.
- **Type and options:** Dual listbox (CLICK TO SELECT on the left, SELECTED on the right, ⇄). Source: Services.
- **Required?** No
- **What to enter:** Move the items you want to the right.
- **How it's used in the system:** Offered as upsells at enrollment *(general guidance)*.
- **Example:** (choose items)
- **Tips / common mistakes:** Only items in the Selected box count.

### 4.6 Add-On Service Auto Selection
- **What it is:** Add-ons that are pre-selected automatically.
- **Type and options:** Dual listbox (CLICK TO SELECT on the left, SELECTED on the right, ⇄). Source: Services.
- **Required?** No
- **What to enter:** Move the items you want to the right.
- **How it's used in the system:** Automatically added at enrollment *(general guidance)*.
- **Example:** (choose items)
- **Tips / common mistakes:** Only items in the Selected box count.

### 4.7 Eligible Discounts
- **What it is:** Discounts that can be used on this package.
- **Type and options:** Dual listbox (CLICK TO SELECT on the left, SELECTED on the right, ⇄). Source: Discounts (doc 07).
- **Required?** No
- **What to enter:** Move the items you want to the right.
- **How it's used in the system:** Limits which promo codes work here *(general guidance)*.
- **Example:** (choose items)
- **Tips / common mistakes:** Only items in the Selected box count.

### 4.8 Associate Contract From OE
- **What it is:** The contract or document from Online Enrollment (OE) linked to this package.
- **Type and options:** Dropdown: Please Select, No Contract Needed, Teen, Adult, Knowledge Test(KT), Road Test(RT), Upload Documents, OE 5, OE 6.
- **Required?** No
- **What to enter:** The matching contract.
- **How it's used in the system:** Probably shown to the student to sign during online enrollment *(general guidance)*.
- **Example:** Teen
- **Tips / common mistakes:** —

### 4.9 Service Notes
- **What it is:** Internal notes about the package.
- **Type and options:** Rich-text editor (style, bold, italic, underline, clear, font family Open Sans, size 13, colour, lists, align, table, link, picture, HR, fullscreen, code view, help). (i) icon.
- **Required?** **Yes** (red *)
- **What to enter:** Notes.
- **How it's used in the system:** Internal *(general guidance)*.
- **Example:** Includes 30 hrs CR
- **Tips / common mistakes:** It's required.

## 5. List columns reference

### 5.1 Columns

#### 5.1.1 Service Name
Expandable (+) to show details.

#### 5.1.2 Code1
Service Code.

#### 5.1.3 Action
Edit, Delete, Copy.

**Buttons:** BACK (top), Save (bottom).
**List toolbar:** Status filter, + Add New, Search, Show (25), pagination.

## Dependencies and common mistakes
- Required fields: Service Name, Service Code, Service Status, Enrollment Email Content2, Assign Locations, Service Notes. The last three are easy to miss.
- Create the components and locations first.
- Use Copy in the list to clone a similar package.

## Sample customer questions (spoken-style answers)
- **"How do I create a package?"** — "Go to Services, then Services Packages, and click Add New. Name it, add components, set the price and locations, write the enrollment email text and notes, then save."
- **"Where do I set age limits?"** — "Set Service Criteria to Yes. Then you can enter the minimum and maximum age and a completion deadline."
- **"What does Enrollment Email Content2 do?"** — "That text can appear on the registration email for students who enroll in this package, whether they enroll online or staff enroll them."
- **"How do I sell a package online?"** — "Set Allow Web Purchase to Yes, assign locations, and make sure your payment gateway is connected."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** use the shared screen documented in S05-components-products-settings.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/Read All/Read Own/View on this page.

Full details, option by option: **S09-services-packages-settings**.

## Screenshots
- `09-services-packages-list.png`: Packages list
- `09-services-packages-add-form-top.png`: Add form top
- `09-services-packages-add-form-scroll1.webp`: Add form, part 2
- `09-services-packages-add-form-scroll2.webp`: Add form, part 3
- `09-services-packages-add-form-bottom.webp`: Add form bottom
