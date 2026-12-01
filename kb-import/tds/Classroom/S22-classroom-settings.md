pages: classroom
# Class List and New Class — page settings (gear)

**Settings for:** doc 22-classroom

**Page location:** Classroom > Class List / New Class

**Page URL:** https://www.tds.ms/CentralizeAdmin/Classroom/Classroom

*Note: this link is session-specific and won't work for the user. Guide them by the menu path.*

*(Capture reference: gear-settings notes, page 26.)*

## 1. How to get here

1. Open the page: **Classroom > Class List / New Class**.
2. Click the blue **gear** icon at the **top right** of the page header, just right of the **LEARN MORE** button.
3. A small dropdown opens with: **Page Settings, User Rights**.
   - **Page Settings** opens the settings screen in a **new browser tab**.
   - **User Rights** opens a **USER RIGHTS** pop-up with SAVE and CLOSE buttons.

Nothing was saved or changed when these settings were captured.

## 2. Page Settings

Opens **Classroom Listing Setting** (`/CentralizeAdmin/ClassroomSettings/ClassListColumnSettings`).

### 2.1 Classroom Session Durations
- **What it is:** The list of session lengths staff can pick when building classes.
- **Type and options:** Two-list picker with durations from 5 MIN up to 2 HR+.
- **Current value in the test account:** Not recorded (selection not legible).
- **What it changes on the page:** Durations moved to the selected list become choices for class sessions.
- **When a school would want it:** When your sessions always run a set length, like 2 hours.
- **Example:** Keep only 1 HR, 1.5 HR and 2 HR.
- **Tips:** Fewer choices means fewer mistakes.

### 2.2 Select default Status
- **What it is:** The status a new class starts with.
- **Type and options:** Dropdown (STATUS).
- **Current value in the test account:** Not recorded.
- **What it changes on the page:** Pre-fills the status on New Class.
- **When a school would want it:** If most classes should start Open (or Pending until reviewed).
- **Example:** Default to Pending so classes aren't bookable until checked.
- **Tips:** Open classes are available for enrollment; Pending are not (doc 22).

### 2.3 Enable Classroom Session Break Time
- **What it is:** Allows a break time on class sessions.
- **Type and options:** Checkbox.
- **Current value in the test account:** Checked.
- **What it changes on the page:** When on, sessions can include break time; when off, the break option isn't offered.
- **When a school would want it:** For long sessions with a scheduled break.
- **Example:** A 4-hour class with a 15-minute break.
- **Tips:** —

### 2.4 Past CR Session Range
- **What it is:** Default date range for past sessions on the class list.
- **Type and options:** Dropdown.
- **Current value in the test account:** LAST 1 WEEK.
- **What it changes on the page:** Sets how far back the list shows past sessions by default.
- **When a school would want it:** Lengthen it if staff often look up recent attendance.
- **Example:** LAST 1 MONTH.
- **Tips:** —

### 2.5 Future CR Session Range
- **What it is:** Default range for upcoming sessions.
- **Type and options:** Dropdown.
- **Current value in the test account:** ALL CLASSROOMS.
- **What it changes on the page:** Sets which upcoming classes show by default.
- **When a school would want it:** Shorten it if the list is too long.
- **Example:** Next 3 months.
- **Tips:** —

### 2.6 Enable Auto Numbering Of Session(s)
- **What it is:** Numbers sessions automatically.
- **Type and options:** Checkbox.
- **Current value in the test account:** Unchecked.
- **What it changes on the page:** When on, sessions get numbers automatically; when off, they don't.
- **When a school would want it:** Multi-session courses where students track Session 1, 2, 3.
- **Example:** A 10-session course numbered 1–10.
- **Tips:** —

### 2.7 Edit CR Size
- **What it is:** Appears to relate to editing class size *(general guidance; not confirmed)*.
- **Type and options:** Dropdown.
- **Current value in the test account:** PLEASE SELECT (not set).
- **What it changes on the page:** Its exact effect isn't documented.
- **When a school would want it:** —
- **Example:** —
- **Tips:** Confirm with support before changing.

