pages: classroom
# Classroom — Class List and New Class

**People ask this as:** classroom, class list, create a class, classroom sessions, attendance

**Page location:** Classroom > Class List / New Class
**Page URL:** https://www.tds.ms/CentralizeAdmin/Classroom/Classroom

**How to get here:** Left menu: Classroom > Class List.

![How to get here: Classroom > Class List](/kb-media/NAV-22-classroom.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Classroom > Class List / New Class
**URL pattern:** `…tab=CList | tab=newclass`
**Page heading:** Tabs: CLASS LIST, ATTENDANCE, NEW CLASS
**Screenshots:** `42-class-list.png`, `43-class-list-refine-search.png`, `44-new-class-selector.png`, `45-new-class-single-session.png`, `46-new-class-multi-session.png`, `68-classroom-attendance-list.png`, `69-classroom-attendance-session-selected.png`, `70-new-class-set-session-times.png`

> **Known gaps:** Attendance and Set Session Times are now documented. Remaining gaps: the **Attendance Refine Search modal and Update Status popup** weren't screenshotted. The **Print Attendance / Print Roster menus** weren't opened. The two unlabelled checkbox columns aren't explained. The Manual Selection session flow isn't documented. Where the Zoom link is set isn't documented. All records are test data.

## 1. Purpose and when to use it in onboarding
This is where you create and manage classroom (CR) classes, single or multi-session. Students enroll in these classes.
**Order:** Set up CR Components/Packages, classroom-type Locations, and teachers (Staff) first.

## 2. Step-by-step walkthrough
1. Go to Classroom, then **NEW CLASS** (or + ADD NEW).
2. Choose the session type.
3. Choose the Classroom Service, Status, ID, Size, Location, and Teacher.
4. Click **SET SESSION TIMES**.
5. Enter the date(s). For multi-session: Repetitive, Start Date, Total Sessions, and weekdays.
6. Add the descriptions.
7. Click **CREATE**.

## 3. REFINE CLASS SEARCH

### 3.1 Location
- **What it is:** Filter.
- **Type and options:** Multi-select.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Tooltip: "Select multiple locations…"
- **Example:** —
- **Tips / common mistakes:** —

### 3.2 Enter Class #
- **What it is:** Filter.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Tooltip: "Enter initial characters of classroom…"
- **Example:** —
- **Tips / common mistakes:** —

### 3.3 Class Type
- **What it is:** Filter.
- **Type and options:** Multi-select of products (e.g. "All selected (6)").
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Tooltip: "Select multiple products…"
- **Example:** —
- **Tips / common mistakes:** —

### 3.4 Status
- **What it is:** Filter.
- **Type and options:** Multi-select: Cancelled, Complete, Full, In Session, Open, Pending.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 3.5 Teacher
- **What it is:** Filter.
- **Type and options:** Multi-select.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 3.6 Date range
- **What it is:** Filter.
- **Type and options:** Date range (default spans several years).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

## 4. NEW CLASS form

### 4.1 Select Class Session Type
- **What it is:** The class format.
- **Type and options:** Dropdown: Multi Session Class, Single Session Class.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Decides which date fields appear. A yellow info box explains it.
- **Example:** Multi Session Class
- **Tips / common mistakes:** —

### 4.2 Classroom Service
- **What it is:** The classroom product.
- **Type and options:** Dropdown (59 CR products).
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Links to Components/Packages of type CR.
- **Example:** —
- **Tips / common mistakes:** —

### 4.3 Status
- **What it is:** Availability.
- **Type and options:** Dropdown: Open, Pending.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Tooltip: "Open classes are available for enrollment. Pending classes are not."
- **Example:** Open
- **Tips / common mistakes:** —

### 4.4 Classroom ID #
- **What it is:** The class ID.
- **Type and options:** Text box (unique, alphanumeric).
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** The Class ID# column. Used in search and filters.
- **Example:** CR-2026-01
- **Tips / common mistakes:** —

### 4.5 Size
- **What it is:** Seats for regular students and for makeups.
- **Type and options:** Numbers: Enrollment, Makeup.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** The Enrollment column (n/max).
- **Example:** 25 / 5
- **Tips / common mistakes:** —

### 4.6 Website/Student Portal Enrollment
- **What it is:** Allows online enrollment in the class.
- **Type and options:** Toggle (default YES).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Online enrollment and the portal.
- **Example:** —
- **Tips / common mistakes:** —

### 4.7 Location
- **What it is:** The class location.
- **Type and options:** Dropdown (72 active classroom locations).
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Only classroom-type locations are listed *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.8 Set Session Times
- **What it is:** Session times.
- **Type and options:** SET SESSION TIMES button: Weekday Mon–Sun, Staff Work Hours start/end.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Schedule.
- **Example:** —
- **Tips / common mistakes:** —

### 4.9 Teacher
- **What it is:** The teacher.
- **Type and options:** Dropdown (about 103).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** The Teacher column. Warns if a session has no teacher.
- **Example:** —
- **Tips / common mistakes:** —

### 4.10 Teacher Availability
- **What it is:** Checks for conflicts.
- **Type and options:** CLICK HERE TO CHECK button.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 4.11 Allow Double Booking Of Teacher For This Class
- **What it is:** Allows overlap.
- **Type and options:** Toggle (default NO).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 4.12 Web Signup Description
- **What it is:** Public description.
- **Type and options:** Rich text.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Online signup *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.13 CR Notes
- **What it is:** Class notes.
- **Type and options:** Rich text.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 4.14 Internal CR Notes
- **What it is:** Staff-only notes.
- **Type and options:** Rich text.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 4.15 Start Date (Single Session)
- **What it is:** The date.
- **Type and options:** Date.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Single session only.
- **Example:** —
- **Tips / common mistakes:** —

### 4.16 Session Dates (Multi)
- **What it is:** How the dates are generated.
- **Type and options:** Radio: Repetitive (default) / Manual Selection.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Multi only.
- **Example:** —
- **Tips / common mistakes:** —

### 4.17 Start Date (Multi)
- **What it is:** The first session.
- **Type and options:** Date.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 4.18 Total Sessions
- **What it is:** The session count.
- **Type and options:** Number.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 4.19 Weekday Selection
- **What it is:** Meeting days.
- **Type and options:** MON–SUN multi-select.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Repetitive scheduling.
- **Example:** —
- **Tips / common mistakes:** —

## 5. ATTENDANCE tab

### 5.1 REFINE SEARCH (Attendance)
- **What it is:** Filters for sessions.
- **Type and options:** A modal with Location, Class #, Class Type/Product, Session, Teacher, and CR Status filters. Tooltips: "Select multiple sessions for filtering classrooms.", "Select CR status for filtering classrooms." (Modal not screenshotted.)
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 5.2 Session panel header
- **What it is:** The selected session.
- **Type and options:** "<class#> - Session# n" plus a badge (e.g. ATTENDANCE NOT TAKEN), date/time, Teacher, Location.
- **Required?** —
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 5.3 PRINT ATTENDANCE / PRINT ROSTER
- **What it is:** Print menus.
- **Type and options:** Buttons with menus (not opened).
- **Required?** —
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 5.4 SEND SESSION EMAIL
- **What it is:** Email the session's students.
- **Type and options:** Button (not used).
- **Required?** —
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 5.5 Search Student + ADD
- **What it is:** Add a student to the session (e.g. for a makeup *(general guidance)*).
- **Type and options:** Text plus button.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 5.6 Include All CR Sessions
- **What it is:** Shows all sessions.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 5.7 Update Status popup
- **What it is:** Changes the class status.
- **Type and options:** Dropdown: Please Select, Canceled, Complete, Open, Pending (in the page code, not screenshotted).
- **Required?** —
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 5.8 File upload
- **What it is:** Uploads an attendance file *(general guidance)*.
- **Type and options:** In the page code: "Are you sure want to upload file?"
- **Required?** —
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

## 6. SET SESSION TIMES popup

### 6.1 Prerequisite
- **What it is:** You must pick a Start Date first.
- **Type and options:** Otherwise a red alert appears: "Please select start date." The date picker is read-only, so pick from the calendar.
- **Required?** —
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 6.2 Mode toggle
- **What it is:** How session times are set.
- **Type and options:** Toggle: "Set Session Duration" / "SET INDIVIDUAL TIMES".
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 6.3 Session row — START TIME
- **What it is:** Session start.
- **Type and options:** Dropdown (Please Select plus 5-minute times). Tooltip: "Please Select Start Time".
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** 6:00 PM
- **Tips / common mistakes:** —

### 6.4 Session row — SESSION DURATION
- **What it is:** Length.
- **Type and options:** Dropdown: Please Select, 5 MIN … 145 MIN (5-minute steps).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** 120 MIN
- **Tips / common mistakes:** —

### 6.5 Session row — END TIME
- **What it is:** End.
- **Type and options:** Dropdown. Tooltip: "Please Select End Time".
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 6.6 Break Time — BREAK START TIME / BREAK DURATION / BREAK END TIME
- **What it is:** An optional break.
- **Type and options:** The same lists.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** 7:00 PM / 10 MIN
- **Tips / common mistakes:** —

### 6.7 Buttons
- **What it is:** SAVE, CLOSE.
- **Type and options:** Buttons.
- **Required?** —
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

## 7. List columns reference

### 7.1 Class List columns

#### 7.1.1 Details
Eye icon.

#### 7.1.2 Date
Date range.

#### 7.1.3 Location
Short name.

#### 7.1.4 Zoom
Camera icon. Tooltip: "Classroom is linked to Zoom".

#### 7.1.5 Enrollment
n/max (%) bar.

#### 7.1.6 Time
Time.

#### 7.1.7 Status
COMPLETED, IN SESSION, OPEN, PENDING. A pop-up status select offers Please Select, Canceled, Complete, Open, Pending.

#### 7.1.8 Class ID#
ID.

#### 7.1.9 Type
Product.

#### 7.1.10 Location
Full name plus teacher list.

#### 7.1.11 Teacher
Warning: "One or more sessions do not have teacher assigned."

#### 7.1.12 Action
Edit, copy, clock icons, and an ATTENDANCE button.

### 7.2 ATTENDANCE — session list

#### 7.2.1 Class #
Class #

#### 7.2.2 Date
Date

#### 7.2.3 CR Status
CR Status

#### 7.2.4 Session #
Session #

#### 7.2.5 Attendance
Badge, e.g. NOT TAKEN.

#### 7.2.6 Select
Radio button that opens the session panel.

### 7.3 ATTENDANCE — student table

#### 7.3.1 Student
Student

#### 7.3.2 Certificate #
Certificate #

#### 7.3.3 [check]
[check]

#### 7.3.4 [check]
[check]

#### 7.3.5 MakeUp
MakeUp

#### 7.3.6 Delete Makeup
Delete Makeup

#### 7.3.7 Original CR#
Original CR#

#### 7.3.8 Score
Score

#### 7.3.9 Note
Note

#### 7.3.10 Details
Details

**Buttons:** REFINE SEARCH (FILTER/CLOSE), + ADD NEW, CREATE, CANCEL, SET SESSION TIMES, CLICK HERE TO CHECK, ATTENDANCE

## Sample customer questions (spoken-style answers)
- **"How do I set up a 10-session class?"** — "Go to New Class and choose Multi Session. Pick the classroom service, location, and teacher, choose Repetitive, set the start date, 10 total sessions, and the weekdays, then press Create."
- **"Open or Pending?"** — "Open classes are available for enrollment. Pending classes are not."
- **"Why the teacher warning?"** — "One or more sessions don't have a teacher assigned."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** change the page-specific options listed in the S doc.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/Read All/Read Own/View on this page.

Full details, option by option: **S22-classroom-settings**.

## Screenshots
- `42-class-list.png`: Class List
- `43-class-list-refine-search.png`: Refine Search
- `44-new-class-selector.png`: New Class selector
- `45-new-class-single-session.png`: Single session
- `46-new-class-multi-session.png`: Multi session
