pages: student-account-profile, /CentralizeAdmin/StudentAccount/StudentAccount
# Student Account — Profile

**People ask this as:** student profile, edit student details, student contact info, student information

**Page location:** Student Account > Profile
**Page URL:** https://www.tds.ms/CentralizeAdmin/StudentAccount/StudentAccount

**How to get here:** Left menu: Student Account > Profile. Open a student first (search or Advanced Search), then use the Student Account menu.

![How to get here: Student Account > Profile](/kb-media/NAV-16-student-account-profile.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Student Account > Profile (tab=PRO)
**URL pattern:** `/CentralizeAdmin/StudentAccount/StudentAccount?encID=..&sId=<enc>&tab=PRO`
**Page heading:** Student Account, PROFILE tab
**Screenshots:** `21-student-profile.png`

> **Known gaps:** Many fields are **school-configured custom fields**, with test names like TextBox14, test, and testradio. Their purpose depends on the school. State-specific fields (IL, OH, TX, PT-964) are only described by their labels. SHOW MORE FIELDS wasn't expanded. The top-bar icons and QR code aren't documented. Student Scan In/Out and Student Bulk Billing weren't captured. No student personal data is included in this text. The screenshots are of a test student account.

**Student Account sub-menu:** Profile, Enrollment/Billing, Appointments, Files, Messages, TPR, Quiz/Tests, Student Scan In/Out, Activity, Student Bulk Billing. **Page tabs:** PROFILE, ENROLLMENT/BILLING, APPOINTMENTS, FILES, MESSAGES, TPR, QUIZ/TESTS, ACTIVITY LOG. You open a student from Advanced Search > FILTER > edit icon.

## 1. Purpose and when to use it in onboarding
This is the full student record: identity, contacts, parents, permits, certificates, state-report fields, and preferences.
**Onboarding tip:** Look over which custom fields your school needs. Configure the custom fields elsewhere; where isn't documented.

## 2. Step-by-step walkthrough
1. Open the student from Advanced Search.
2. Edit the STUDENT INFO fields (First Name and Last Name are required).
3. Use **SHOW MORE FIELDS** if you need more.
4. Add notes with ADD NEW or SAVE QUICK NOTE.
5. Click **SAVE**. It asks: "Are you sure you want to update student info.?"

## 3. Left card and panels

### 3.1 Map / Open in Maps
- **What it is:** A map of the student's address.
- **Type and options:** Map widget plus a link.
- **Required?** No
- **What to enter:** —
- **How it's used in the system:** Directions for pickup *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.2 Status badge + CHANGE STATUS
- **What it is:** The account status (e.g. ACTIVATED) and a button to change it.
- **Type and options:** Badge plus button.
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Account lifecycle.
- **Example:** —
- **Tips / common mistakes:** —

### 3.3 ACCESS STUDENT CENTER
- **What it is:** Opens the student portal as this student.
- **Type and options:** Button.
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Support and troubleshooting *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.4 SEND TEXT
- **What it is:** Sends an SMS.
- **Type and options:** Button.
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Messaging.
- **Example:** —
- **Tips / common mistakes:** —

### 3.5 SEND USERNAME/PASSWORD (EMAIL) / (SMS)
- **What it is:** Sends login details to the student.
- **Type and options:** Two buttons.
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Portal access.
- **Example:** —
- **Tips / common mistakes:** —

### 3.6 First Time Activated
- **What it is:** The date the account was first activated, and by whom.
- **Type and options:** Read-only text.
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Audit.
- **Example:** —
- **Tips / common mistakes:** —

### 3.7 PRINT buttons / QR code
- **What it is:** Printing and a QR code.
- **Type and options:** Buttons plus a QR image.
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** What the QR code is for isn't documented.
- **Example:** —
- **Tips / common mistakes:** —

### 3.8 Top bar
- **What it is:** Icon buttons (search, info, cart, money, doc, car), a SELECT dropdown, Balance, and APPLY PAYMENT.
- **Type and options:** Toolbar.
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Shortcuts. What each icon does wasn't documented.
- **Example:** —
- **Tips / common mistakes:** —

### 3.9 STUDENT NOTES / DRIVING NOTES panels
- **What it is:** Note panels.
- **Type and options:** ADD NEW, SAVE QUICK NOTE, and a list with a delete icon ("Delete this note.").
- **Required?** No
- **What to enter:** Notes.
- **How it's used in the system:** Driving notes probably appear in scheduling (Show Previous Lesson Notes) *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

## 4. Field-by-field reference — STUDENT INFO (on-screen order, left then right)

### 4.1 First Name
- **What it is:** The student's First Name.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.2 Middle Name
- **What it is:** The student's Middle Name.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.3 Last Name
- **What it is:** The student's Last Name.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.4 ACCOUNT ALERT
- **What it is:** Flags the account for attention.
- **Type and options:** Dropdown: Please Select, No, Yes.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Probably shows an alert to staff *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.5 Student Type
- **What it is:** The student's Student Type.
- **Type and options:** Dropdown: Teen, Adult.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Drives the Teen/Adult rules in scheduling and the portal.
- **Example:** —
- **Tips / common mistakes:** —

### 4.6 Assign To Staff
- **What it is:** The student's Assign To Staff.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.7 Assign To Location
- **What it is:** The student's Assign To Location.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Location for scheduling and coverage *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.8 Address
- **What it is:** The student's Address.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Map ("Open in Maps"), home pickup *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.9 Apartment #
- **What it is:** The student's Apartment #.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.10 City
- **What it is:** The student's City.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.11 Full Name for OH Agreement
- **What it is:** The name as written on the Ohio agreement (state-specific).
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.12 BTW Training Agreement Signed
- **What it is:** Whether the BTW agreement has been signed.
- **Type and options:** Dropdown. (type unclear)
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.13 O.L. Cert Issued Date
- **What it is:** Date the online-learning certificate was issued *(general guidance)*.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.14 Certificate Fee
- **What it is:** The student's Certificate Fee.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.15 Sponsorship Fee
- **What it is:** The student's Sponsorship Fee.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.16 Classroom Completed Elsewhere
- **What it is:** The student's Classroom Completed Elsewhere.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Probably counts outside classroom completion *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.17 RT Date (Manual)
- **What it is:** Road test date, entered by hand.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.18 Facility Control Number
- **What it is:** A state facility control number.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.19 Facility Control Date
- **What it is:** The student's Facility Control Date.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.20 Lab Completion Date (IL)
- **What it is:** Illinois lab completion date.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.21 CR Completion Date (IL)
- **What it is:** Illinois classroom completion date.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.22 Enrollment Status Report Submitted On
- **What it is:** Date a state enrollment report was submitted.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.23 Pupil Status Report Submitted On
- **What it is:** The student's Pupil Status Report Submitted On.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.24 Parent BTW Completion Date
- **What it is:** The student's Parent BTW Completion Date.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.25 Zip/Postal Code
- **What it is:** The student's Zip/Postal Code.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** ZIP coverage filters *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.26 State
- **What it is:** The student's State.
- **Type and options:** Dropdown (14 states).
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.27 Original PT-964 Control Number
- **What it is:** State form PT-964 control number (original).
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.28 Gender
- **What it is:** The student's Gender.
- **Type and options:** Radio: Male, Female, Transgender, Agender, Other Gender.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.29 PT-964 Control Number
- **What it is:** The student's PT-964 Control Number.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.30 PT-964 Issuance Date
- **What it is:** The student's PT-964 Issuance Date.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.31 Multiple Location Matching for Self-Scheduling
- **What it is:** The extra locations this student can self-schedule at.
- **Type and options:** Multi-select (92 locations).
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Student-portal self-scheduling.
- **Example:** —
- **Tips / common mistakes:** —

### 4.32 Student Email
- **What it is:** The student's Student Email.
- **Type and options:** Text box with an envelope icon.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Login and emails. The envelope probably opens email *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.33 Home Phone
- **What it is:** The student's Home Phone.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.34 Emergency Name
- **What it is:** The student's Emergency Name.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.35 Emergency Phone
- **What it is:** The student's Emergency Phone.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.36 Emergency Relationship
- **What it is:** The student's Emergency Relationship.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.37 Parent Phone 2
- **What it is:** The student's Parent Phone 2.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.38 Parent Address 2
- **What it is:** The student's Parent Address 2.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Possibly used for the second home pickup address *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.39 Cell Phone
- **What it is:** The student's Cell Phone.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.40 CR Cert#
- **What it is:** Classroom certificate number.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.41 BTW Cert#
- **What it is:** BTW certificate number.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.42 BTW Cert Issued Date
- **What it is:** The student's BTW Cert Issued Date.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.43 User Name
- **What it is:** The student-portal username.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Login (see the SEND USERNAME/PASSWORD buttons).
- **Example:** —
- **Tips / common mistakes:** —

### 4.44 Parent Class Different School
- **What it is:** The student's Parent Class Different School.
- **Type and options:** Dropdown: Please Select, Yes, No.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.45 Sibling License #
- **What it is:** The student's Sibling License #.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.46 Sibling Name
- **What it is:** The student's Sibling Name.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.47 MembershipNumber
- **What it is:** The student's MembershipNumber.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.48 Date Of Birth
- **What it is:** The student's Date Of Birth.
- **Type and options:** Month/day/year plus a calculated age (e.g. "25 Year 2 Month").
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Age rules.
- **Example:** —
- **Tips / common mistakes:** —

### 4.49 DL/Permit #
- **What it is:** The student's DL/Permit #.
- **Type and options:** Text box (masked, shows the last 4 digits).
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** It's masked for privacy.

### 4.50 DL/Permit Issued
- **What it is:** The student's DL/Permit Issued.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Drives the computed 91/121/181-day dates.
- **Example:** —
- **Tips / common mistakes:** —

### 4.51 DL Permit Expiration
- **What it is:** The student's DL Permit Expiration.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Expiry warnings (Scheduler Settings).
- **Example:** —
- **Tips / common mistakes:** —

### 4.52 Online Driver Ed Password
- **What it is:** The password for an online driver-ed provider *(general guidance)*.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** Sensitive.

### 4.53 Lead
- **What it is:** The lead this student came from.
- **Type and options:** Dropdown (57 leads in the test account).
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.54 CR Final Score
- **What it is:** Final classroom score.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.55 Hair color
- **What it is:** The student's Hair color. **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Radio/checkbox options (custom test options).
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.56 High School
- **What it is:** The student's High School.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.57 91/121/181 days from Permit Issue
- **What it is:** Dates calculated from DL/Permit Issued *(general guidance)* (milestones for state permit holding periods).
- **Type and options:** Read-only computed dates.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Planning road tests and eligibility *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.58 Physical or emotional deficits question
- **What it is:** "Does the student have any physical or emotional deficits …"
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.59 Weight
- **What it is:** The student's Weight.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.60 Eye Colour
- **What it is:** The student's Eye Colour.
- **Type and options:** Dropdown: Blue, Brown, Gray, Green, Hazel, Other.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.61 Course Completion Date
- **What it is:** The student's Course Completion Date.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.62 RT Vehicle Type
- **What it is:** The vehicle type for the road test.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.63 CID #
- **What it is:** CID number (meaning not documented).
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.64 Member Expiration
- **What it is:** The student's Member Expiration.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.65 testradio (custom radios)
- **What it is:** The student's testradio (custom radios). **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Radio options.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.66 Is this a Limited Term Permit? (Non-Renewable, Non Transferrable)
- **What it is:** The student's Is this a Limited Term Permit? (Non-Renewable, Non Transferrable).
- **Type and options:** Radio: Yes, No.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.67 Parent Class Attended Location
- **What it is:** The student's Parent Class Attended Location.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.68 Certificate#
- **What it is:** The student's Certificate#.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.69 Date picker 3
- **What it is:** The student's Date picker 3. **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.70 O.L. Drivers Ed Cert #
- **What it is:** The student's O.L. Drivers Ed Cert #.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.71 Extension Date (New Deadline)
- **What it is:** A new completion deadline after an extension.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Overrides the package Completion Deadline *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.72 DE Certificate #
- **What it is:** The student's DE Certificate #.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.73 Parent Email 1
- **What it is:** The student's Parent Email 1.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Messages > Compose can send to Parent Email 1.
- **Example:** —
- **Tips / common mistakes:** —

### 4.74 Funding
- **What it is:** The student's Funding. **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Dropdown: Source A, Source B, NA.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.75 Payment Plan
- **What it is:** The student's Payment Plan.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.76 Parent Name
- **What it is:** The student's Parent Name.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.77 Parent Email 2
- **What it is:** The student's Parent Email 2.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Messages > Compose.
- **Example:** —
- **Tips / common mistakes:** —

### 4.78 Parent Phone
- **What it is:** The student's Parent Phone.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.79 Citizenship
- **What it is:** The student's Citizenship.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.80 Ethnicity
- **What it is:** The student's Ethnicity.
- **Type and options:** Dropdown: Not Hispanic/Latino, Hispanic/Latino.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.81 Residency Declaration
- **What it is:** The student's Residency Declaration. **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Dropdown: testcase23, option 1, option 2.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.82 Location of previously completed parent class
- **What it is:** The student's Location of previously completed parent class.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.83 Preferred Name
- **What it is:** The student's Preferred Name.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.84 School Form
- **What it is:** The student's School Form.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.85 Disable Self Scheduling
- **What it is:** Blocks self-scheduling.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Student portal.
- **Example:** —
- **Tips / common mistakes:** —

### 4.86 Transfer Classroom Completion Date
- **What it is:** Tooltip: "Transfer Classroom Completion Date for TX states."
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.87 Parent Class Sibling Attended Location
- **What it is:** The student's Parent Class Sibling Attended Location.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.88 Medical Conditions
- **What it is:** The student's Medical Conditions.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** Sensitive.

### 4.89 Height
- **What it is:** The student's Height.
- **Type and options:** Dropdowns: feet 0–12, inches 0–11.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.90 Preferred Nickname
- **What it is:** The student's Preferred Nickname.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.91 Home Pickup/Dropoff (Address 1/2)
- **What it is:** Allows home pickup at address 1 or 2.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Pickup options in scheduling *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.92 Date of previously completed parent class
- **What it is:** The student's Date of previously completed parent class.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.93 TextBox14
- **What it is:** The student's TextBox14. **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.94 AAA Member #
- **What it is:** The student's AAA Member #.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.95 DE Cert Issued Date
- **What it is:** The student's DE Cert Issued Date.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.96 Online Provider Name
- **What it is:** The student's Online Provider Name.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.97 Drivers Ed Cert Issued Date
- **What it is:** The student's Drivers Ed Cert Issued Date.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.98 Terms & Conditions
- **What it is:** Records when the student agreed to the terms.
- **Type and options:** Checkbox plus a timestamp.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.99 TextBox16
- **What it is:** The student's TextBox16. **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.100 TextBox17
- **What it is:** The student's TextBox17. **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.101 Preferred Pronoun
- **What it is:** The student's Preferred Pronoun.
- **Type and options:** Dropdown: He, Him / She, Her / They, Them.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.102 textbox8
- **What it is:** The student's textbox8. **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.103 BTW Completed Date
- **What it is:** The student's BTW Completed Date.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.104 Eye Test Result
- **What it is:** The student's Eye Test Result.
- **Type and options:** Dropdown: Referred, Pass, Restricted.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.105 Wear Glasses Contacts
- **What it is:** The student's Wear Glasses Contacts.
- **Type and options:** Dropdown: No vision aids, Glass/Contact.
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.106 test
- **What it is:** The student's test. **School-configured custom field** (it comes from this school's form setup, so other schools will see different fields).
- **Type and options:** Field labelled "test".
- **Required?** No
- **What to enter:** Per the student's records.
- **How it's used in the system:** Stored on the student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** SHOW MORE FIELDS, SAVE

## Sample customer questions (spoken-style answers)
- **"How do I resend a student's login?"** — "Open their profile and press Send Username/Password, by email or by text."
- **"Where do I see the permit dates?"** — "In the profile, under DL/Permit Issued and DL Permit Expiration. The 91, 121, and 181 day dates are calculated for you."
- **"Why are there fields called TextBox14?"** — "Those are custom fields set up for your school's account."
- **"How do I stop a student self-scheduling?"** — "Tick Disable Self Scheduling in their profile and save."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** show or hide fields, make them read-only or required, and choose list columns.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/Read All/Read Own/View on this page.

Full details, option by option: **S16-student-account-profile-settings**.

## Screenshots
- `21-student-profile.png`: Profile
