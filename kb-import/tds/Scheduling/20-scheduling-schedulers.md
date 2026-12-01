pages: scheduling-schedulers
# Scheduling — Schedulers

**People ask this as:** schedulers, instructor schedule, single instructor, multi instructor, book a lesson, calendar

**Page location:** Scheduling > Schedule as Student / Single Instructor / Multi Instructor / Non Graphical
**Page URL:** https://www.tds.ms/CentralizeAdmin/GraphicalScheduler/SingleInstructorScheduler

**How to get here:** Left menu: Scheduling > Single Instructor. Multi Instructor and Non Graphical are in the same list.

![How to get here: Scheduling > Single Instructor](/kb-media/NAV-20-scheduling-schedulers.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Scheduling > Schedule as Student / Single Instructor / Multi Instructor / Non Graphical
**URL pattern:** `…SchedulingTypeId=-3; tab=SI; tab=MI; tab=NGS`
**Page heading:** "Schedule Drives", "SINGLE INSTRUCTOR VIEW", "MULTI INSTRUCTOR VIEW", "Non Graphical Scheduler"
**Screenshots:** `33-schedule-as-student.png`, `34-single-instructor.png`, `35-single-instructor-time-off.png`, `36-multi-instructor.png`, `37-non-graphical.png`, `71-single-instructor-instructor-detail.png`, `72-single-instructor-slot-context-menu.png`, `73-create-appointment-combined.png`, `74-schedule-as-student-not-eligible.png`, `75-schedule-as-student-road-test-student.png`, `76-schedule-as-student-refine-search.png`

> **Known gaps:** Instructor Detail, the right-click menu, Create Combined Appointment, and Schedule as Student are now documented. Remaining gaps: the **other appointment-type windows** (Single D&O, Driver Only, Road Test, Open Time Slot, Single Student, Observer Only, Multiple) weren't opened. The Schedule as Student MY SCHEDULE tab, the SELECT menu, and the booking dialog weren't opened. Single Location, Multi Vehicle, Corporate Time Off, and Staff Appointment List weren't captured. Some dropdown options are test values. All records are test data.

**Scheduling sub-menu:** Schedule as Student, Single Instructor, Single Location, Multi Instructor, Multi Vehicle, Non Graphical, Manage Time Slots (Bulk Appointment, Open Time Slots, Bulk Process), Corporate Time Off, Staff Appointment List. (Single Location, Multi Vehicle, Corporate Time Off, and Staff Appointment List weren't captured.)

## 1. Purpose and when to use it in onboarding
These are the main booking tools: graphical calendars for one instructor or several, booking on a student's behalf, and a list-style (non-graphical) scheduler.
**Order:** Set up Staff, Vehicles, Locations, Services, and Scheduler Settings first. Then create open time slots (doc 21).

## 2. Step-by-step walkthrough
1. **Single Instructor:** choose the instructor, then **GET SCHEDULE**. Click a slot to create an appointment. Use **SET UNAVAILABILITY** for time off.
2. **Multi Instructor:** choose the instructors, then GET SCHEDULE.
3. **Schedule as Student:** type a name, then **SELECT STUDENT**.
4. **Non Graphical:** select a student, then search open slots and pick one.

## 3. Schedule as Student

### 3.1 Student Name
- **What it is:** The student to schedule for.
- **Type and options:** Autocomplete text box.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Tooltip: "Search students by Last Name, First Name or Middle Name." The calendar loads after you select a student.
- **Example:** (type a last name)
- **Tips / common mistakes:** —

### 3.2 SELECT STUDENT / CLEAR STUDENT
- **What it is:** Confirm or clear the student.
- **Type and options:** Buttons.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Loads the student's view (not exercised).
- **Example:** —
- **Tips / common mistakes:** —

## 4. Single Instructor

### 4.1 Mini calendar
- **What it is:** Pick a date.
- **Type and options:** Month calendar.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Moves the scheduler to that date.
- **Example:** —
- **Tips / common mistakes:** —

### 4.2 Select Instructor
- **What it is:** The instructor to view.
- **Type and options:** Dropdown (about 127 instructors).
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Required (shown in red).
- **Example:** —
- **Tips / common mistakes:** —

### 4.3 SEARCH STUDENT (OPTIONAL)
- **What it is:** Also show one student's appointments.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Tooltip: "Selected student's appointments will also be shown, regardless of staff assigned to appointment(s)."
- **Example:** —
- **Tips / common mistakes:** —

### 4.4 GET SCHEDULE
- **What it is:** Loads the schedule.
- **Type and options:** Button.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 4.5 SET UNAVAILABILITY
- **What it is:** Opens INSTRUCTOR TIME OFF.
- **Type and options:** Button.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 4.6 INSTRUCTOR DETAIL
- **What it is:** Shows instructor info.
- **Type and options:** Button.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Uses the Graphical Scheduler > Instructor Detail Settings *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.7 Views
- **What it is:** Calendar views.
- **Type and options:** Buttons: DAY, AGENDA, WORK WEEK, WEEK (default), MONTH, TIMELINE, plus TODAY, prev/next, and print.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Which views are on is controlled in Scheduler Settings > Graphical.
- **Example:** —
- **Tips / common mistakes:** —

## 5. INSTRUCTOR TIME OFF modal

### 5.1 Instructor
- **What it is:** The instructor taking time off.
- **Type and options:** Dropdown.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 5.2 Time Off Type
- **What it is:** The reason.
- **Type and options:** Dropdown: Floater, Holiday, Sick Day, Vacation, Other, Personal Day, Lunch Time, Classroom, Range, Extra Time Punch, Meeting, Maintenance, Travel, Regular, Car Service, Staff Training, Marketing, Admin.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Blocks the time on the scheduler. Probably appears in Staff Unavailability colors *(general guidance)*.
- **Example:** Vacation
- **Tips / common mistakes:** —

### 5.3 Date
- **What it is:** The day.
- **Type and options:** Date.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 5.4 Start Time
- **What it is:** Start.
- **Type and options:** Time (5-minute steps).
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 5.5 End Time
- **What it is:** End.
- **Type and options:** Time (5-minute steps).
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 5.6 Status
- **What it is:** The status of the time off.
- **Type and options:** Dropdown: Active, Deactivated, Pending.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** Active
- **Tips / common mistakes:** —

### 5.7 Notes
- **What it is:** Notes.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

## 6. Create-appointment modal (seen in the page code only)

### 6.1 Slot Type
- **What it is:** The appointment kind.
- **Type and options:** Dropdown: Create Combined Appointment (Driver and Observer); Create Single Appointment (Driver and Observer); Create Single Appointment (Driver Only); Create Road Test (Driver Only); Create Single Student Appointment (Driver and Observer); Create Single Appointment (Observer Only); Schedule Multiple Appointments.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Which ones appear is controlled by Scheduler Settings > Create Appointment Options.
- **Example:** —
- **Tips / common mistakes:** —

### 6.2 Number of Slots Per Day
- **What it is:** How many slots.
- **Type and options:** 1–15.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 6.3 Instructor
- **What it is:** Instructor.
- **Type and options:** Dropdown.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 6.4 Vehicle
- **What it is:** Vehicle.
- **Type and options:** Dropdown.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Can be made mandatory in Scheduler Settings.
- **Example:** —
- **Tips / common mistakes:** —

### 6.5 Location
- **What it is:** Location.
- **Type and options:** Dropdown.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 6.6 Staff
- **What it is:** Staff.
- **Type and options:** Dropdown.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 6.7 Status
- **What it is:** Appointment status.
- **Type and options:** Dropdown: Complete, Confirmed, Open, Pending, Web.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Status colors.
- **Example:** —
- **Tips / common mistakes:** —

### 6.8 Start / Mid / End / PU / DO Time
- **What it is:** Times, including pickup and drop-off.
- **Type and options:** Times.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 6.9 Product(s)
- **What it is:** The product the lesson uses.
- **Type and options:** Dropdown.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Product matching.
- **Example:** —
- **Tips / common mistakes:** —

### 6.10 Instructions 1 / 2
- **What it is:** Preset instructions.
- **Type and options:** Dropdowns.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** From Scheduler Settings.
- **Example:** —
- **Tips / common mistakes:** —

### 6.11 CR# + student selects
- **What it is:** Filter by class and pick students.
- **Type and options:** Filters.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Tooltips: "Filter Classroom for selecting student.", "Select student for creating appointment.", "Filter students for creating appointment(s)."
- **Example:** —
- **Tips / common mistakes:** —

### 6.12 Templates
- **What it is:** Appointment templates.
- **Type and options:** Save/update.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

## 7. Multi Instructor

### 7.1 Select Instructor(s)
- **What it is:** The instructors to show side by side.
- **Type and options:** Multi-select.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** One column per instructor. Grey means unavailable.
- **Example:** —
- **Tips / common mistakes:** —

### 7.2 Mini calendar
- **What it is:** A date.
- **Type and options:** Calendar with colored availability.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 7.3 SEARCH STUDENT (OPTIONAL) / GET SCHEDULE
- **What it is:** As in Single Instructor.
- **Type and options:** Text box plus button.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

## 8. Non Graphical Scheduler

### 8.1 SELECT dropdown / Student Name
- **What it is:** Find a student.
- **Type and options:** Dropdown plus text box.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Section 1, "SEARCH STUDENT".
- **Example:** —
- **Tips / common mistakes:** —

### 8.2 SELECT STUDENT / SHOW STUDENT DETAIL / CLEAR STUDENT
- **What it is:** —
- **Type and options:** Buttons.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 8.3 Advanced Search — Student Type
- **What it is:** —
- **Type and options:** Teen/Adult.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Filter.
- **Example:** —
- **Tips / common mistakes:** —

### 8.4 Advanced Search — Location
- **What it is:** —
- **Type and options:** Dropdown (92).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Filter.
- **Example:** —
- **Tips / common mistakes:** —

### 8.5 Advanced Search — BTW Status
- **What it is:** —
- **Type and options:** Cancelled, Complete, Confirmed, No Show, Pending, Web.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Filter.
- **Example:** —
- **Tips / common mistakes:** —

### 8.6 Advanced Search — Student
- **What it is:** —
- **Type and options:** Student.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Filter.
- **Example:** —
- **Tips / common mistakes:** —

### 8.7 Open slots — Select range
- **What it is:** —
- **Type and options:** Next 7 / 14 / 21 Days.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Section 2, "SEARCH OPEN TIME SLOTS".
- **Example:** —
- **Tips / common mistakes:** —

### 8.8 Open slots — Time
- **What it is:** —
- **Type and options:** AnyTime, Start Before Noon, Start After Noon.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Filter.
- **Example:** —
- **Tips / common mistakes:** —

### 8.9 Open slots — BTW Type
- **What it is:** —
- **Type and options:** BTW, Road Test.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Filter.
- **Example:** —
- **Tips / common mistakes:** —

### 8.10 Open slots — Weekdays
- **What it is:** —
- **Type and options:** MON–SAT.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Filter.
- **Example:** —
- **Tips / common mistakes:** —

### 8.11 Open slots — Location
- **What it is:** —
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Filter.
- **Example:** —
- **Tips / common mistakes:** —

### 8.12 Open slots — Instructor Selection
- **What it is:** —
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Filter.
- **Example:** —
- **Tips / common mistakes:** —

### 8.13 Open slots — Displayed In Student Center
- **What it is:** —
- **Type and options:** YES/NO.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Filter by portal visibility.
- **Example:** —
- **Tips / common mistakes:** —

### 8.14 Open slots — month calendar
- **What it is:** Pick a day.
- **Type and options:** Day circles.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

## 9. Single Instructor — Instructor Detail

### 9.1 Instructor Detail modal
- **What it is:** Read-only instructor info (you need to select an instructor first).
- **Type and options:** Fields: Staff Email, Name, Staff Code, Address, State, User Name, City, Assign to Location, Phone Other, Assign Vehicle; plus a Weekday / Time Start / Time End table (Sunday–Saturday, including DAY OFF). CLOSE button.
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** The data comes from the Staff record (doc 03) and its Working Hours.
- **Example:** —
- **Tips / common mistakes:** —

## 10. Single Instructor — slot right-click menu

### 10.1 Right-click menu (empty calendar cell)
- **What it is:** The menu for creating things in a slot.
- **Type and options:** Create Combined Appointment (Driver and Observer); Create Single Appointment (Driver and Observer); Create Single Appointment (Driver Only); Create Road Test (Driver Only); Create Open Time Slot; Create Single Student Appointment (Driver and Observer); Create Single Appointment (Observer Only); Schedule Multiple Appointments; Paste Last Copied Appointment (disabled); Paste Last Copied Unavailability (disabled).
- **Required?** —
- **What to enter:** Right-click a cell.
- **How it's used in the system:** A single click only selects the cell, and double-click did nothing. Which options show is controlled by Scheduler Settings > Create Appointment Options *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

## 11. Create Combined Appointment (Driver and Observer) window

### 11.1 Appointment Date
- **What it is:** Date.
- **Type and options:** Date picker (pre-filled with the slot's date).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 11.2 Start / Mid / End Time
- **What it is:** Times (Mid is the driver/observer switch *(general guidance)*).
- **Type and options:** 5-minute lists (pre-filled, e.g. 11:20 AM / 1:20 PM / 3:20 PM).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 11.3 Staff
- **What it is:** Instructor.
- **Type and options:** Dropdown (pre-filled).
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 11.4 Location
- **What it is:** Location.
- **Type and options:** Dropdown ("-- SELECT --", 92).
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 11.5 Vehicle (+ Show All Vehicles)
- **What it is:** Vehicle.
- **Type and options:** Dropdown plus checkbox.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** It can be made mandatory in Scheduler Settings.
- **Example:** —
- **Tips / common mistakes:** —

### 11.6 Status
- **What it is:** Appointment status.
- **Type and options:** Dropdown: -- Select --, Complete, Confirmed (default), Open, Pending, Web.
- **Required?** **Yes** (red *)
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 11.7 Show in Student Center
- **What it is:** Portal visibility.
- **Type and options:** Radio: Yes (default) / No.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 11.8 Student1 / Student2 search
- **What it is:** The students in each position.
- **Type and options:** Text box ("Enter at least two characters.") plus VIEW STUDENT DETAILS.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 11.9 Select in-car service
- **What it is:** The product for each student.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Product matching.
- **Example:** —
- **Tips / common mistakes:** —

### 11.10 Duration (Student 1)
- **What it is:** Duration.
- **Type and options:** Radio: 15 Minutes / 30 Minutes.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 11.11 Pickup / Dropoff text
- **What it is:** Locations.
- **Type and options:** Text (pre-filled from the Scheduler Settings defaults).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 11.12 Instruction 1 / Instruction 2
- **What it is:** Preset instructions.
- **Type and options:** Dropdowns (values come from Scheduler Settings; the ones captured are test values).
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 11.13 Notes Student 1 / Notes Student 2
- **What it is:** Notes.
- **Type and options:** Textareas.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 11.14 Hidden fields
- **What it is:** PU Time / DO Time selects, and a Product(s) multi-select (137 items).
- **Type and options:** In the page code.
- **Required?** —
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 11.15 Buttons
- **What it is:** SUBMIT / CANCEL. Confirmation: "Are you sure want to save appointment'?"
- **Type and options:** Buttons.
- **Required?** —
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

## 12. Schedule as Student — eligibility, booking view, Refine Search

### 12.1 Not-eligible banner
- **What it is:** Shown when the selected student can't book.
- **Type and options:** Red banner: "This student is not eligible for BTW Scheduling."
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Eligibility probably depends on the package and settings *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 12.2 Title + SELECT
- **What it is:** "Schedule My Road Test - <student>" with a SELECT dropdown.
- **Type and options:** Header (menu not captured).
- **Required?** —
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 12.3 Tabs
- **What it is:** MY SCHEDULE | SCHEDULE MY ROAD TEST.
- **Type and options:** Tabs (MY SCHEDULE not opened).
- **Required?** —
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 12.4 Click Here to View Scheduled Lessons
- **What it is:** Shows booked lessons.
- **Type and options:** Bar.
- **Required?** —
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 12.5 FILTER BY DATE
- **What it is:** A two-month calendar.
- **Type and options:** Legend: Available / Booked / Date unavailable or slots are not created. Buttons REFINE SEARCH, CLEAR SEARCH.
- **Required?** —
- **What to enter:** Pick a date.
- **How it's used in the system:** Open slots come from Manage Time Slots with Show In Student Center = Yes *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 12.6 REFINE SEARCH — Appointment Start Time
- **What it is:** Time filter.
- **Type and options:** Radio: Anytime, Start Before Noon, Start After Noon, Start After 3PM.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 12.7 REFINE SEARCH — Select Week Days
- **What it is:** Days.
- **Type and options:** Multi-select.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 12.8 REFINE SEARCH — Select Location
- **What it is:** Locations.
- **Type and options:** Multi-select.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 12.9 REFINE SEARCH — Select Instuctor [sic]
- **What it is:** Instructors.
- **Type and options:** Multi-select. Buttons SEARCH, CLOSE.
- **Required?** No
- **What to enter:** As needed.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

## 13. List columns reference

### 13.1 Non Graphical — Appointments table

#### 13.1.1 Student Name
Student Name

#### 13.1.2 Status
Status

#### 13.1.3 Appointment Date Time
Appointment Date Time

#### 13.1.4 Instructor
Instructor

#### 13.1.5 Position Type
Position Type

#### 13.1.6 Vehicle
Vehicle

#### 13.1.7 Type
Type

#### 13.1.8 Notes
Notes

#### 13.1.9 Location
Location

#### 13.1.10 PU Location
PU Location

#### 13.1.11 Instruction1
Instruction1

#### 13.1.12 Instruction2
Instruction2

#### 13.1.13 Dropoff Location
Dropoff Location

### 13.2 Non Graphical — Open slots results

#### 13.2.1 Select
Select

#### 13.2.2 Appointment Date Time
Appointment Date Time

#### 13.2.3 Status
Status

#### 13.2.4 Type
Type

#### 13.2.5 PU Location
PU Location

#### 13.2.6 Dropoff Location
Dropoff Location

#### 13.2.7 Notes
Notes

#### 13.2.8 Position Type
Position Type

#### 13.2.9 Instructor
Instructor

#### 13.2.10 Location
Location

#### 13.2.11 Instruction1
Instruction1

#### 13.2.12 Instruction2
Instruction2

### 13.3 Schedule as Student — AVAILABLE OPEN SLOTS

#### 13.3.1 Date
Date

#### 13.3.2 Location Address
Location Address

#### 13.3.3 Location
Location

#### 13.3.4 Pickup Location
Pickup Location

#### 13.3.5 Dropoff Location
Dropoff Location

#### 13.3.6 Seating (RoadTest)
Plus Appointment ID and Vehicle.

**Buttons:** GET SCHEDULE, SET UNAVAILABILITY (Save/Close), INSTRUCTOR DETAIL, SELECT/CLEAR STUDENT, SHOW STUDENT DETAIL, TODAY, print, LEARN MORE, gear

## Sample customer questions (spoken-style answers)
- **"How do I block an instructor's vacation?"** — "Open Single Instructor, choose the instructor, press Set Unavailability, choose Vacation, set the date and times, and save."
- **"How do I see all instructors at once?"** — "Use Multi Instructor, choose the instructors, and press Get Schedule."
- **"Can I book for a student like they would in the portal?"** — "Yes. Use Schedule as Student and select the student first."
- **"Is there a list view instead of a calendar?"** — "Yes. The Non Graphical scheduler."




## Page settings (gear)

Click the gear icon in the left panel under LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** use the shared screen documented in doc 11-scheduler-settings.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/Read All/Read Own/View on this page.

Full details, option by option: **S20-scheduling-schedulers-settings**.

## Screenshots
- `33-schedule-as-student.png`: Schedule as Student
- `34-single-instructor.png`: Single Instructor
- `35-single-instructor-time-off.png`: Instructor Time Off
- `36-multi-instructor.png`: Multi Instructor
- `37-non-graphical.png`: Non Graphical
