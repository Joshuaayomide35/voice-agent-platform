pages: manage-time-slots
# Manage Time Slots — page settings (gear)

**Settings for:** doc 21-manage-time-slots

**Page location:** Scheduling > Manage Time Slots > Bulk Appointment / Open Time Slots / Bulk Process

**Page URL:** https://www.tds.ms/CentralizeAdmin/Enrollment/ManageBulkAppointment

*Note: this link is session-specific and won't work for the user. Guide them by the menu path.*

*(Capture reference: gear-settings notes, page 25.)*

## 1. How to get here

1. Open the page: **Scheduling > Manage Time Slots > Bulk Appointment / Open Time Slots / Bulk Process**.
2. Click the blue **gear** icon at the **top right** of the page header, just right of the **LEARN MORE** button.
3. A small dropdown opens with: **Page Settings, User Rights**.
   - **Page Settings** opens the settings screen in a **new browser tab**.
   - **User Rights** opens a **USER RIGHTS** pop-up with SAVE and CLOSE buttons.

Nothing was saved or changed when these settings were captured.

## Known gaps

- The Page Settings screen was captured while still loading (spinner), so its options beyond the column-settings button are unknown.

## 2. Page Settings

Opens **Open Time Slots Settings** (`/CentralizeAdmin/OpenTimeSlotSettings/OpenTimeSlotSettings`).

### 2.1 OPEN TIME SLOT COLUMNS SETTING
- **What it is:** A button that opens the column settings for the open time slots list.
- **Type and options:** Button opening a column picker (contents not captured).
- **Current value in the test account:** Not recorded.
- **What it changes on the page:** Chooses which columns the Open Time Slots list shows.
- **When a school would want it:** When staff want a shorter or more useful slot list.
- **Example:** Hide a column nobody uses.
- **Tips:** The screen was captured while still loading; nothing else on it was recorded.

## 3. User Rights

The pop-up shows which staff types can do what on this page. Values in the test account:

**Tab: OPEN TIME SLOTS**

| Staff type | Add | Edit | View | Delete | Read Own | Read All |
|---|---|---|---|---|---|---|
| *(header select-all row)* | ✔ | ✔ | ✔ | ☐ | ☐ | ☐ |
| Office Manager | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Instructor | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Teacher | ✔ | ✔ | ✔ | ☐ | ✔ | ☐ |
| Instructor/Teacher | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Senior Admin | ✔ | ✔ | ✔ | ☐ | ☐ | ✔ |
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
