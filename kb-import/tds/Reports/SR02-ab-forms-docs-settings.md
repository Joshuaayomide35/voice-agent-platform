pages: ab-forms-docs
# AB Forms/Docs (Alberta Certificate Management) — page settings (gear)

**Settings for:** doc — (report page; no separate KB doc)

**Page location:** Report Center > AB Forms/Docs

**Page URL:** not in page-urls.md; open from the Report Center menu.

*(Capture reference: gear-settings notes, page R02.)*

## 1. How to get here

1. Open the page: **Report Center > AB Forms/Docs**.
2. Click the blue **gear** icon at the **top right** of the page header, just right of the **LEARN MORE** button.
3. A small dropdown opens with: **Page Settings, User Rights**.
   - **Page Settings** opens the settings screen in a **new browser tab**.
   - **User Rights** opens a **USER RIGHTS** pop-up with SAVE and CLOSE buttons.

Nothing was saved or changed when these settings were captured.

## 2. Page Settings

Opens **ABForms Settings ("Core: ABForms Certificate Page Filter Setting(s)")** (`/CentralizeAdmin/ABFormsReport/ABFormsReportPageSettings`).

### 2.1 BTW Eligible Products (New Driver Training)
- **What it is:** Products that count toward behind-the-wheel eligibility for Alberta certificates.
- **Type and options:** Dual-list picker (selected / available), with an (i) tooltip.
- **Current value in the test account:** Not recorded.
- **What it changes on the page:** Only students with these products are counted as BTW-eligible.
- **When a school would want it:** Add every BTW product you sell.
- **Example:** —
- **Tips:** —

### 2.2 Min# of Hours for BTW Eligibility
- **What it is:** Minimum BTW hours before a student is eligible.
- **Type and options:** Text.
- **Current value in the test account:** 1.
- **What it changes on the page:** Students below this aren't eligible.
- **When a school would want it:** Set it to your program's requirement.
- **Example:** —
- **Tips:** —

### 2.3 Maximum Allowed Additional Exam For Online Classroom (New Driver Training)
- **What it is:** How many extra exam attempts online students get.
- **Type and options:** Dropdown.
- **Current value in the test account:** 2.
- **What it changes on the page:** Limits retakes.
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.4 CR Eligible Products (New Driver Training)
- **What it is:** Products that count toward classroom eligibility.
- **Type and options:** Dual-list picker.
- **Current value in the test account:** Not recorded.
- **What it changes on the page:** Only these products count.
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.5 CR Passing Score (New Driver Training)
- **What it is:** Classroom passing score.
- **Type and options:** Text.
- **Current value in the test account:** 1.
- **What it changes on the page:** Scores below this fail.
- **When a school would want it:** Set it to your real passing score.
- **Example:** —
- **Tips:** 1 looks like a test value.

