pages: communication-center, /CommunicationCenter/CommunicationCenter
# Communication Center

**People ask this as:** communication center, send email, email students, messaging, mass email

**Page location:** Communication > Communication Center
**Page URL:** https://www.tds.ms/CentralizeAdmin/CommunicationCenter/CommunicationCenter

**How to get here:** Left menu: Communication > Communication Center.

![How to get here: Communication > Communication Center](/kb-media/NAV-23-communication-center.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Communication > Communication Center
**URL pattern:** `/CommunicationCenter/CommunicationCenter?tab=SC`
**Page heading:** STUDENT CENTER MESSAGE / STAFF CENTER MESSAGE
**Screenshots:** `77-comm-center-student-center.png`, `78-comm-center-staff-center.png`, `79-comm-center-add-message-modal.png`

> **Known gaps:** The edit, view, and clock (history) actions weren't opened. The Staff Center Add New modal wasn't opened (it's probably similar *(general guidance)*). Nothing was saved.

## 1. Purpose and when to use it in onboarding
Posts announcements on the Student Portal (STUDENT CENTER tab) and the staff portal (STAFF CENTER tab), with visibility dates, expiry, and audience filters.

**Onboarding order:** Optional. Do it after Locations (02) and Classroom/scheduling setup if you'll target by activity. Useful before go-live for welcome or policy messages *(general guidance)*.

## 2. Step-by-step walkthrough
1. Open Communication > Communication Center.
2. Pick STUDENT CENTER or STAFF CENTER.
3. Use STATUS to filter, or click + ADD NEW.
4. Fill in the name, status, visibility, expiry, and audience, then write the message.
5. Press SAVE (or CLOSE to cancel).

## 3. List controls

### 3.1 STATUS
- **What it is:** Filters messages by status.
- **Type and options:** Filter dropdown.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.2 + ADD NEW
- **What it is:** Opens the message modal.
- **Type and options:** Button.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.3 Search box
- **What it is:** Filters the list as you type.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Narrows the rows shown.
- **Example:** —
- **Tips / common mistakes:** —

### 3.4 Show (entries)
- **What it is:** Rows per page.
- **Type and options:** Dropdown: 10 / 25 / 50 / 100.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Paging only.
- **Example:** —
- **Tips / common mistakes:** —

## 4. Add New — "Student Portal Message" modal

### 4.1 Message Name
- **What it is:** The internal name for this portal message.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Pick or type a value. It's required.
- **How it's used in the system:** Shown in the Message Name column.
- **Example:** Winter closure notice
- **Tips / common mistakes:** —

### 4.2 Message Status
- **What it is:** Whether the message is live.
- **Type and options:** Dropdown: Select Status, Active, InActive, Deleted.
- **Required?** **Yes** (red *)
- **What to enter:** Pick or type a value. It's required.
- **How it's used in the system:** Status column. Only Active messages are probably shown *(general guidance)*.
- **Example:** Active
- **Tips / common mistakes:** —

### 4.3 Message Box Color
- **What it is:** The background colour of the message box on the portal.
- **Type and options:** Colour picker (default #fff).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** How the message looks on the portal.
- **Example:** #fff3cd
- **Tips / common mistakes:** —

### 4.4 Visibility
- **What it is:** When the message starts showing.
- **Type and options:** Radio: Now / Set Date (+ date picker).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Visibility Date column.
- **Example:** Now
- **Tips / common mistakes:** —

### 4.5 Expiration
- **What it is:** When the message stops showing.
- **Type and options:** Radio: Never / Set Date (+ date picker).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Expiration column (Never/Today/Expired).
- **Example:** Set Date 12-31-2026
- **Tips / common mistakes:** —

### 4.6 Visible To
- **What it is:** Who sees the message.
- **Type and options:** Radio: All Students / Select Students (Filter Below).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "Selecting 'All Students' means that any student who logs into the student portal will be able to view this message." With Select Students, only students who match the filters below see it (by activity date and/or assigned location).
- **Example:** All Students
- **Tips / common mistakes:** —

### 4.7 Activity Dates
- **What it is:** The date range the filters below use.
- **Type and options:** Date range.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Used with the Scheduled… checkboxes.
- **Example:** —
- **Tips / common mistakes:** —

### 4.8 With Scheduled Class Sessions
- **What it is:** Targets students with class sessions in the date range.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "Message will only show to students who have scheduled class sessions during the date range above."
- **Example:** —
- **Tips / common mistakes:** —

### 4.9 With Scheduled In-Car Lessons
- **What it is:** Targets students with BTW appointments in the range.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Filter.
- **Example:** —
- **Tips / common mistakes:** —

### 4.10 With Scheduled RT Lessons
- **What it is:** Targets students with road tests in the range.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Filter.
- **Example:** —
- **Tips / common mistakes:** —

### 4.11 With Scheduled for Observation
- **What it is:** Targets students with observation appointments in the range.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Filter.
- **Example:** —
- **Tips / common mistakes:** —

### 4.12 Student Type
- **What it is:** Limits the message by student type.
- **Type and options:** Dropdown: Select Student Type, All, Teen Only, Adult Only (default All).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** Teen Only
- **Tips / common mistakes:** —

### 4.13 Students Assigned to Location
- **What it is:** Limits the message to students at these locations.
- **Type and options:** Multi-select ("Selected Location").
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Filter by assigned location (doc 02).
- **Example:** —
- **Tips / common mistakes:** —

### 4.14 UPLOAD FILES
- **What it is:** Attaches a PDF to the message.
- **Type and options:** Drop zone + BROWSE. "(Only pdf file formats are allowed)".
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** closure-schedule.pdf
- **Tips / common mistakes:** PDF only.

### 4.15 Message body
- **What it is:** The message text students see.
- **Type and options:** Rich-text editor (font, size, colour, lists, align, table, link, picture, video, fullscreen, code view).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Shown on the Student Portal.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** SAVE, CLOSE.

## 5. List columns reference

### 5.1 Message list (both tabs)

#### 5.1.1 Message Name
The internal name of the message.

#### 5.1.2 Visibility Date
When the message starts showing.

#### 5.1.3 Expiration Date
When it stops showing.

#### 5.1.4 Expiration
Never / Today / Expired.

#### 5.1.5 Status
An ACTIVE badge (or other status).

#### 5.1.6 Action
Edit, view (eye), and history (clock) icons. Not opened.

## Buttons and actions
STATUS, + ADD NEW, SAVE, CLOSE, and the edit/view/clock row icons.

## Dependencies and common mistakes
Locations must exist before you can target by location. For a message to show, it must be Active and inside its visibility window *(general guidance)*.

## Sample customer questions (spoken-style answers)
- **"How do I post a notice on the student portal?"** — "Go to Communication, then Communication Center. Stay on Student Center and click Add New. Give it a name, set it to Active, write your message, and save."
- **"Can I show a message only to teens?"** — "Yes. In the message, set Student Type to Teen Only."
- **"Can I attach a file?"** — "Yes, but only PDFs."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** nothing page-specific. Page Settings opens the generic enrollment settings screen (S00-generic-page-settings).
- **User Rights:** User Rights controls which staff types can Add/Edit on this page.

Full details, option by option: **S23-communication-center-settings**.

## Screenshots
- `77-comm-center-student-center.png`: Student Center tab
- `78-comm-center-staff-center.png`: Staff Center tab
- `79-comm-center-add-message-modal.png`: Add New Student Portal Message
