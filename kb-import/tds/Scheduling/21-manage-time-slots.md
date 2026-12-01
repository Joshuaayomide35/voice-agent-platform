pages: manage-time-slots
# Manage Time Slots

**People ask this as:** time slots, open time slots, availability, instructor availability, manage time slots

**Page location:** Scheduling > Manage Time Slots > Bulk Appointment / Open Time Slots / Bulk Process
**Page URL:** https://www.tds.ms/CentralizeAdmin/Enrollment/ManageBulkAppointment

**How to get here:** Left menu: Scheduling > Manage Time Slots. Then expand Manage Time Slots and choose Open Time Slots.

![How to get here: Scheduling > Manage Time Slots](/kb-media/NAV-21-manage-time-slots.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Scheduling > Manage Time Slots
**URL pattern:** `…tab=manage_bulkappointments | manage_opentimeslot | bulk_processing`
**Page heading:** "Manage Time Slots". Tabs: APPOINTMENT BULK EDIT, OPEN TIME SLOTS, ACTIVITY LOGS, BULK PROCESS
**Screenshots:** `38-mts-bulk-edit.png`, `39-mts-open-time-slots.png`, `40-mts-open-slots-add-modal.png`, `41-mts-bulk-process.png`

> **Known gaps:** No slots were created and no bulk changes were run, so the results lists weren't captured. What happens after a Bulk Process filter isn't documented. There's no Activity Logs screenshot.

## 1. Purpose and when to use it in onboarding
This is where you create open time slots in batches (which students can book if they're shown in the Student Center), bulk-edit or move appointments, review logs, and bulk-process appointments.
**Order:** After Scheduler Settings, Staff, Vehicles, and Locations. Creating open slots is a key go-live step for self-scheduling *(general guidance)*.

## 2. Step-by-step walkthrough (open slots)
1. Go to **OPEN TIME SLOTS**, then **+ ADD NEW**.
2. Choose the Slot Type and Instructor, and leave Check Time Off ticked.
3. Choose Specific Dates or a Date Range (with weekdays).
4. Set the pickup and drop-off types, location, vehicle, and pickup text.
5. Set Show In Student Center to **YES** for self-scheduling.
6. Choose COMMON DURATION or SET INDIVIDUAL TIMES.
7. Click **CHECK AVAILABILITY**, then **CREATE EMPTY TIME SLOTS**.

## 3. Appointment Bulk Edit — filters

### 3.1 Instructor
- **What it is:** Filter.
- **Type and options:** Multi-select.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 3.2 Location
- **What it is:** Filter.
- **Type and options:** Multi-select.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 3.3 Select Date
- **What it is:** Dates.
- **Type and options:** Range picker (default today).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 3.4 Vehicle
- **What it is:** Filter.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 3.5 Time Filter
- **What it is:** Filter.
- **Type and options:** Any Time, Before Noon, After Noon, After 3pm.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 3.6 Status
- **What it is:** Filter.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 3.7 Weekdays
- **What it is:** Filter.
- **Type and options:** Days.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 3.8 BTW Subtype
- **What it is:** Filter.
- **Type and options:** Dropdown, (i) icon.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 3.9 Student Search
- **What it is:** Filter.
- **Type and options:** Text box (2 characters minimum), (i) icon.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 3.10 Appointment Type
- **What it is:** Filter.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 3.11 Displayed In Student Center
- **What it is:** Filter.
- **Type and options:** Please Select, Yes, No.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 3.12 Student 1 / Student 2
- **What it is:** Filter by student position *(general guidance)*.
- **Type and options:** Checkboxes.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 3.13 Product
- **What it is:** Filter.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

## 4. Appointment Bulk Edit — bulk update panel

### 4.1 Bulk — Instructor / Location / Displayed In Student Center / Vehicle
- **What it is:** New values for the selected appointments.
- **Type and options:** Dropdowns (shown after filtering).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Applied to the selected appointments.
- **Example:** —
- **Tips / common mistakes:** —

### 4.2 Bulk — Status
- **What it is:** New status.
- **Type and options:** Complete, Confirmed, Open, Pending, Web.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Bulk update.
- **Example:** —
- **Tips / common mistakes:** —

### 4.3 Bulk — Pickup Location & Notes
- **What it is:** New text.
- **Type and options:** Text.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Warning tooltip: if you type text in Pickup Location and/or Notes, it overrides the existing content for all selected appointments.
- **Example:** —
- **Tips / common mistakes:** Leave it blank unless you mean to overwrite.

### 4.4 Move Selected Appointments By
- **What it is:** Shifts the appointments in time.
- **Type and options:** Number (5–120) plus unit: Minutes, Hours, Days, Weeks.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Bulk reschedule.
- **Example:** —
- **Tips / common mistakes:** —

## 5. Open Time Slots — search

### 5.1 Search filters
- **What it is:** Find open slots.
- **Type and options:** Instructor, Location, Select Date, Vehicle, Time Filter, Displayed In Student Center, Weekdays, Appointment Type (Combined, Single D&O, Driver Only, Road Test, Single Student, Observer Only), each with an (i) icon.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** FILTER / CLEAR.
- **Example:** —
- **Tips / common mistakes:** —

## 6. ADD NEW OPEN TIME SLOTS modal

### 6.1 Open Slot Type
- **What it is:** The type of slot.
- **Type and options:** Dropdown.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Tooltip: "Select the correct slot type for this batch of open slots."
- **Example:** —
- **Tips / common mistakes:** —

### 6.2 Instructor
- **What it is:** The instructor.
- **Type and options:** Dropdown.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Tooltip: "Assign an instructor to this batch of open slots."
- **Example:** —
- **Tips / common mistakes:** —

### 6.3 Check Time Off
- **What it is:** Respects time off.
- **Type and options:** Checkbox (ticked by default).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Tooltip: "Check time off records for this instructor."
- **Example:** —
- **Tips / common mistakes:** —

### 6.4 Select Date
- **What it is:** Dates.
- **Type and options:** Radio: Specific Dates / Date Range. For a range, also Weekday Selection MON–SUN.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Tooltips: SPECIFIC DATES is easier for a handful of days, and DATE RANGE is best for the next several weeks or months.
- **Example:** —
- **Tips / common mistakes:** —

### 6.5 Pickup
- **What it is:** Who the slot is open to, by pickup type.
- **Type and options:** Checkboxes: Home, School Location Address, High School.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Tooltips: Home = students with a home address inside the location's geofence. School Location Address = all students, regardless of location. High School = students assigned to high schools inside the geofence.
- **Example:** —
- **Tips / common mistakes:** —

### 6.6 Dropoff
- **What it is:** Drop-off types.
- **Type and options:** The same 3 checkboxes.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** As for Pickup.
- **Example:** —
- **Tips / common mistakes:** —

### 6.7 Location
- **What it is:** The location or zone.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Tooltip: "Select the location/zone…"
- **Example:** —
- **Tips / common mistakes:** —

### 6.8 Vehicle (+ Show All Vehicles)
- **What it is:** Vehicle.
- **Type and options:** Dropdown plus checkbox.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Tooltip: "Select the vehicle…"
- **Example:** —
- **Tips / common mistakes:** —

### 6.9 Pickup location
- **What it is:** Pickup text.
- **Type and options:** Text (pre-filled from the Scheduler default).
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Tooltip: enter it only if it's the pickup for all slots in this batch.
- **Example:** —
- **Tips / common mistakes:** —

### 6.10 Dropoff location
- **What it is:** Drop-off text.
- **Type and options:** Text.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 6.11 Show In Student Center
- **What it is:** Portal visibility.
- **Type and options:** Yes/No (default No).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Tooltip: if you allow self-scheduling, choose YES to make the slots bookable in the student portal. NO keeps them admin/instructor only.
- **Example:** —
- **Tips / common mistakes:** A common mistake is leaving it at No, so students can't see the slots.

### 6.12 Products
- **What it is:** Products.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Tooltip: only used if Product Matching is part of your self-scheduling rules.
- **Example:** —
- **Tips / common mistakes:** —

### 6.13 Instructions1 / Instructions2
- **What it is:** Preset instructions.
- **Type and options:** Dropdowns.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 6.14 COMMON DURATION
- **What it is:** Even slots.
- **Type and options:** Toggle: Slots Per Day plus Slots Duration (5–120 min).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 6.15 SET INDIVIDUAL TIMES
- **What it is:** Custom times.
- **Type and options:** Toggle: Template select plus Start/Mid/End time rows.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

## 7. Activity Logs

### 7.1 Log Type
- **What it is:** Which log.
- **Type and options:** Appointment Bulk Edit Log / Open Time Slots Log.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Activity Logs tab.
- **Example:** —
- **Tips / common mistakes:** —

### 7.2 Activity Date
- **What it is:** Dates.
- **Type and options:** Date range.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

## 8. Bulk Process

### 8.1 Appointment Type
- **What it is:** Filter.
- **Type and options:** Driving Lessons, Road Test, Show All.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 8.2 Select Date
- **What it is:** Filter.
- **Type and options:** Date.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 8.3 Student Search
- **What it is:** Filter.
- **Type and options:** Text.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 8.4 Appointment Status
- **What it is:** Filter.
- **Type and options:** Select All, Pending, Confirmed, Web.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 8.5 Location (+ No Location Assigned)
- **What it is:** Filter.
- **Type and options:** Dropdown plus checkbox.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 8.6 Instructor
- **What it is:** Filter.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** FILTER, CLEAR, + ADD NEW, CHECK AVAILABILITY, CREATE EMPTY TIME SLOTS, CANCEL, EXPORT (logs)

## Sample customer questions (spoken-style answers)
- **"How do I let students book online?"** — "Create open time slots and set Show In Student Center to Yes."
- **"Specific dates or a date range?"** — "Specific dates is easier for a few days. A date range is best for weeks or months."
- **"How do I move a batch of lessons by an hour?"** — "In Appointment Bulk Edit, filter and select the lessons, then use Move Selected Appointments By one hour."
- **"Careful with bulk notes?"** — "Yes. Typing pickup or notes text overwrites those fields on every selected appointment."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** change the page-specific options listed in the S doc.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/Read All/Read Own/View on this page.

Full details, option by option: **S21-manage-time-slots-settings**.

## Screenshots
- `38-mts-bulk-edit.png`: Bulk Edit
- `39-mts-open-time-slots.png`: Open Time Slots
- `40-mts-open-slots-add-modal.png`: Add Open Time Slots
- `41-mts-bulk-process.png`: Bulk Process
