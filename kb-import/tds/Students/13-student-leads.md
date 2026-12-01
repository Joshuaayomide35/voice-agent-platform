pages: student-leads
# Student Leads

**People ask this as:** student leads, prospects, inquiries, new leads, follow up with leads

**Page location:** Student Leads
**Page URL:** https://www.tds.ms/CentralizeAdmin/StudentLead/StudentLead

**How to get here:** Left menu: Student Leads.

![How to get here: Student Leads](/kb-media/NAV-13-student-leads.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Student Leads (top-level sidebar)
**URL pattern:** `(Student Leads page)`
**Page heading:** Tabs STUDENT LEADS | OE LEADS
**Screenshots:** `13-student-leads-board.png`, `14-student-leads-add-lead-modal.png`, `15-student-leads-oe-leads.png`

> **Known gaps:** The board, stage editing, and default staff assignment UI weren't captured (they're only in the page code). The test account had no lead cards or OE leads, so card contents, dragging, and row actions weren't seen. Many ADD LEAD fields are school-specific custom fields with test values. How a lead converts to a student isn't documented. The gear menu wasn't captured.

## 1. Purpose and when to use it in onboarding
This is a lead pipeline: inquiries move through stages on a board. Online-enrollment (OE) leads show in their own tab.
**Order:** After Staff (for assignment) and Services. Set up your board stages early so new inquiries can be tracked from day one *(general guidance)*.

## 2. Step-by-step walkthrough
1. Click **Student Leads**.
2. Choose a board, and a staff filter if you want one.
3. Click **+ ADD LEAD**.
4. Enter at least the First Name and Student Last Name, plus contact details and custom fields.
5. Choose the Lead Stage.
6. Click **Save**.
7. Drag cards between stages as the lead progresses.
8. Check the **OE LEADS** tab for online inquiries. You can **EXPORT TO EXCEL**, **DELETE SELECTED**, or **ARCHIVE SELECTED**.

## 3. Field-by-field reference — ADD LEAD form

### 3.1 First Name
- **What it is:** The lead's first name.
- **Type and options:** Text box. (i) tooltip "First Name".
- **Required?** **Yes** (red *)
- **What to enter:** First name.
- **How it's used in the system:** Shown on the lead card. Carried over when the lead is converted to a student *(general guidance)*.
- **Example:** Sam
- **Tips / common mistakes:** —

### 3.2 Middle Name
- **What it is:** Middle name.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Middle name.
- **How it's used in the system:** Lead record.
- **Example:** —
- **Tips / common mistakes:** —

### 3.3 Student Last Name
- **What it is:** Last name.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Last name.
- **How it's used in the system:** Shown on the lead card *(general guidance)*.
- **Example:** Learner
- **Tips / common mistakes:** —

### 3.4 Address
- **What it is:** Street address.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Address.
- **How it's used in the system:** Lead record.
- **Example:** 100 Main St
- **Tips / common mistakes:** —

### 3.5 City
- **What it is:** City.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** City.
- **How it's used in the system:** Lead record.
- **Example:** Springfield
- **Tips / common mistakes:** —

### 3.6 State
- **What it is:** State.
- **Type and options:** Dropdown: Please Select, AK, AL, AR, CA, CO, DC, HI, IL, MA, MD, NY … (14 states; probably the State Coverage from Account Settings *(general guidance)*).
- **Required?** No
- **What to enter:** State.
- **How it's used in the system:** Lead record.
- **Example:** IL
- **Tips / common mistakes:** —

### 3.7 Zip/Postal Code
- **What it is:** ZIP.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** ZIP.
- **How it's used in the system:** Lead record.
- **Example:** 62701
- **Tips / common mistakes:** —

### 3.8 Student Email
- **What it is:** The lead's email.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Email.
- **How it's used in the system:** Used for follow-up. The board has a "Select From Template" email template picker *(general guidance)*.
- **Example:** sam@example.com
- **Tips / common mistakes:** —

### 3.9 DropDown4
- **What it is:** **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Dropdown: Please Select, testcase23, option 1, option 2 (test values).
- **Required?** No
- **What to enter:** Per your form.
- **How it's used in the system:** Custom data.
- **Example:** —
- **Tips / common mistakes:** —

### 3.10 Medical Conditions
- **What it is:** Medical notes.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** Only what's relevant.
- **How it's used in the system:** Lead record.
- **Example:** —
- **Tips / common mistakes:** Treat this as sensitive.

### 3.11 Checkbox7
- **What it is:** **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Checkbox "test option".
- **Required?** No
- **What to enter:** —
- **How it's used in the system:** Custom.
- **Example:** —
- **Tips / common mistakes:** —

### 3.12 Picker 1
- **What it is:** **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Date/text picker.
- **Required?** No
- **What to enter:** —
- **How it's used in the system:** Custom.
- **Example:** —
- **Tips / common mistakes:** —

### 3.13 What type of device do you plan to do your primary learning on
- **What it is:** The lead's learning device (**School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).)
- **Type and options:** Dropdown: Please Select, Mobile (Cell Phone), Tablet (iPad like device), Laptop Computer, Desktop Computer, Multiple Devices.
- **Required?** No
- **What to enter:** The device.
- **How it's used in the system:** Probably helps plan online learning *(general guidance)*.
- **Example:** Laptop Computer
- **Tips / common mistakes:** —

### 3.14 CheckBox 1
- **What it is:** **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Checkbox (check1).
- **Required?** No
- **What to enter:** —
- **How it's used in the system:** Custom.
- **Example:** —
- **Tips / common mistakes:** —

