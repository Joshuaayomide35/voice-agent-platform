pages: scheduling-schedulers
# Schedulers — page settings (gear)

**Settings for:** doc 20-scheduling-schedulers

**Page location:** Scheduling > Schedule as Student / Single Instructor / Multi Instructor / Non Graphical

**Page URL:** https://www.tds.ms/CentralizeAdmin/GraphicalScheduler/SingleInstructorScheduler

*Note: this link is session-specific and won't work for the user. Guide them by the menu path.*

*(Capture reference: gear-settings notes, page 24.)*

## 1. How to get here

1. Open the page: **Scheduling > Schedule as Student / Single Instructor / Multi Instructor / Non Graphical**.
2. Click the blue **gear** icon in the **left panel**, below the buttons (Get Schedule / Set Unavailability / Instructor Detail), under **LEARN MORE**. Scheduler pages have no gear at the top right.
3. A small dropdown opens with: **Page Settings, User Rights**.
   - **Page Settings** opens the settings screen in a **new browser tab**.
   - **User Rights** opens a **USER RIGHTS** pop-up with SAVE and CLOSE buttons.

Nothing was saved or changed when these settings were captured.

## Known gaps

- Captured on Single Instructor; Multi Instructor and Non Graphical were noted as similar but not captured separately.

## 2. Page Settings

Page Settings opens the full **Scheduler Settings** page (/CentralizeAdmin/GraphicalSchedulerSettings/LoadDefaultSettingsView), the same page as Configuration > Scheduler Settings, with the GENERAL SETTINGS and GRAPHICAL SCHEDULER SETTINGS tabs. Values seen in the test account: Enable Zip Code Coverage Filter (checked), Enable Location Coverage Filter (checked), Teen/Adult Default Filter (ZIP CODE), Default Pickup Location Text ("High School - East Parking"), Default Drop off Location Text ("Main Campus - Building A"), Show Instructions (checked), Show Student Appt. Observation Selection (Yes), Page Size For Appts (50), Cancellation Hours (24). Every option is documented field by field in doc 11.

See **doc 11-scheduler-settings** for every option on that screen.

## 3. User Rights

The pop-up shows which staff types can do what on this page. Values in the test account:

**Tab: (no tabs)**

| Staff type | Add | Edit | View | Delete | Read Own | Read All |
|---|---|---|---|---|---|---|
| *(header select-all row)* | ☐ | ✔ | ✔ | ☐ | ☐ | ☐ |
| Office Manager | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Instructor | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Teacher | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Instructor/Teacher | ☐ | ✔ | ✔ | ☐ | ☐ | ✔ |
| Senior Admin | ✔ | ✔ | ✔ | ✔ | ☐ | ✔ |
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
