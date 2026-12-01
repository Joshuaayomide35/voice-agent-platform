pages: scheduler
# Scheduler Settings

**People ask this as:** scheduler settings, booking rules, lesson scheduling rules, cancellation window

**Page location:** Configuration > Scheduler Settings
**Page URL:** https://www.tds.ms/CentralizeAdmin/GraphicalSchedulerSettings/LoadDefaultSettingsView

**How to get here:** Left menu: Configuration > Scheduler Settings.

![How to get here: Configuration > Scheduler Settings](/kb-media/NAV-11-scheduler-settings.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Configuration > Scheduler Settings
**URL pattern:** `/CentralizeAdmin/GraphicalSchedulerSettings/LoadDefaultSettingsView?encID=...&tab=SchedulerSettings`
**Page heading:** "Settings" > SCHEDULER SETTINGS. Sub-tabs: GENERAL SETTINGS, GRAPHICAL SCHEDULER SETTINGS
**Screenshots:** `11-scheduler-settings-general-fullpage.png`, `11-scheduler-settings-graphical-fullpage.png`

> **Known gaps:** Most checkboxes are only explained by their label, so their exact effects weren't documented. The (i) tooltips on the dual-list sections weren't read. The options in the five Graphical detail lists weren't captured. CAdmin/C-Admin and CSM aren't defined, though one tooltip says "This setting applies to both CAdmin and CSM". Not saved. The values shown are the current captured account's, not defaults.

**Settings-page dropdown (top): Please Select Settings, Account Settings, Scheduler Settings, User Rights, Zip Codes.**

## 1. Purpose and when to use it in onboarding
This page controls how scheduling works: coverage filters, what shows on appointment boxes, cancellation and no-show charges, appointment types and durations, behaviour rules, student-portal self-scheduling limits, and calendar colors and views.
**Order:** After Locations (coverage, travel time), Staff, and Vehicles (colors), and after Account Settings (hours, increments). Do it before you go live with scheduling.

## 2. Step-by-step walkthrough
1. Go to Configuration > **Scheduler Settings**.
2. On **GENERAL SETTINGS**, set the coverage filters, default pickup and drop-off text, and instructions.
3. Choose the box display fields (1–10 each).
4. Set your cancellation and no-show policy.
5. Choose the color source for each view, the appointment types allowed, and default durations.
6. Go through Other Settings.
7. Set the student portal limits for Teen, Adult, and Road Test.
8. Click **SAVE**.
9. On **GRAPHICAL SCHEDULER SETTINGS**, set the colors, student detail fields, views, row height, and week start.
10. Click **SAVE**.

## 3. General Settings — Appointment Settings (left column)

### 3.1 Enable Zip Code Coverage Filter
- **What it is:** An on/off option: "Enable Zip Code Coverage Filter".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Filters scheduling by the ZIP coverage set on Locations (Area Coverage) *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 3.2 Enable Location Coverage Filter
- **What it is:** An on/off option: "Enable Location Coverage Filter".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Filters scheduling by location coverage *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 3.3 Teen Default Filter
- **What it is:** The default filter for teen scheduling.
- **Type and options:** Dropdown: None, Location, Zip Code.
- **Required?** No (no required markers on this page)
- **What to enter:** Pick one.
- **How it's used in the system:** The default coverage filter for teen students *(general guidance)*.
- **Example:** Zip Code
- **Tips / common mistakes:** —

### 3.4 Adult Default Filter
- **What it is:** The default filter for adult scheduling.
- **Type and options:** Dropdown: None, Location, Zip Code.
- **Required?** No (no required markers on this page)
- **What to enter:** Pick one.
- **How it's used in the system:** Same as Teen, for adults *(general guidance)*.
- **Example:** Zip Code
- **Tips / common mistakes:** —

### 3.5 Default Pickup Location Text
- **What it is:** The default pickup text on appointments.
- **Type and options:** Text box.
- **Required?** No (no required markers on this page)
- **What to enter:** e.g. a school or office name.
- **How it's used in the system:** Pre-fills the appointment pickup location *(general guidance)*.
- **Example:** Main Office – Front Lot
- **Tips / common mistakes:** —

### 3.6 Default Drop off Location Text
- **What it is:** The default drop-off text.
- **Type and options:** Text box.
- **Required?** No (no required markers on this page)
- **What to enter:** A location.
- **How it's used in the system:** Pre-fills drop-off *(general guidance)*.
- **Example:** Main Office
- **Tips / common mistakes:** —

### 3.7 Show Instructions
- **What it is:** An on/off option: "Show Instructions".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Shows the Special Instructions fields on appointments *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 3.8 Special Instructions 1
- **What it is:** A list of preset instruction texts.
- **Type and options:** Dropdown of instruction texts, with ADD NEW and REMOVE buttons.
- **Required?** No (no required markers on this page)
- **What to enter:** Add your standard instructions.
- **How it's used in the system:** Picked on appointments. Can override colors (see Graphical > Override color coding) *(general guidance)*.
- **Example:** "Bring permit"
- **Tips / common mistakes:** —

### 3.9 Special Instructions 2
- **What it is:** A second list of instructions.
- **Type and options:** Dropdown with ADD NEW and REMOVE.
- **Required?** No (no required markers on this page)
- **What to enter:** Add instructions.
- **How it's used in the system:** As above *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.10 Show Student Appnt. Observation Selection
- **What it is:** Shows the observation choice on student appointments.
- **Type and options:** Checkbox labelled Yes.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to show.
- **How it's used in the system:** Observation is when a student rides along as an observer *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.11 Page Size For Appts
- **What it is:** How many appointments per page.
- **Type and options:** Dropdown: 10, 15, 20, 25, 35, 50.
- **Required?** No (no required markers on this page)
- **What to enter:** A number.
- **How it's used in the system:** Paging on appointment lists *(general guidance)*.
- **Example:** 25
- **Tips / common mistakes:** —

### 3.12 BTW Appnt. Box Data Display
- **What it is:** The fields shown on behind-the-wheel appointment boxes.
- **Type and options:** Dual listbox with up/down order buttons. Pick at least 1 and at most 10. Options include Dropoff/Pickup Time, Pickup/Drop Off Location, Parent Email/Phone, Instructions 1/2, RT Vehicle Type, Package Name, Student Balance, Location, Student Home Phone/Cell/Email/City/Address/Zip, Notes, Lesson Notes, Instructor, Start/End Time, Driver, High School, Permit Issued/Expiration Date, Appointment Status/Type/Date, Vehicle, CR Number, Permit/DL Number, DOB, Age, Lesson#, Road Test Result.
- **Required?** No (no required markers on this page)
- **What to enter:** Choose and order up to 10 fields.
- **How it's used in the system:** What shows on the calendar box.
- **Example:** Appointment Status, Vehicle, Pickup Location
- **Tips / common mistakes:** —

### 3.13 RT Appnt. Box Data Display
- **What it is:** The fields shown on road-test appointment boxes.
- **Type and options:** As for BTW (1–10 fields).
- **Required?** No (no required markers on this page)
- **What to enter:** Choose up to 10.
- **How it's used in the system:** Road-test boxes.
- **Example:** Driver, Road Test Result
- **Tips / common mistakes:** —

### 3.14 CR Session Box Data Display
- **What it is:** The fields shown on classroom session boxes.
- **Type and options:** Dual listbox (1–10): CR Product, Status, SessionDate, LocationName, Instructor, CR#, Session#, # of students enrolled.
- **Required?** No (no required markers on this page)
- **What to enter:** Choose up to 10.
- **How it's used in the system:** Classroom boxes.
- **Example:** CR#, Session#, # of students enrolled
- **Tips / common mistakes:** —

### 3.15 Cancellation Chargeable
- **What it is:** Whether late cancellations are charged.
- **Type and options:** Radio: Yes / No.
- **Required?** No (no required markers on this page)
- **What to enter:** Your policy.
- **How it's used in the system:** Turns on cancellation charges *(general guidance)*.
- **Example:** Yes
- **Tips / common mistakes:** —

### 3.16 No Show Chargeable
- **What it is:** Whether no-shows are charged.
- **Type and options:** Radio: Yes / No.
- **Required?** No (no required markers on this page)
- **What to enter:** Your policy.
- **How it's used in the system:** Turns on no-show charges *(general guidance)*.
- **Example:** Yes
- **Tips / common mistakes:** —

### 3.17 Cancellation Hours
- **What it is:** How much notice is needed to cancel without a charge.
- **Type and options:** Text box (hours).
- **Required?** No (no required markers on this page)
- **What to enter:** A number of hours.
- **How it's used in the system:** Cancelling inside this window counts as late *(general guidance)*.
- **Example:** 24
- **Tips / common mistakes:** —

### 3.18 Cancellation Charges ($)
- **What it is:** The late-cancellation fee.
- **Type and options:** Radio: Fixed Rate / Hourly Rate, plus an amount ($) "Per Drive".
- **Required?** No (no required markers on this page)
- **What to enter:** A rate type and amount.
- **How it's used in the system:** Charged on late cancellations *(general guidance)*.
- **Example:** Fixed Rate, $50.00 per drive
- **Tips / common mistakes:** —

### 3.19 No Show Charges ($)
- **What it is:** The no-show fee.
- **Type and options:** Same as cancellation charges.
- **Required?** No (no required markers on this page)
- **What to enter:** Rate type and amount.
- **How it's used in the system:** Charged on no-shows *(general guidance)*.
- **Example:** Fixed Rate, $50.00
- **Tips / common mistakes:** —

### 3.20 Show Location
- **What it is:** An on/off option: "Show Location".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 3.21 Apply Late Cancellation Charges (Observer Only)
- **What it is:** An on/off option: "Apply Late Cancellation Charges (Observer Only)".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 3.22 Apply No Show Charges (Observer Only)
- **What it is:** An on/off option: "Apply No Show Charges (Observer Only)".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 3.23 Enable No Show Button For Observer Portion
- **What it is:** An on/off option: "Enable No Show Button For Observer Portion".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

## 4. General Settings — right column (colors, appointment types, durations, Other Settings)

### 4.1 Appointment color setting — Single Instructor View
- **What it is:** Where appointment colors come from in the Single Instructor View view.
- **Type and options:** Dropdown: Please Select, Settings From Staff Info, Settings From Location Info, Settings From Vehicle Info.
- **Required?** No (no required markers on this page)
- **What to enter:** A source.
- **How it's used in the system:** Uses the Appointment Color set on Staff, Locations, or Vehicles.
- **Example:** Settings From Staff Info
- **Tips / common mistakes:** Make sure you've set colors on the source records.

### 4.2 Appointment color setting — Multi Instructors View
- **What it is:** Where appointment colors come from in the Multi Instructors View view.
- **Type and options:** Dropdown: Please Select, Settings From Staff Info, Settings From Location Info, Settings From Vehicle Info.
- **Required?** No (no required markers on this page)
- **What to enter:** A source.
- **How it's used in the system:** Uses the Appointment Color set on Staff, Locations, or Vehicles.
- **Example:** Settings From Staff Info
- **Tips / common mistakes:** Make sure you've set colors on the source records.

### 4.3 Appointment color setting — Single Location View
- **What it is:** Where appointment colors come from in the Single Location View view.
- **Type and options:** Dropdown: Please Select, Settings From Staff Info, Settings From Location Info, Settings From Vehicle Info.
- **Required?** No (no required markers on this page)
- **What to enter:** A source.
- **How it's used in the system:** Uses the Appointment Color set on Staff, Locations, or Vehicles.
- **Example:** Settings From Staff Info
- **Tips / common mistakes:** Make sure you've set colors on the source records.

### 4.4 Appointment color setting — Multi Vehicle View
- **What it is:** Where appointment colors come from in the Multi Vehicle View view.
- **Type and options:** Dropdown: Please Select, Settings From Staff Info, Settings From Location Info, Settings From Vehicle Info.
- **Required?** No (no required markers on this page)
- **What to enter:** A source.
- **How it's used in the system:** Uses the Appointment Color set on Staff, Locations, or Vehicles.
- **Example:** Settings From Staff Info
- **Tips / common mistakes:** Make sure you've set colors on the source records.

### 4.5 Create Appointment Options — Combined (Driver and Observer)
- **What it is:** An on/off option: "Create Appointment Options — Combined (Driver and Observer)".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Lets staff create "Combined (Driver and Observer)" appointments *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.6 Create Appointment Options — Single (Driver and Observer)
- **What it is:** An on/off option: "Create Appointment Options — Single (Driver and Observer)".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Lets staff create "Single (Driver and Observer)" appointments *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.7 Create Appointment Options — Single (Driver Only)
- **What it is:** An on/off option: "Create Appointment Options — Single (Driver Only)".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Lets staff create "Single (Driver Only)" appointments *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.8 Create Appointment Options — Road Test (Driver Only)
- **What it is:** An on/off option: "Create Appointment Options — Road Test (Driver Only)".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Lets staff create "Road Test (Driver Only)" appointments *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.9 Create Appointment Options — Open Time Slot
- **What it is:** An on/off option: "Create Appointment Options — Open Time Slot".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Lets staff create "Open Time Slot" appointments *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.10 Create Appointment Options — Single Student Appointment (Driver and Observer)
- **What it is:** An on/off option: "Create Appointment Options — Single Student Appointment (Driver and Observer)".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Lets staff create "Single Student Appointment (Driver and Observer)" appointments *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.11 Create Appointment Options — Single Appointment (Observer Only)
- **What it is:** An on/off option: "Create Appointment Options — Single Appointment (Observer Only)".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Lets staff create "Single Appointment (Observer Only)" appointments *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.12 Create Appointment Options — Schedule Multiple Appointments
- **What it is:** An on/off option: "Create Appointment Options — Schedule Multiple Appointments".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Lets staff create "Schedule Multiple Appointments" appointments *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.13 Default Appointment Duration — Combined Appointment (Driver and Observer)
- **What it is:** The default length for Combined Appointment (Driver and Observer) appointments.
- **Type and options:** Dropdown: 10, 15, 30, 40, 45, 60, 80, 90, 120, 160, 165, 180, 240 minutes.
- **Required?** No (no required markers on this page)
- **What to enter:** Your usual length.
- **How it's used in the system:** Pre-fills the duration when you create that kind of appointment.
- **Example:** 120
- **Tips / common mistakes:** —

### 4.14 Default Appointment Duration — Single Appointment (Driver and Observer)
- **What it is:** The default length for Single Appointment (Driver and Observer) appointments.
- **Type and options:** Dropdown: 10, 15, 30, 40, 45, 60, 80, 90, 120, 160, 165, 180, 240 minutes.
- **Required?** No (no required markers on this page)
- **What to enter:** Your usual length.
- **How it's used in the system:** Pre-fills the duration when you create that kind of appointment.
- **Example:** 120
- **Tips / common mistakes:** —

### 4.15 Default Appointment Duration — Single Appointment (Driver Only)
- **What it is:** The default length for Single Appointment (Driver Only) appointments.
- **Type and options:** Dropdown: 10, 15, 30, 40, 45, 60, 80, 90, 120, 160, 165, 180, 240 minutes.
- **Required?** No (no required markers on this page)
- **What to enter:** Your usual length.
- **How it's used in the system:** Pre-fills the duration when you create that kind of appointment.
- **Example:** 120
- **Tips / common mistakes:** —

### 4.16 Default Appointment Duration — Road Test (Driver Only)
- **What it is:** The default length for Road Test (Driver Only) appointments.
- **Type and options:** Dropdown: 10, 15, 30, 40, 45, 60, 80, 90, 120, 160, 165, 180, 240 minutes.
- **Required?** No (no required markers on this page)
- **What to enter:** Your usual length.
- **How it's used in the system:** Pre-fills the duration when you create that kind of appointment.
- **Example:** 120
- **Tips / common mistakes:** —

### 4.17 Default Appointment Duration — Single Student Appointment (Driver and Observer)
- **What it is:** The default length for Single Student Appointment (Driver and Observer) appointments.
- **Type and options:** Dropdown: 10, 15, 30, 40, 45, 60, 80, 90, 120, 160, 165, 180, 240 minutes. Separate Driving Time and Observation Time selects.
- **Required?** No (no required markers on this page)
- **What to enter:** Your usual length.
- **How it's used in the system:** Pre-fills the duration when you create that kind of appointment.
- **Example:** 120
- **Tips / common mistakes:** —

### 4.18 Default Appointment Duration — Single Student Appointment (Observer Only)
- **What it is:** The default length for Single Student Appointment (Observer Only) appointments.
- **Type and options:** Dropdown: 10, 15, 30, 40, 45, 60, 80, 90, 120, 160, 165, 180, 240 minutes.
- **Required?** No (no required markers on this page)
- **What to enter:** Your usual length.
- **How it's used in the system:** Pre-fills the duration when you create that kind of appointment.
- **Example:** 120
- **Tips / common mistakes:** —

### 4.19 Other Settings — Allow double Book for Vehicle
- **What it is:** An on/off option: "Other Settings — Allow double Book for Vehicle".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** Leave it off unless you really share resources *(general guidance)*.

### 4.20 Other Settings — Allow double Book for Instructor
- **What it is:** An on/off option: "Other Settings — Allow double Book for Instructor".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** Leave it off unless you really share resources *(general guidance)*.

### 4.21 Other Settings — Add Staff Unavailability
- **What it is:** An on/off option: "Other Settings — Add Staff Unavailability".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.22 Other Settings — Show Staff Detail
- **What it is:** An on/off option: "Other Settings — Show Staff Detail".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.23 Other Settings — Show Pickup/Dropoff Time
- **What it is:** An on/off option: "Other Settings — Show Pickup/Dropoff Time".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.24 Other Settings — Vehicle is Mandatory
- **What it is:** An on/off option: "Other Settings — Vehicle is Mandatory".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.25 Other Settings — Show Complete Status
- **What it is:** An on/off option: "Other Settings — Show Complete Status".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.26 Other Settings — Location is Mandatory
- **What it is:** An on/off option: "Other Settings — Location is Mandatory".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.27 Other Settings — Pickup Location is Mandatory
- **What it is:** An on/off option: "Other Settings — Pickup Location is Mandatory".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.28 Other Settings — Show Dropoff Location
- **What it is:** An on/off option: "Other Settings — Show Dropoff Location".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.29 Other Settings — Show Late Cancel Appointments
- **What it is:** An on/off option: "Other Settings — Show Late Cancel Appointments".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.30 Other Settings — Show All Cancelled Appointments
- **What it is:** An on/off option: "Other Settings — Show All Cancelled Appointments".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.31 Other Settings — Highlight Current Time
- **What it is:** An on/off option: "Other Settings — Highlight Current Time".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.32 Other Settings — Show Previous Lesson Notes
- **What it is:** An on/off option: "Other Settings — Show Previous Lesson Notes".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.33 Other Settings — Search Student By Name Or By Classroom
- **What it is:** An on/off option: "Other Settings — Search Student By Name Or By Classroom".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.34 Other Settings — Show Product Matching (Graphical Scheduler)
- **What it is:** An on/off option: "Other Settings — Show Product Matching (Graphical Scheduler)".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.35 Other Settings — Product Matching (Graphical Scheduler) is Mandatory
- **What it is:** An on/off option: "Other Settings — Product Matching (Graphical Scheduler) is Mandatory".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.36 Other Settings — Allow Pending/Confirmed/Web status appointments without student assigned
- **What it is:** An on/off option: "Other Settings — Allow Pending/Confirmed/Web status appointments without student assigned".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.37 Other Settings — Do Not Clear Pickup Location On Cancel/Reschedule
- **What it is:** An on/off option: "Other Settings — Do Not Clear Pickup Location On Cancel/Reschedule".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.38 Other Settings — Do Not Clear Dropoff Location On Cancel/Reschedule
- **What it is:** An on/off option: "Other Settings — Do Not Clear Dropoff Location On Cancel/Reschedule".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.39 Other Settings — Do Not Clear Appointment Notes On Cancel/Reschedule
- **What it is:** An on/off option: "Other Settings — Do Not Clear Appointment Notes On Cancel/Reschedule".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.40 Other Settings — Do Not Clear Instruction 1 On Cancel/Reschedule
- **What it is:** An on/off option: "Other Settings — Do Not Clear Instruction 1 On Cancel/Reschedule".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.41 Other Settings — Do Not Clear Instruction 2 On Cancel/Reschedule
- **What it is:** An on/off option: "Other Settings — Do Not Clear Instruction 2 On Cancel/Reschedule".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.42 Other Settings — Allow admin staff to schedule outside of instructor working hours
- **What it is:** An on/off option: "Other Settings — Allow admin staff to schedule outside of instructor working hours".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.43 Other Settings — Enable enrollment on graphical scheduler
- **What it is:** An on/off option: "Other Settings — Enable enrollment on graphical scheduler".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.44 Other Settings — Enable payment on graphical scheduler
- **What it is:** An on/off option: "Other Settings — Enable payment on graphical scheduler".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.45 Other Settings — Show Staff Code On Multi Instructors View
- **What it is:** An on/off option: "Other Settings — Show Staff Code On Multi Instructors View".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.46 Other Settings — Show Evaluations Tab
- **What it is:** An on/off option: "Other Settings — Show Evaluations Tab".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.47 Other Settings — Auto Open Status For Partial Appointment Change For Combined Appointment
- **What it is:** An on/off option: "Other Settings — Auto Open Status For Partial Appointment Change For Combined Appointment".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.48 Other Settings — No New Open Time Slot on Marking No Show
- **What it is:** An on/off option: "Other Settings — No New Open Time Slot on Marking No Show".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.49 Other Settings — Swap Component On Appointments
- **What it is:** An on/off option: "Other Settings — Swap Component On Appointments".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.50 Other Settings — Travel Time Feature
- **What it is:** An on/off option: "Other Settings — Travel Time Feature".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Probably uses the Travel Time setting on Locations (15/30) *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.51 Other Settings — Display warning message when staff schedules 2nd BTW appointment per student, per day
- **What it is:** An on/off option: "Other Settings — Display warning message when staff schedules 2nd BTW appointment per student, per day".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Tooltip: Applies to the C-Admin graphical schedulers and the non-graphical scheduling page. When enabled, a warning appears on submit: "[StudentName] already has [ScheduledApptCount] scheduled appointment(s) on this date. Are you sure you want to proceed…?" Statuses counted: Confirmed, Pending, Completed.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.52 Other Settings — Disable Drag & Drop / Resize
- **What it is:** An on/off option: "Other Settings — Disable Drag & Drop / Resize".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.53 Other Settings — Display warning if the student DL/Permit# is missing or expired, or outstanding balance
- **What it is:** An on/off option: "Other Settings — Display warning if the student DL/Permit# is missing or expired, or outstanding balance".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Tooltip: "Applies to C-Admin graphical schedulers: When enabled, a warning message is displayed upon submission if the student DL/Permit# is missing or expired, or if there is an outstanding account balance."
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.54 Other Settings — Allow admin user to disable cancellation email
- **What it is:** An on/off option: "Other Settings — Allow admin user to disable cancellation email".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Changes scheduler behaviour as the label describes *(general guidance)*. The exact effect wasn't documented beyond the label.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 4.55 Splitter Width
- **What it is:** The width of the scheduler's side panel.
- **Type and options:** Slider from 150px to 400px (shown at 200px).
- **Required?** No (no required markers on this page)
- **What to enter:** Drag to set it.
- **How it's used in the system:** Layout only.
- **Example:** 200px
- **Tips / common mistakes:** —

## 5. General Settings — Scheduling Settings for Student Portal

### 5.1 Teen — Min # of Days Between Lessons
- **What it is:** The minimum gap between self-booked teen lessons.
- **Type and options:** Number box, plus an Include Observation checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Days (e.g. 0 or 1).
- **How it's used in the system:** Tooltip on the section: "These settings apply to the self-scheduling pages in the Student Portal, the Schedule as Student page in the Admin Portal and the Schedule Lessons page in the Instructor/Teacher Portal."
- **Example:** 1
- **Tips / common mistakes:** —

### 5.2 Teen — Max# of Scheduled Lessons
- **What it is:** The maximum number of future teen lessons a student can book.
- **Type and options:** Number box, plus an Include Observation checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** A number.
- **How it's used in the system:** Tooltip on the section: "These settings apply to the self-scheduling pages in the Student Portal, the Schedule as Student page in the Admin Portal and the Schedule Lessons page in the Instructor/Teacher Portal."
- **Example:** 3
- **Tips / common mistakes:** —

### 5.3 Teen — Include Observation
- **What it is:** Whether observation lessons count toward the min/max limits.
- **Type and options:** Checkbox (one next to each limit).
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to count them.
- **How it's used in the system:** Applies the limits to observation lessons too *(general guidance)*.
- **Example:** Ticked
- **Tips / common mistakes:** —

### 5.4 Adult — Min # of Days Between Lessons
- **What it is:** The minimum gap between self-booked adult lessons.
- **Type and options:** Number box, plus an Include Observation checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Days (e.g. 0 or 1).
- **How it's used in the system:** Tooltip on the section: "These settings apply to the self-scheduling pages in the Student Portal, the Schedule as Student page in the Admin Portal and the Schedule Lessons page in the Instructor/Teacher Portal."
- **Example:** 1
- **Tips / common mistakes:** —

### 5.5 Adult — Max# of Scheduled Lessons
- **What it is:** The maximum number of future adult lessons a student can book.
- **Type and options:** Number box, plus an Include Observation checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** A number.
- **How it's used in the system:** Tooltip on the section: "These settings apply to the self-scheduling pages in the Student Portal, the Schedule as Student page in the Admin Portal and the Schedule Lessons page in the Instructor/Teacher Portal."
- **Example:** 3
- **Tips / common mistakes:** —

### 5.6 Adult — Include Observation
- **What it is:** Whether observation lessons count toward the min/max limits.
- **Type and options:** Checkbox (one next to each limit).
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to count them.
- **How it's used in the system:** Applies the limits to observation lessons too *(general guidance)*.
- **Example:** Ticked
- **Tips / common mistakes:** —

### 5.7 Road Test — Min # of Days Between Lessons
- **What it is:** The minimum gap between self-booked road test lessons.
- **Type and options:** Number box, plus an Include Observation checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Days (e.g. 0 or 1).
- **How it's used in the system:** Tooltip on the section: "These settings apply to the self-scheduling pages in the Student Portal, the Schedule as Student page in the Admin Portal and the Schedule Lessons page in the Instructor/Teacher Portal."
- **Example:** 1
- **Tips / common mistakes:** —

### 5.8 Road Test — Max# of Scheduled Lessons
- **What it is:** The maximum number of future road test lessons a student can book.
- **Type and options:** Number box, plus an Include Observation checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** A number.
- **How it's used in the system:** Tooltip on the section: "These settings apply to the self-scheduling pages in the Student Portal, the Schedule as Student page in the Admin Portal and the Schedule Lessons page in the Instructor/Teacher Portal."
- **Example:** 3
- **Tips / common mistakes:** —

### 5.9 Road Test — Include Observation
- **What it is:** Whether observation lessons count toward the min/max limits.
- **Type and options:** Checkbox (one next to each limit).
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to count them.
- **How it's used in the system:** Applies the limits to observation lessons too *(general guidance)*.
- **Example:** Ticked
- **Tips / common mistakes:** —

## 6. Graphical Scheduler Settings

### 6.1 Calendar Color Coding — Open Slots Available
- **What it is:** Calendar color for days with "Open Slots Available".
- **Type and options:** Color swatch plus an enable checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** A color, and tick to enable.
- **How it's used in the system:** Calendar display *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.2 Calendar Color Coding — All Open Slots Booked
- **What it is:** Calendar color for days with "All Open Slots Booked".
- **Type and options:** Color swatch plus an enable checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** A color, and tick to enable.
- **How it's used in the system:** Calendar display *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.3 Appointment Color Coding — Open
- **What it is:** Color for Open appointments.
- **Type and options:** Color picker plus an enable checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** A color.
- **How it's used in the system:** Colors appointments by status. When enabled, this probably takes priority over the source set in General > Appointment color setting *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.4 Appointment Color Coding — Confirmed
- **What it is:** Color for Confirmed appointments.
- **Type and options:** Color picker plus an enable checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** A color.
- **How it's used in the system:** Colors appointments by status. When enabled, this probably takes priority over the source set in General > Appointment color setting *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.5 Appointment Color Coding — Complete
- **What it is:** Color for Complete appointments.
- **Type and options:** Color picker plus an enable checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** A color.
- **How it's used in the system:** Colors appointments by status. When enabled, this probably takes priority over the source set in General > Appointment color setting *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.6 Appointment Color Coding — No Show
- **What it is:** Color for No Show appointments.
- **Type and options:** Color picker plus an enable checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** A color.
- **How it's used in the system:** Colors appointments by status. When enabled, this probably takes priority over the source set in General > Appointment color setting *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.7 Appointment Color Coding — Pending
- **What it is:** Color for Pending appointments.
- **Type and options:** Color picker plus an enable checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** A color.
- **How it's used in the system:** Colors appointments by status. When enabled, this probably takes priority over the source set in General > Appointment color setting *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.8 Appointment Color Coding — Late Cancelled
- **What it is:** Color for Late Cancelled appointments.
- **Type and options:** Color picker plus an enable checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** A color.
- **How it's used in the system:** Colors appointments by status. When enabled, this probably takes priority over the source set in General > Appointment color setting *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.9 Appointment Color Coding — All Cancelled
- **What it is:** Color for All Cancelled appointments.
- **Type and options:** Color picker plus an enable checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** A color.
- **How it's used in the system:** Colors appointments by status. When enabled, this probably takes priority over the source set in General > Appointment color setting *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.10 Appointment Color Coding — Classroom Appointment
- **What it is:** Color for Classroom Appointment appointments.
- **Type and options:** Color picker plus an enable checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** A color.
- **How it's used in the system:** Colors appointments by status. When enabled, this probably takes priority over the source set in General > Appointment color setting *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.11 Appointment Color Coding — Staff Unavailability
- **What it is:** Color for Staff Unavailability appointments.
- **Type and options:** Color picker plus an enable checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** A color.
- **How it's used in the system:** Colors appointments by status. When enabled, this probably takes priority over the source set in General > Appointment color setting *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.12 Appointment Color Coding — Web Appointment
- **What it is:** Color for Web Appointment appointments.
- **Type and options:** Color picker plus an enable checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** A color.
- **How it's used in the system:** Colors appointments by status. When enabled, this probably takes priority over the source set in General > Appointment color setting *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.13 Override color coding via Special Instructions 1
- **What it is:** An on/off option: "Override color coding via Special Instructions 1".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Lets Special Instructions 1 set the appointment color *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 6.14 Student Detail Settings
- **What it is:** The student fields shown in the scheduler's student detail.
- **Type and options:** Dual listbox. Available on the left, e.g. Special Needs, Date Created/Activated, Enable/Disable SS, Policies And Procedures, Extension Deadline, referral name, Payment Plan, Parent Name 2, Parent Phone 2. Selected on the right, e.g. First/Middle/Last Name, Address, City, State, Zip, Instructor, Home/Cell/Parent/Other Phone, Email, Parent Name, Age, Created By, Course Completion Date, Activated By, Student ID, ParentEmail1/2, Username, DOB, Type, Wear Glasses, Gender, DLPermit, Date Permit Issue, Date Expire Permit, High School, Emergency Contact Name/Phone/Relation, Driving Notes, Student Notes, Location, Lead Id, Status, Student Balance, Date Modified.
- **Required?** No (no required markers on this page)
- **What to enter:** Choose fields.
- **How it's used in the system:** What staff see about a student while scheduling.
- **Example:** —
- **Tips / common mistakes:** —

### 6.15 Scheduler view — Day
- **What it is:** An on/off option: "Scheduler view — Day".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Makes the Day view available *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 6.16 Scheduler view — Week
- **What it is:** An on/off option: "Scheduler view — Week".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Makes the Week view available *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 6.17 Scheduler view — Work Week
- **What it is:** An on/off option: "Scheduler view — Work Week".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Makes the Work Week view available *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 6.18 Scheduler view — Month
- **What it is:** An on/off option: "Scheduler view — Month".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Makes the Month view available *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 6.19 Scheduler view — Agenda
- **What it is:** An on/off option: "Scheduler view — Agenda".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Makes the Agenda view available *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 6.20 Scheduler view — Timeline
- **What it is:** An on/off option: "Scheduler view — Timeline".
- **Type and options:** Checkbox.
- **Required?** No (no required markers on this page)
- **What to enter:** Tick it to turn it on.
- **How it's used in the system:** Makes the Timeline view available *(general guidance)*.
- **Example:** Per school policy
- **Tips / common mistakes:** —

### 6.21 Scheduler Row Height
- **What it is:** The calendar row height.
- **Type and options:** Text box (shown as 30).
- **Required?** No (no required markers on this page)
- **What to enter:** Pixels (unit inferred).
- **How it's used in the system:** Layout.
- **Example:** 30
- **Tips / common mistakes:** —

### 6.22 Work Week Start Day
- **What it is:** The first day of the work week.
- **Type and options:** Dropdown: Sunday–Saturday.
- **Required?** No (no required markers on this page)
- **What to enter:** A day.
- **How it's used in the system:** Work Week view.
- **Example:** Monday
- **Tips / common mistakes:** —

### 6.23 Instructor Detail Settings
- **What it is:** The fields shown in "Instructor Detail Settings".
- **Type and options:** Dual listbox with up/down order buttons and an (i) icon. **The options and tooltip weren't individually captured.**
- **Required?** No (no required markers on this page)
- **What to enter:** Choose and order fields.
- **How it's used in the system:** Scheduler display *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.24 Multi Instructor Staff Default Display & Order
- **What it is:** The fields shown in "Multi Instructor Staff Default Display & Order".
- **Type and options:** Dual listbox with up/down order buttons and an (i) icon. **The options and tooltip weren't individually captured.**
- **Required?** No (no required markers on this page)
- **What to enter:** Choose and order fields.
- **How it's used in the system:** Scheduler display *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.25 Graphical Scheduler: Appointment BTW Lesson Details
- **What it is:** The fields shown in "Graphical Scheduler: Appointment BTW Lesson Details".
- **Type and options:** Dual listbox with up/down order buttons and an (i) icon. **The options and tooltip weren't individually captured.**
- **Required?** No (no required markers on this page)
- **What to enter:** Choose and order fields.
- **How it's used in the system:** Scheduler display *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.26 Graphical Scheduler: Appointment RT Lesson Details
- **What it is:** The fields shown in "Graphical Scheduler: Appointment RT Lesson Details".
- **Type and options:** Dual listbox with up/down order buttons and an (i) icon. **The options and tooltip weren't individually captured.**
- **Required?** No (no required markers on this page)
- **What to enter:** Choose and order fields.
- **How it's used in the system:** Scheduler display *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.27 Graphical Scheduler: Classroom Details
- **What it is:** The fields shown in "Graphical Scheduler: Classroom Details".
- **Type and options:** Dual listbox with up/down order buttons and an (i) icon. **The options and tooltip weren't individually captured.**
- **Required?** No (no required markers on this page)
- **What to enter:** Choose and order fields.
- **How it's used in the system:** Scheduler display *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** SAVE (on each sub-tab); ADD NEW and REMOVE (Special Instructions); up/down order buttons (dual lists). **List columns:** None.

## Dependencies and common mistakes
- The coverage filters need Area Coverage and ZIPs on Locations.
- The color sources need colors set on Staff, Locations, or Vehicles.
- The box displays need between 1 and 10 fields.
- Double booking is usually left off *(general guidance)*.
- Save each sub-tab separately *(general guidance)*.

## Sample customer questions (spoken-style answers)
- **"How do I charge for late cancellations?"** — "In Scheduler Settings, set Cancellation Chargeable to Yes, enter the cancellation hours, and choose a fixed or hourly charge."
- **"How do I stop students booking too many lessons?"** — "Under Scheduling Settings for Student Portal, set the max number of scheduled lessons and the minimum days between lessons."
- **"Can calendar colors follow the instructor?"** — "Yes. Set the appointment color setting to Settings From Staff Info."
- **"How do I warn about double booking a student?"** — "Turn on the warning for a second behind-the-wheel appointment per student, per day. It shows a message when someone schedules a second one."
- **"What does a checkbox do exactly?"** — "I only have the label for many of these. If you're not sure, try it on a test appointment or ask support."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** nothing page-specific. Page Settings opens the generic enrollment settings screen (S00-generic-page-settings).
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/View on this page.

Full details, option by option: **S11-scheduler-settings-settings**.

## Screenshots
- `11-scheduler-settings-general-fullpage.png`: General Settings
- `11-scheduler-settings-graphical-fullpage.png`: Graphical Scheduler Settings
