pages: staff, /CentralizeAdmin/Staff/Staff
# Staff

**People ask this as:** add staff, new instructor, add an employee, staff list, edit instructor details

**Page location:** Account Management > Staff
**Page URL:** https://www.tds.ms/CentralizeAdmin/Staff/Staff

**How to get here:** Left menu: Account Management > Staff.

![How to get here: Account Management > Staff](/kb-media/NAV-03-staff.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Account Management > Staff
**URL pattern:** `/CentralizeAdmin/Staff/Staff?encID=...`
**Page title:** "Staff List" (the heading shows "Staff")
**Screenshots:** `03-staff-list.webp`, `03-staff-add-step1-top.png`, `03-staff-add-step1-bottom.webp`

> **Known gaps:** The wizard has 3 steps: Staff Info > Working Hours > Confirmation. **Step 2 (Working Hours) and Step 3 (Confirmation) were not captured**, because Continue needs the required fields filled in. The (i) tooltips were not captured. The **Vehicle Type list may be incomplete**. The options for Assign2 Staff, State, and High School were not captured. Assign2 Staff, Badge, Certificate Number, and two Action icons are not documented. Only the top of list page 1 was captured.

## 1. Purpose and when to use it in onboarding
This is where you create accounts for instructors, teachers, office staff, admins, and owners. Each account holds the person's role, location, vehicle, qualifications, permits, login, and admin-portal access.
**Onboarding order:** Company Info, then Locations, then Staff. Vehicles can come before or after: if you add vehicles first, you can pick Vehicle Assigned here. You can also link staff from the vehicle form.

## 2. Step-by-step walkthrough
1. Go to Account Management > **Staff**.
2. Click **+ ADD NEW**. "New Staff – Step 1 of 3" opens.
3. Fill in the required fields: Status, Staff Type, First Name, Last Name, User Name, Password, Re Enter Password, Allow Access To Admin Portal.
4. Set Location, Vehicle Assigned, and Vehicle Type. Fill in contact details, emergency contact, and Zoom.
5. Fill in the right column: survey link, high school, photo, employment type, color, permits and dates, login.
6. Click **CONTINUE** to go to **Step 2 – Working Hours** *(not captured)*, then **Step 3 – Confirmation** *(not captured)*.
7. **CLOSE** leaves without saving.

## 3. Field-by-field reference — Step 1 Staff Info, left column

### 3.1 Status
- **What it is:** The account status.
- **Type and options:** Dropdown (default "Please Select"): Active, Deactivated, Pending.
- **Required?** **Yes** (red *)
- **What to enter:** Active for someone working now.
- **How it's used in the system:** Shown as a badge in the list's expanded row (e.g. ACTIVE) and used by the Status filter. Deactivated staff are probably hidden from scheduling and can't sign in *(general guidance)*.
- **Example:** Active
- **Tips / common mistakes:** Use Deactivated for people who leave instead of deleting them *(general guidance)*. Pending is probably for someone who hasn't started yet *(general guidance)*.

### 3.2 Staff Type
- **What it is:** The person's role.
- **Type and options:** Dropdown: Instructor, Instructor/Teacher, Junior Admin, Office Manager, Owner, Senior Admin, Senior Instructor/Teacher, Senior Office Manager, Teacher.
- **Required?** **Yes** (red *)
- **What to enter:** Pick the closest role.
- **How it's used in the system:** Shown in the Staff Type list column. Instructor types probably do behind-the-wheel lessons and Teacher types classroom lessons. Admin and manager types probably relate to permissions (see Configuration > User Rights) *(general guidance)*.
- **Example:** Instructor
- **Tips / common mistakes:** Choose Instructor/Teacher if they do both driving and classroom lessons.

### 3.3 First Name
- **What it is:** Given name.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** First name.
- **How it's used in the system:** Shown in the First Name list column. Shown in the "Last,First" format in Add Vehicle > Assign Staff To Vehicle. Probably appears on schedules and the student portal *(general guidance)*.
- **Example:** Alex
- **Tips / common mistakes:** —

### 3.4 Last Name
- **What it is:** Family name.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Last name.
- **How it's used in the system:** Shown in the Last Name list column, which is the default sort (ascending). Also part of "Last,First" in vehicle assignment.
- **Example:** Sample
- **Tips / common mistakes:** —

### 3.5 Assign2 Staff
- **What it is:** Links this person to another staff member.
- **Type and options:** Dropdown (default "Please Select"; options not captured).
- **Required?** No
- **What to enter:** Leave it blank unless you know you need it.
- **How it's used in the system:** **Purpose not documented.** It might pair this person with a supervisor or a second staff member *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** Ask support what it does.

### 3.6 Location
- **What it is:** The person's home location.
- **Type and options:** Dropdown of the locations you've set up in Account Management > Locations.
- **Required?** No
- **What to enter:** Their main site.
- **How it's used in the system:** Shown in the Location list column. Probably used for scheduling by location and for filtering *(general guidance)*.
- **Example:** Downtown Office
- **Tips / common mistakes:** Create your locations first.

### 3.7 Vehicle Assigned
- **What it is:** The vehicle they normally drive.
- **Type and options:** Dropdown of vehicles from the Vehicle List.
- **Required?** No
- **What to enter:** Their usual car, or leave it blank.
- **How it's used in the system:** Shown in the Vehicle Assigned list column. Probably the default vehicle for their lessons *(general guidance)*.
- **Example:** Car 1
- **Tips / common mistakes:** Add vehicles first if you want to pick one here.

### 3.8 Vehicle Type
- **What it is:** The vehicle types they're qualified to teach in.
- **Type and options:** Dual listbox (available on the left, selected on the right, with ⇄): Bus, CAR-EV, CAR-HYBRID, CAR-ICE-AUTOMATIC, CAR-ICE-MANUAL, Motorcycle, School Bus, Tanker, Tractor Trailer, Truck. **This list may be incomplete.**
- **Required?** No
- **What to enter:** Move the types they teach to the right-hand box.
- **How it's used in the system:** Probably used to match instructors to lesson or vehicle types, e.g. CDL or motorcycle lessons *(general guidance)*.
- **Example:** CAR-ICE-AUTOMATIC, CAR-ICE-MANUAL
- **Tips / common mistakes:** Only the items in the right-hand box count.

### 3.9 Staff Code
- **What it is:** An internal staff code.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** A short code.
- **How it's used in the system:** Shown as Staff Code in the expanded row.
- **Example:** INS01
- **Tips / common mistakes:** Keep codes unique.

### 3.10 Middle Name
- **What it is:** Middle name.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Middle name or initial.
- **How it's used in the system:** Shown in the Middle Name list column.
- **Example:** J
- **Tips / common mistakes:** —

### 3.11 Address
- **What it is:** Home street address.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Street address.
- **How it's used in the system:** Shown in the expanded row. May be used for map or distance features *(general guidance)*.
- **Example:** 10 Elm St
- **Tips / common mistakes:** —

### 3.12 City
- **What it is:** City.
- **Type and options:** Text box with an (i) icon (tooltip not captured).
- **Required?** No
- **What to enter:** City.
- **How it's used in the system:** Shown in the expanded row.
- **Example:** Springfield
- **Tips / common mistakes:** —

### 3.13 State
- **What it is:** State.
- **Type and options:** Dropdown (options not captured).
- **Required?** No
- **What to enter:** State.
- **How it's used in the system:** Shown in the expanded row.
- **Example:** IL
- **Tips / common mistakes:** —

### 3.14 Zip
- **What it is:** ZIP code.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** ZIP.
- **How it's used in the system:** Shown in the expanded row.
- **Example:** 62701
- **Tips / common mistakes:** —

### 3.15 Email
- **What it is:** Work email.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Email address.
- **How it's used in the system:** Shown in the "staff Email" list column. Probably used for notifications and login-related email *(general guidance)*.
- **Example:** instructor@example.com
- **Tips / common mistakes:** Use a unique address for each person.

### 3.16 Other Phone
- **What it is:** Another phone number.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Number.
- **How it's used in the system:** Shown in the expanded row.
- **Example:** —
- **Tips / common mistakes:** —

### 3.17 Home Phone
- **What it is:** Home phone.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Number.
- **How it's used in the system:** Shown in the expanded row.
- **Example:** —
- **Tips / common mistakes:** —

### 3.18 Cell Phone
- **What it is:** Mobile phone.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Mobile number.
- **How it's used in the system:** Shown in the Cell Phone list column. May be used for text alerts *(general guidance)*.
- **Example:** (555) 010-3000
- **Tips / common mistakes:** —

### 3.19 Emergency Contact Name
- **What it is:** Name of the emergency contact.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Name.
- **How it's used in the system:** Kept on record.
- **Example:** Pat Sample
- **Tips / common mistakes:** —

### 3.20 Emergency Contact Phone
- **What it is:** The emergency contact's phone.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Number.
- **How it's used in the system:** Kept on record.
- **Example:** (555) 010-3001
- **Tips / common mistakes:** —

### 3.21 Emergency Contact Relation
- **What it is:** How the contact is related to the staff member.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** e.g. Spouse.
- **How it's used in the system:** Kept on record.
- **Example:** Spouse
- **Tips / common mistakes:** —

### 3.22 Zoom Host URL
- **What it is:** Their Zoom meeting link.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** The Zoom URL for their meetings.
- **How it's used in the system:** Probably used for remote classes or lessons they host. Needs Zoom connected in Marketplace *(general guidance)*.
- **Example:** https://zoom.us/j/1234567890
- **Tips / common mistakes:** —

### 3.23 Zoom PMI
- **What it is:** Zoom Personal Meeting ID.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** The PMI number.
- **How it's used in the system:** Used with the Zoom Host URL *(general guidance)*.
- **Example:** 123 456 7890
- **Tips / common mistakes:** —

## 4. Field-by-field reference — Step 1 Staff Info, right column

### 4.1 Staff Survey Link
- **What it is:** A survey URL for this person.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** A survey URL.
- **How it's used in the system:** Shown as StaffSurveyLink in the expanded row. Probably sent to students to give feedback on this instructor *(general guidance)*.
- **Example:** https://survey.example.com/ins01
- **Tips / common mistakes:** —

### 4.2 High School
- **What it is:** Linked high school.
- **Type and options:** Dropdown (options come from the School Setup > High Schools tab *(general guidance)*; not captured).
- **Required?** No
- **What to enter:** The school, if they teach at one.
- **How it's used in the system:** Probably for teachers who work at partner high schools *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.3 Staff Profile Picture
- **What it is:** Profile photo.
- **Type and options:** Image preview plus a SELECT IMAGE button.
- **Required?** No
- **What to enter:** Upload a photo.
- **How it's used in the system:** May show in the portal or to students *(general guidance)*.
- **Example:** headshot.jpg
- **Tips / common mistakes:** —

### 4.4 Employment Type
- **What it is:** Employment basis.
- **Type and options:** Dropdown: Employee, Contractor.
- **Required?** No
- **What to enter:** Employee or Contractor.
- **How it's used in the system:** Kept on record. May be relevant to payroll (Account Management > Payroll Management) *(general guidance)*.
- **Example:** Employee
- **Tips / common mistakes:** —

### 4.5 Assign Appointment Color
- **What it is:** Turns on a calendar color for this person.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it to use a color.
- **How it's used in the system:** Colors their appointments on the calendar *(general guidance)*.
- **Example:** Ticked
- **Tips / common mistakes:** You have to tick it for the color to apply *(general guidance)*.

### 4.6 Appointment Color
- **What it is:** Their color.
- **Type and options:** Color picker with hex box (default #FFFFFF).
- **Required?** No
- **What to enter:** A hex color.
- **How it's used in the system:** Used together with the checkbox above.
- **Example:** #43A047
- **Tips / common mistakes:** Pick a distinct color, not white.

### 4.7 Instructor Permit Number
- **What it is:** State instructor permit number.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** The permit number.
- **How it's used in the system:** Shown in the expanded row.
- **Example:** IP-0001
- **Tips / common mistakes:** —

### 4.8 D O B
- **What it is:** Date of birth.
- **Type and options:** Date picker (MM/DD/YYYY).
- **Required?** No
- **What to enter:** Date of birth.
- **How it's used in the system:** Shown in the D O B list column.
- **Example:** 01/15/1985
- **Tips / common mistakes:** Use the MM/DD/YYYY format.

### 4.9 Permit Issued Date
- **What it is:** Date the permit was issued.
- **Type and options:** Date picker (MM/DD/YYYY).
- **Required?** No
- **What to enter:** The date.
- **How it's used in the system:** Kept on record.
- **Example:** 03/01/2024
- **Tips / common mistakes:** —

### 4.10 Certification Expiry Date
- **What it is:** Date the certification expires.
- **Type and options:** Date picker (MM/DD/YYYY).
- **Required?** No
- **What to enter:** The date.
- **How it's used in the system:** Compliance tracking *(general guidance)*.
- **Example:** 03/01/2027
- **Tips / common mistakes:** Keep it current.

### 4.11 User Name
- **What it is:** Login user name.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** A unique username.
- **How it's used in the system:** Admin portal or instructor login.
- **Example:** asample
- **Tips / common mistakes:** It must be unique *(general guidance)*.

### 4.12 Password
- **What it is:** Login password.
- **Type and options:** Masked text box with an eye icon to show or hide it.
- **Required?** **Yes** (red *)
- **What to enter:** A strong password.
- **How it's used in the system:** Login.
- **Example:** —
- **Tips / common mistakes:** Share it with the person securely.

### 4.13 Re Enter Password
- **What it is:** Password confirmation.
- **Type and options:** Masked text box with an eye icon.
- **Required?** **Yes** (red *)
- **What to enter:** The same password again.
- **How it's used in the system:** Validation.
- **Example:** —
- **Tips / common mistakes:** It has to match the Password.

### 4.14 Permit Expiration Date
- **What it is:** Date the permit expires.
- **Type and options:** Date picker (MM/DD/YYYY).
- **Required?** No
- **What to enter:** The date.
- **How it's used in the system:** Shown in the expanded row. Compliance tracking *(general guidance)*.
- **Example:** 03/01/2026
- **Tips / common mistakes:** —

### 4.15 Map / Clear Map
- **What it is:** An interactive Google map (Map/Satellite, full screen, Street View) with a CLEAR MAP button and an (i) icon below it.
- **Type and options:** Map widget.
- **Required?** No
- **What to enter:** Mark the area, if you need to (method not captured).
- **How it's used in the system:** Possibly related to "Road distance coverage" and distance-based scheduling in the expanded row *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** Use Clear Map to start over.

### 4.16 In Class Permit No
- **What it is:** Classroom-teaching permit number.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** The permit number.
- **How it's used in the system:** Shown as In Class Permit No in the expanded row. The list column "In Class Permit Issue" is probably related *(general guidance)*.
- **Example:** ICP-0001
- **Tips / common mistakes:** —

### 4.17 Allow Access To Admin Portal
- **What it is:** Whether the person can sign in to the admin portal.
- **Type and options:** Radio: Yes / No.
- **Required?** **Yes** (red *)
- **What to enter:** Yes only for people who need admin access.
- **How it's used in the system:** Controls portal access.
- **Example:** No (for a driving-only instructor) *(general guidance)*
- **Tips / common mistakes:** Give access sparingly.

**Step 2 – Working Hours: NOT CAPTURED. Step 3 – Confirmation: NOT CAPTURED.**

## 5. List columns reference

### 5.1 Main columns

#### 5.1.1 Last Name
From Last Name. Sortable (▲); this is the default sort.

#### 5.1.2 First Name
From First Name.

#### 5.1.3 Middle Name
From Middle Name.

#### 5.1.4 Staff Type
From Staff Type.

#### 5.1.5 staff Email
From Email.

#### 5.1.6 Cell Phone
From Cell Phone.

#### 5.1.7 D O B
From D O B.

#### 5.1.8 Vehicle Assigned
From Vehicle Assigned.

#### 5.1.9 In Class Permit Issue
Probably the in-class permit issue date or status. **No exact matching Step 1 field** (In Class Permit No and Permit Issued Date are the closest).

#### 5.1.10 Notes
Shows a search (magnifier) icon that probably opens notes for the staff member *(general guidance)*. Notes aren't entered in Step 1.

#### 5.1.11 Certificate Number
**No matching Step 1 field was captured.** It may be set in a step or screen we didn't capture.

#### 5.1.12 Location
From Location.

#### 5.1.13 Action
Three icons: edit (pencil), clock (probably working hours, see Step 2), and open/external link (purpose not documented).

### 5.2 Expanded row details (click the row's + toggle)

#### 5.2.1 In Class Permit No
From the field of the same name.

#### 5.2.2 State
From State.

#### 5.2.3 Address
From Address.

#### 5.2.4 City
From City.

#### 5.2.5 Status
From Status (badge).

#### 5.2.6 IsDistanceBasedScheduling
Yes/No. **Not set in Step 1.** Possibly set in Working Hours or somewhere else (not confirmed).

#### 5.2.7 Staff Code
From Staff Code.

#### 5.2.8 Road distance coverage
**Not set in Step 1.** Possibly related to the map (not confirmed).

#### 5.2.9 Badge
**Not set in Step 1. Purpose not documented.**

#### 5.2.10 Zip
From Zip.

#### 5.2.11 Home Phone
From Home Phone.

#### 5.2.12 Other Phone
From Other Phone.

#### 5.2.13 StaffSurveyLink
From Staff Survey Link.

#### 5.2.14 Instructor Permit Number
From the field of the same name.

#### 5.2.15 Permit Expiration Date
From the field of the same name.

**Wizard buttons:** CLOSE, CONTINUE. **List toolbar:** STATUS filter, + ADD NEW, EXPORT TO EXCEL, EXPORT DETAILS, an (i) icon (tooltip not captured), Search, Show (25 by default), pagination (5 pages).

## 6. Dependencies and common mistakes
- Set up Locations first. Set up Vehicles first if you want to use Vehicle Assigned. Connect Zoom in Marketplace before using the Zoom fields.
- Continue won't move ahead until the required fields are filled in. The two passwords must match.
- Vehicle Types only count once they're in the right-hand box.
- Grant admin-portal access sparingly. Keep permit and certification dates current.

## 7. Sample customer questions (spoken-style answers)
- **"How do I add an instructor?"** — "Go to Account Management, then Staff, and click Add New. Fill in status, staff type, name, a username and password, and choose whether they get admin access. Then press Continue."
- **"What staff types are there?"** — "Instructor, Instructor/Teacher, Teacher, Senior Instructor/Teacher, Office Manager, Senior Office Manager, Junior Admin, Senior Admin, and Owner."
- **"What's on the Working Hours step?"** — "That's step two. I don't have the details of that screen yet."
- **"Can I export my staff?"** — "Yes. Use Export To Excel or Export Details."
- **"Should instructors get admin access?"** — "Only if they need to manage things in the portal. You set that with Allow Access To Admin Portal."
- **"What's Assign2 Staff?"** — "I don't have details on that one. You can leave it blank, or ask support."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** show or hide fields, make them read-only or required, and choose list columns.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/Read All/Read Own on this page.

Full details, option by option: **S03-staff-settings**.

## 8. Screenshots
- List and expanded rows: `03-staff-list.webp`
- Step 1, top: `03-staff-add-step1-top.png`
- Step 1, bottom: `03-staff-add-step1-bottom.webp`