### 2.6 CR Session for Final Grade (New Driver Training)
- **What it is:** Which session holds the final grade.
- **Type and options:** Text.
- **Current value in the test account:** 1.
- **What it changes on the page:** Grade is read from that session.
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.7 Maximum Allowed Additional Exam for In-Person OR Virtual Classroom (New Driver Training)
- **What it is:** Extra exam attempts for in-person/virtual students.
- **Type and options:** Dropdown.
- **Current value in the test account:** 2.
- **What it changes on the page:** Limits retakes.
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.8 CR Eligible Products (DDC)
- **What it is:** Products that count for the DDC course.
- **Type and options:** Dual-list picker.
- **Current value in the test account:** Not recorded.
- **What it changes on the page:** Only these count.
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.9 Maximum Allowed Additional Exam For Online for Classroom (DDC)
- **What it is:** Extra online exam attempts, DDC.
- **Type and options:** Dropdown.
- **Current value in the test account:** 2.
- **What it changes on the page:** Limits retakes.
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.10 CR Passing Score (DDC)
- **What it is:** DDC passing score.
- **Type and options:** Text.
- **Current value in the test account:** 100.
- **What it changes on the page:** Scores below this fail.
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.11 CR Session for Final Grade (DDC)
- **What it is:** DDC final-grade session.
- **Type and options:** Text.
- **Current value in the test account:** 5.
- **What it changes on the page:** —
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.12 Course Code (DDC)
- **What it is:** Course code reported for DDC.
- **Type and options:** Text.
- **Current value in the test account:** AMADDC.
- **What it changes on the page:** Used on certificates/reports. *(general guidance)*
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.13 Maximum Allowed Additional Exam for In-Person OR Virtual Classroom (DDC)
- **What it is:** Extra in-person/virtual exam attempts, DDC.
- **Type and options:** Dropdown.
- **Current value in the test account:** 5.
- **What it changes on the page:** Limits retakes.
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.14 Issuing Cert Column Setting
- **What it is:** Columns on the Issuing Certs grid.
- **Type and options:** Drag lists Not Displaying / Displaying.
- **Current value in the test account:** Displaying: Student Name, License #, Package, CR Type, CR #, CR Completed, CR Completed Date, BTW Completed, BTW Completed Date, Account Balance, Issue Cert, Class Final Exam, DOB, RegistrationDate, Status, BTW Purchased Hours.
- **What it changes on the page:** Columns in Displaying show on the grid.
- **When a school would want it:** To simplify the grid.
- **Example:** —
- **Tips:** History Log Column Setting and more lists follow; not recorded.

## 3. User Rights

The pop-up shows which staff types can do what on this page. Values in the test account:

**Tab: (no tabs)**

| Staff type | Edit | View | Delete |
|---|---|---|---|
| *(header select-all row)* | ✔ | ☐ | ☐ |
| Office Manager | ✔ | ✔ | ✔ |
| Instructor | ✔ | ✔ | ✔ |
| Teacher | ✔ | ☐ | ☐ |
| Instructor/Teacher | ✔ | ✔ | ✔ |
| Senior Admin | ✔ | ✔ | ✔ |
| Junior Admin | ✔ | ✔ | ✔ |
| Senior Office Manager | ✔ | ✔ | ✔ |
| Senior Instructor/Teacher | ✔ | ✔ | ✔ |

✔ = checked (allowed), ☐ = unchecked. The header select-all row ticks or clears a whole column; its state isn't a permission itself.

### 3.1 Edit
- **What it is:** Lets that staff type change existing records or settings on this page.
- **Type and options:** A checkbox per staff type, plus a select-all box in the header.
- **What it changes:** Checked means that staff type can do it on this page; unchecked hides or blocks the action for them. *(general guidance)*
- **When a school would want it:** Untick it for staff types who shouldn't do this, for example so instructors can't change prices. *(general guidance)*
- **Tips:** Press SAVE in the modal, then CLOSE. The school-wide view of all pages is Configuration > User Rights (doc 59-user-rights).

### 3.2 View
- **What it is:** Lets that staff type open and see this page or tab.
- **Type and options:** A checkbox per staff type, plus a select-all box in the header.
- **What it changes:** Checked means that staff type can do it on this page; unchecked hides or blocks the action for them. *(general guidance)*
- **When a school would want it:** Untick it for staff types who shouldn't do this, for example so instructors can't change prices. *(general guidance)*
- **Tips:** Press SAVE in the modal, then CLOSE. The school-wide view of all pages is Configuration > User Rights (doc 59-user-rights).

### 3.3 Delete
- **What it is:** Lets that staff type remove records.
- **Type and options:** A checkbox per staff type, plus a select-all box in the header.
- **What it changes:** Checked means that staff type can do it on this page; unchecked hides or blocks the action for them. *(general guidance)*
- **When a school would want it:** Untick it for staff types who shouldn't do this, for example so instructors can't change prices. *(general guidance)*
- **Tips:** Press SAVE in the modal, then CLOSE. The school-wide view of all pages is Configuration > User Rights (doc 59-user-rights).

## 4. Screenshots
