pages: student-account-appointments-files-messages
# Student Account — Appointments, Files, Messages

**People ask this as:** student messages, message a student, student notes, communication history

**Page location:** Student Account > Appointments / Files / Messages
**Page URL:** Appointments; Files; Messages

**How to get here:** Left menu: Student Account > Appointments. Open a student first (search or Advanced Search), then use the Student Account menu. / Left menu: Student Account > Files. Open a student first (search or Advanced Search), then use the Student Account menu. / Left menu: Student Account > Messages. Open a student first (search or Advanced Search), then use the Student Account menu.

![How to get here: Student Account > Appointments](/kb-media/NAV-18-student-account-appointments.png)

![How to get here: Student Account > Files](/kb-media/NAV-18-student-account-files.png)

![How to get here: Student Account > Messages](/kb-media/NAV-18-student-account-messages.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Student Account > Appointments (tab=APT), Files (tab=FT), Messages (tab=MT)
**URL pattern:** `…/StudentAccount?…&tab=APT|FT|MT`
**Page heading:** APPOINTMENTS (CLASSROOM | BEHIND THE WHEEL), FILES, MESSAGES (EMAIL & TEXT | VOICE)
**Screenshots:** `25-student-appointments-classroom.png`, `26-student-appointments-btw.png`, `27-student-files.png`, `28-student-messages.png`, `29-student-messages-compose.png`, `66-student-messages-voice.png`

> **Known gaps:** The VOICE sub-tab is now documented (empty for the test student). Remaining gaps: the **SMS SEND TEXT modal** wasn't opened. EVALUATIONS and RECAP weren't opened. The email table was empty. The hidden LMS filters aren't visible. All records are test data.

## 1. Purpose and when to use it in onboarding
- **Appointments:** the student's classroom sessions and attendance, and their BTW lessons.
- **Files:** uploaded documents and certificate status.
- **Messages:** emails and texts to the student and parents.

## 2. Step-by-step walkthrough
1. Open the student.
2. **APPOINTMENTS:** switch between CLASSROOM and BEHIND THE WHEEL and filter.
3. **FILES:** drag in files and click SAVE FILES.
4. **MESSAGES:** click COMPOSE, pick a template, tick the recipients, write the message, and click Send (or Save Draft). SEND TEXT sends an SMS.

## 3. Field-by-field reference

### 3.1 Classroom filters
- **What it is:** Filter by type and status.
- **Type and options:** Buttons: "Please Select Type", "Please Select Status", plus Search and Show.
- **Required?** No
- **What to enter:** —
- **How it's used in the system:** Filters.
- **Example:** —
- **Tips / common mistakes:** —

### 3.2 Attendance Notes
- **What it is:** A note on attendance for a session.
- **Type and options:** Text box in each classroom row.
- **Required?** No
- **What to enter:** A note.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 3.3 BTW filters
- **What it is:** Filter by type and status.
- **Type and options:** Type and Status selects. Tooltips: "Filter records by selecting different products.", "Filter records by selecting different statuses."
- **Required?** No
- **What to enter:** —
- **How it's used in the system:** Filters.
- **Example:** —
- **Tips / common mistakes:** —

### 3.4 EVALUATIONS / RECAP
- **What it is:** Driving evaluations and a recap.
- **Type and options:** Buttons (not opened).
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Probably shows lesson evaluations or a summary *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.5 UPLOAD FILES
- **What it is:** Upload documents.
- **Type and options:** Drag-and-drop zone plus BROWSE. "Only jpg, png, and pdf file formats are allowed". Then SAVE FILES.
- **Required?** No
- **What to enter:** Permits, forms, and so on.
- **How it's used in the system:** Shown in the FILES list.
- **Example:** permit.pdf
- **Tips / common mistakes:** Only jpg, png, and pdf are accepted.

### 3.6 Select From Template
- **What it is:** Email template.
- **Type and options:** Dropdown (36 templates). Tooltip: "Select pre saved email templates."
- **Required?** No
- **What to enter:** A template.
- **How it's used in the system:** Pre-fills the email *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.7 Email Subject
- **What it is:** Subject.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** A subject.
- **How it's used in the system:** Email.
- **Example:** —
- **Tips / common mistakes:** —

### 3.8 Student Email
- **What it is:** Send to the student.
- **Type and options:** Checkbox plus pre-filled address plus UPDATE.
- **Required?** No
- **What to enter:** Tick it to include.
- **How it's used in the system:** UPDATE probably saves the address to the profile *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.9 Parent Email 1 / Parent Email 2
- **What it is:** Send to the parents.
- **Type and options:** Checkbox plus address plus SAVE (each).
- **Required?** No
- **What to enter:** Tick to include.
- **How it's used in the system:** These come from the Profile.
- **Example:** —
- **Tips / common mistakes:** —

### 3.10 Additional Email
- **What it is:** Other recipients.
- **Type and options:** Text box. Tooltip: comma-separated emails.
- **Required?** No
- **What to enter:** Addresses separated by commas.
- **How it's used in the system:** Email.
- **Example:** a@example.com, b@example.com
- **Tips / common mistakes:** —

### 3.11 Send copy to Office Email
- **What it is:** Copy the office.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it.
- **How it's used in the system:** Uses the Account Settings Office Email.
- **Example:** —
- **Tips / common mistakes:** —

### 3.12 Attachment
- **What it is:** Attach files.
- **Type and options:** UPLOAD FILES drop zone (jpg/png/pdf).
- **Required?** No
- **What to enter:** —
- **How it's used in the system:** Email.
- **Example:** —
- **Tips / common mistakes:** —

### 3.13 Body
- **What it is:** The message.
- **Type and options:** Rich-text editor.
- **Required?** No
- **What to enter:** The message.
- **How it's used in the system:** Email.
- **Example:** —
- **Tips / common mistakes:** —

### 3.14 SMS category
- **What it is:** Who the text goes to.
- **Type and options:** Dropdown: Select, Student, Parent/Guardian, Other (in the SEND TEXT modal).
- **Required?** No
- **What to enter:** A recipient type.
- **How it's used in the system:** SMS. Tooltip: "Click to send a text or to add/delete SMS phone numbers."
- **Example:** Parent/Guardian
- **Tips / common mistakes:** —

## 4. Messages — VOICE sub-tab

### 4.1 Recap card
- **What it is:** A call summary.
- **Type and options:** Display: Total Calls, Calls Duration (e.g. 0M 0S).
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** A summary of voice calls *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.2 Search / Show
- **What it is:** Table controls.
- **Type and options:** Search box, Show (25).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

## 5. List columns reference

### 5.1 Appointments — CLASSROOM columns

#### 5.1.1 Class #
Class #

#### 5.1.2 Date
Date

#### 5.1.3 View Details
View Details

#### 5.1.4 Session Notes
Session Notes

#### 5.1.5 Attendance Notes
Attendance Notes

#### 5.1.6 Session #
Session #

#### 5.1.7 Start Time
Start Time

#### 5.1.8 End Time
End Time

#### 5.1.9 Attendance
Badge: ABSENT, NOT MARKED, and so on.

#### 5.1.10 Is Makeup Done
Whether the makeup has been done.

### 5.2 Appointments — BEHIND THE WHEEL columns

#### 5.2.1 Appnt Date
Date.

#### 5.2.2 Time
Time.

#### 5.2.3 Position
Position (driver or observer) *(general guidance)*.

#### 5.2.4 BTW Instr
Instructor.

#### 5.2.5 App Status
e.g. CANCELLED, CONFIRMED.

#### 5.2.6 Appt Type
e.g. In Car - Drive/Observation.

#### 5.2.7 Product Type
Product.

### 5.3 FILES list and CERTIFICATE STATUS

#### 5.3.1 File row
Icon, name, date, then view, download, print, delete (red), and info.

#### 5.3.2 Package Name
Certificate status table.

#### 5.3.3 Status
Certificate status.

#### 5.3.4 Additional Exam
Additional exam.

### 5.4 MESSAGES — EMAIL table

#### 5.4.1 Email list
It was empty ("No record exists."), so the columns weren't captured.

### 5.5 MESSAGES — VOICE table

#### 5.5.1 Date/Time
Date/Time

#### 5.5.2 From
From

#### 5.5.3 Duration
Duration

#### 5.5.4 Rating
Rating

#### 5.5.5 Summary
Summary

#### 5.5.6 Transcript
Transcript

#### 5.5.7 Listen
Listen

#### 5.5.8 Action
Action

#### 5.5.9 (empty)
"No record exists." for the test student.

**Buttons:** COMPOSE (Send, Save Draft, Close), SEND TEXT, SAVE FILES, BROWSE, EVALUATIONS, RECAP

## Sample customer questions (spoken-style answers)
- **"How do I upload a student's permit?"** — "Open their Files tab, drag the file in or press Browse, then Save Files. Only JPG, PNG, and PDF are allowed."
- **"Can I email the parents?"** — "Yes. In Messages, press Compose and tick Parent Email 1 or 2."
- **"Where's the attendance?"** — "In Appointments, on the Classroom tab."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** use the shared screen documented in S16-student-account-profile-settings.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/Read All/Read Own/View on this page.

Full details, option by option: **S18-student-account-appointments-files-messages-settings**.

## Screenshots
- `25-student-appointments-classroom.png`: Classroom appointments
- `26-student-appointments-btw.png`: BTW appointments
- `27-student-files.png`: Files
- `28-student-messages.png`: Messages
- `29-student-messages-compose.png`: Compose
