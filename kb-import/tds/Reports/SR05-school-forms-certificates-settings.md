pages: school-forms-certificates
# School Forms/Certificates — page settings (gear)

**Settings for:** doc — (report page; no separate KB doc)

**Page location:** Report Center > School Forms/Certificates

**Page URL:** not in page-urls.md; open from the Report Center menu.

*(Capture reference: gear-settings notes, page R05.)*

## 1. How to get here

1. Open the page: **Report Center > School Forms/Certificates**.
2. Click the blue **gear** icon at the **top right** of the page header, just right of the **LEARN MORE** button.
3. A small dropdown opens with: **Page Settings, User Rights**.
   - **Page Settings** opens the settings screen in a **new browser tab**.
   - **User Rights** opens a **USER RIGHTS** pop-up with SAVE and CLOSE buttons.

Nothing was saved or changed when these settings were captured.

## 2. Page Settings

Opens **School Forms Settings ("Core: School Forms/Certificates Settings")** (`/CentralizeAdmin/SchoolForms/TXFormsReportPageSettings`).

### 2.1 Tabs
- **What it is:** Two settings tabs.
- **Type and options:** FORM SETTINGS, FILE UPLOADS.
- **Current value in the test account:** FORM SETTINGS open.
- **What it changes on the page:** —
- **When a school would want it:** —
- **Example:** —
- **Tips:** FILE UPLOADS wasn't recorded.

### 2.2 Enable Form Numbers
- **What it is:** Numbers each issued form.
- **Type and options:** Checkbox with (i) tooltip.
- **Current value in the test account:** Checked.
- **What it changes on the page:** On: forms get numbers; off: no numbers.
- **When a school would want it:** States that track certificate numbers.
- **Example:** —
- **Tips:** —

### 2.3 Time Limit For Issuing Form
- **What it is:** Which date the issuing time limit counts from.
- **Type and options:** Radio: Date Activated / Date Created, plus a date.
- **Current value in the test account:** Date Created; date 11/03/2020.
- **What it changes on the page:** Sets the reference date for eligibility.
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.4 File Selection
- **What it is:** File categories used with forms.
- **Type and options:** Dual-list of file categories.
- **Current value in the test account:** Not recorded.
- **What it changes on the page:** Selected categories are used. *(general guidance)*
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.5 BTW Eligible Components
- **What it is:** Components that count as BTW for eligibility.
- **Type and options:** Dual-list.
- **Current value in the test account:** Not recorded.
- **What it changes on the page:** Only these count.
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.6 CR Eligible Components
- **What it is:** Components that count as classroom.
- **Type and options:** Dual-list.
- **Current value in the test account:** Not recorded.
- **What it changes on the page:** Only these count.
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.7 All BTW Hours Must be Completed for Eligibility
- **What it is:** Require all BTW hours first.
- **Type and options:** Checkbox.
- **Current value in the test account:** Unchecked.
- **What it changes on the page:** On: students must finish all BTW hours before a form can be issued.
- **When a school would want it:** Stricter states.
- **Example:** —
- **Tips:** —

### 2.8 All CR Hours Must be Completed for Eligibility
- **What it is:** Require all classroom hours.
- **Type and options:** Checkbox.
- **Current value in the test account:** Unchecked.
- **What it changes on the page:** As above for classroom.
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.9 Exclude RT Hours
- **What it is:** Leave road-test hours out of the count.
- **Type and options:** Checkbox.
- **Current value in the test account:** Unchecked.
- **What it changes on the page:** On: RT hours don't count.
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.10 All Eligible CR Sessions Must be Attended
- **What it is:** Require attendance at every eligible session.
- **Type and options:** Checkbox.
- **Current value in the test account:** Unchecked.
- **What it changes on the page:** On: missed sessions block the form.
- **When a school would want it:** —
- **Example:** —
- **Tips:** —

### 2.11 Issuing Form Column Setting
- **What it is:** Columns on the Issuing Forms grid.
- **Type and options:** Drag lists.
- **Current value in the test account:** Displaying: Student Name, Issue Form, DOB, License #, Form Status, Form Type, Appt Detail, Form Number, RT Date (Manual), Certificate Fee, Sponsorship Fee, Classroom Completed Elsewhere, RT Eligibility Date.
- **What it changes on the page:** Displayed columns show on the grid.
- **When a school would want it:** —
- **Example:** —
- **Tips:** More lists follow; not recorded.

## 3. User Rights

The pop-up shows which staff types can do what on this page. Values in the test account:

**Tab: (no tabs)**

| Staff type | Add | Edit | Delete | Read Own | Read All |
|---|---|---|---|---|---|
| *(header select-all row)* | ✔ | ✔ | ✔ | ✔ | ✔ |
| Office Manager | ✔ | ✔ | ✔ | ✔ | ✔ |
| Instructor | ✔ | ✔ | ✔ | ✔ | ✔ |
| Teacher | ✔ | ✔ | ✔ | ✔ | ✔ |
| Instructor/Teacher | ✔ | ✔ | ✔ | ✔ | ✔ |
| Senior Admin | ✔ | ✔ | ✔ | ✔ | ✔ |
| Junior Admin | ✔ | ✔ | ✔ | ✔ | ✔ |
| Senior Office Manager | ✔ | ✔ | ✔ | ✔ | ✔ |
| Senior Instructor/Teacher | ✔ | ✔ | ✔ | ✔ | ✔ |

✔ = checked (allowed), ☐ = unchecked. The header select-all row ticks or clears a whole column; its state isn't a permission itself.

### 3.1 Add
- **What it is:** Lets that staff type create new records on this page (the ADD NEW button).
- **Type and options:** A checkbox per staff type, plus a select-all box in the header.
- **What it changes:** Checked means that staff type can do it on this page; unchecked hides or blocks the action for them. *(general guidance)*
- **When a school would want it:** Untick it for staff types who shouldn't do this, for example so instructors can't change prices. *(general guidance)*
- **Tips:** Press SAVE in the modal, then CLOSE. The school-wide view of all pages is Configuration > User Rights (doc 59-user-rights).

### 3.2 Edit
- **What it is:** Lets that staff type change existing records or settings on this page.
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

### 3.4 Read Own
- **What it is:** Limits that staff type to records assigned to or created by them.
- **Type and options:** A checkbox per staff type, plus a select-all box in the header.
- **What it changes:** Checked means that staff type can do it on this page; unchecked hides or blocks the action for them. *(general guidance)*
- **When a school would want it:** Untick it for staff types who shouldn't do this, for example so instructors can't change prices. *(general guidance)*
- **Tips:** Press SAVE in the modal, then CLOSE. The school-wide view of all pages is Configuration > User Rights (doc 59-user-rights).

### 3.5 Read All
- **What it is:** Lets that staff type see everyone's records, not just their own.
- **Type and options:** A checkbox per staff type, plus a select-all box in the header.
- **What it changes:** Checked means that staff type can do it on this page; unchecked hides or blocks the action for them. *(general guidance)*
- **When a school would want it:** Untick it for staff types who shouldn't do this, for example so instructors can't change prices. *(general guidance)*
- **Tips:** Press SAVE in the modal, then CLOSE. The school-wide view of all pages is Configuration > User Rights (doc 59-user-rights).

## 4. Screenshots