### 2.8 Classroom List Column Setting
- **What it is:** Which columns the class list shows.
- **Type and options:** Drag lists Not Displaying / Displaying.
- **Current value in the test account:** Not Displaying: End Time. Displaying: Detailed CR Info View, Date, Location Code, Zoom, TotalEnrollmentPercentage, Session 1 Start Time, Status, Class #, Product Code, LocationName, Teacher and more.
- **What it changes on the page:** Columns in Displaying appear on Classroom > Class List.
- **When a school would want it:** Show End Time if staff need it; hide Zoom if you don't teach online.
- **Example:** Drag End Time to Displaying.
- **Tips:** —

### 2.9 Classroom info setting(s) / Classroom Attendance Setting(s)
- **What it is:** Links at the top to two more settings screens.
- **Type and options:** Links.
- **Current value in the test account:** Not opened.
- **What it changes on the page:** Not documented.
- **When a school would want it:** —
- **Example:** —
- **Tips:** Not captured.

## 3. User Rights

The pop-up shows which staff types can do what on this page. Values in the test account:

**Tab: (no tabs)**

| Staff type | Add | Edit | View | Delete | Read Own | Read All |
|---|---|---|---|---|---|---|
| *(header select-all row)* | ✔ | ✔ | ☐ | ☐ | ☐ | ☐ |
| Office Manager | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Instructor | ✔ | ✔ | ✔ | ☐ | ✔ | ✔ |
| Teacher | ✔ | ✔ | ☐ | ☐ | ✔ | ✔ |
| Instructor/Teacher | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Senior Admin | ✔ | ✔ | ✔ | ☐ | ✔ | ✔ |
| Junior Admin | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Senior Office Manager | ✔ | ✔ | ✔ | ✔ | ☐ | ✔ |
| Senior Instructor/Teacher | ✔ | ✔ | ✔ | ✔ | ✔ | ☐ |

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

### 3.3 View
- **What it is:** Lets that staff type open and see this page or tab.
- **Type and options:** A checkbox per staff type, plus a select-all box in the header.
- **What it changes:** Checked means that staff type can do it on this page; unchecked hides or blocks the action for them. *(general guidance)*
- **When a school would want it:** Untick it for staff types who shouldn't do this, for example so instructors can't change prices. *(general guidance)*
- **Tips:** Press SAVE in the modal, then CLOSE. The school-wide view of all pages is Configuration > User Rights (doc 59-user-rights).

### 3.4 Delete
- **What it is:** Lets that staff type remove records.
- **Type and options:** A checkbox per staff type, plus a select-all box in the header.
- **What it changes:** Checked means that staff type can do it on this page; unchecked hides or blocks the action for them. *(general guidance)*
- **When a school would want it:** Untick it for staff types who shouldn't do this, for example so instructors can't change prices. *(general guidance)*
- **Tips:** Press SAVE in the modal, then CLOSE. The school-wide view of all pages is Configuration > User Rights (doc 59-user-rights).

### 3.5 Read Own
- **What it is:** Limits that staff type to records assigned to or created by them.
- **Type and options:** A checkbox per staff type, plus a select-all box in the header.
- **What it changes:** Checked means that staff type can do it on this page; unchecked hides or blocks the action for them. *(general guidance)*
- **When a school would want it:** Untick it for staff types who shouldn't do this, for example so instructors can't change prices. *(general guidance)*
- **Tips:** Press SAVE in the modal, then CLOSE. The school-wide view of all pages is Configuration > User Rights (doc 59-user-rights).

### 3.6 Read All
- **What it is:** Lets that staff type see everyone's records, not just their own.
- **Type and options:** A checkbox per staff type, plus a select-all box in the header.
- **What it changes:** Checked means that staff type can do it on this page; unchecked hides or blocks the action for them. *(general guidance)*
- **When a school would want it:** Untick it for staff types who shouldn't do this, for example so instructors can't change prices. *(general guidance)*
- **Tips:** Press SAVE in the modal, then CLOSE. The school-wide view of all pages is Configuration > User Rights (doc 59-user-rights).

## 4. Screenshots