### 3.15 CheckBox 2
- **What it is:** **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Checkboxes: test check1/2/3.
- **Required?** No
- **What to enter:** —
- **How it's used in the system:** Custom.
- **Example:** —
- **Tips / common mistakes:** —

### 3.16 CheckBox 3 test
- **What it is:** **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Checkboxes: testcase, option 1, option 2.
- **Required?** No
- **What to enter:** —
- **How it's used in the system:** Custom.
- **Example:** —
- **Tips / common mistakes:** —

### 3.17 Student Note
- **What it is:** Notes about the lead.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** Notes.
- **How it's used in the system:** Lead record.
- **Example:** Wants weekend lessons
- **Tips / common mistakes:** —

### 3.18 Preferred Date and Time
- **What it is:** When the lead would like lessons or a call.
- **Type and options:** Textarea, (i) icon.
- **Required?** No
- **What to enter:** Free text.
- **How it's used in the system:** Follow-up *(general guidance)*.
- **Example:** Saturdays AM
- **Tips / common mistakes:** —

### 3.19 Lead Stage
- **What it is:** The pipeline stage the lead starts in.
- **Type and options:** Chevron stage selector that shows the board's stages.
- **Required?** No
- **What to enter:** A stage.
- **How it's used in the system:** Puts the card in that column on the board.
- **Example:** New Scope
- **Tips / common mistakes:** —

## 4. Board controls

### 4.1 Board selector
- **What it is:** Switches between lead boards.
- **Type and options:** Header dropdown (about 37 boards in the test account, e.g. Default Board).
- **Required?** No
- **What to enter:** Your board.
- **How it's used in the system:** Each board has its own stages.
- **Example:** Default Board
- **Tips / common mistakes:** —

### 4.2 Staff filter
- **What it is:** Filters leads by the staff member they're assigned to.
- **Type and options:** Header dropdown: Show All Staff Leads plus each staff name.
- **Required?** No
- **What to enter:** Pick a staff member, or All.
- **How it's used in the system:** Filters the board.
- **Example:** Show All Staff Leads
- **Tips / common mistakes:** —

### 4.3 Status filter
- **What it is:** Filters by lead status.
- **Type and options:** Dropdown: Show All, Lead Active (default), Lead Lost.
- **Required?** No
- **What to enter:** A status.
- **How it's used in the system:** Filters the cards.
- **Example:** Lead Active
- **Tips / common mistakes:** —

### 4.4 Stage columns
- **What it is:** The pipeline stages (chevron headers).
- **Type and options:** Columns, e.g. New Scope, Initial, Made Contact, Awaiting Paperwork, New Stage… (scrolls right). Drag cards between them.
- **Required?** —
- **What to enter:** Drag a card to move the lead.
- **How it's used in the system:** Tracks pipeline progress.
- **Example:** —
- **Tips / common mistakes:** The board was empty in the test account, so dragging wasn't seen.

### 4.5 Edit Board / Delete Board / Add new board
- **What it is:** Board management.
- **Type and options:** Controls present in the page code (tooltips seen). The UI wasn't captured.
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Create or edit boards and their stages *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** Gap.

### 4.6 Default Staff Assignment
- **What it is:** The default staff member for new leads.
- **Type and options:** Dropdown ("-- Select Staff --" plus about 195 staff). Seen in the page code only.
- **Required?** —
- **What to enter:** A staff member.
- **How it's used in the system:** Auto-assigns leads *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** Gap: where it shows on screen wasn't captured.

### 4.7 Select From Template
- **What it is:** Email template picker.
- **Type and options:** Dropdown. Tooltip: "Select pre saved email templates."
- **Required?** —
- **What to enter:** A template.
- **How it's used in the system:** Email a lead *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

## 5. List columns reference

### 5.1 OE LEADS tab (online-enrollment leads)

#### 5.1.1 Status select
Active (default).

#### 5.1.2 Name
Lead name.

#### 5.1.3 Phone
Phone.

#### 5.1.4 Services
The services they showed interest in.

#### 5.1.5 Email
Email.

#### 5.1.6 Delete [checkbox]
Select rows to delete.

#### 5.1.7 Archive [checkbox]
Select rows to archive.

#### 5.1.8 Action
Row actions (not captured, because the list was empty).

**Buttons:** + ADD LEAD; modal Save and Close; OE: EXPORT TO EXCEL, DELETE SELECTED, ARCHIVE SELECTED; gear; LEARN MORE

## Dependencies and common mistakes
- You need Staff set up before you can assign leads.
- Custom lead fields differ for each school.
- Medical information is sensitive, so only record what's needed.

## Sample customer questions (spoken-style answers)
- **"How do I add a lead?"** — "Click Student Leads, then Add Lead. Enter the first and last name, any contact details, choose a stage, and save."
- **"Where do online inquiries go?"** — "They show on the OE Leads tab."
- **"Can I have more than one pipeline?"** — "Yes. Use the board dropdown at the top to switch boards."
- **"Why do my lead fields look different?"** — "Some fields are custom to your school's lead form."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, Manage Boards & Lead Stages, User Rights.

- **Page Settings:** show or hide fields, make them read-only or required, and choose list columns.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/Read All/Read Own/View on this page.

Full details, option by option: **S13-student-leads-settings**.

## Screenshots
- `13-student-leads-board.png`: Leads board
- `14-student-leads-add-lead-modal.png`: Add Lead
- `15-student-leads-oe-leads.png`: OE Leads
