pages: new-student-enrollment
# New Student Enrollment

**People ask this as:** enroll a student, new student, sign up student, register a student, new enrollment

**Page location:** New Student Enrollment
**Page URL:** https://www.tds.ms/CentralizeAdmin/Enrollment/newstudentEnrollment

**How to get here:** Left menu: New Student Enrollment.

![How to get here: New Student Enrollment](/kb-media/NAV-14-new-student-enrollment.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** New Student Enrollment (sidebar)
**URL pattern:** `(New Student Enrollment page)`
**Page heading:** "New Student Enrollment" (collapsible "Learn about this page")
**Screenshots:** `16-new-enrollment-initial.png`, `17-new-enrollment-adult-form.png`, `18-new-enrollment-class-selection.png`, `47-enroll-type-teen.png`, `48-enroll-type-knowledge-test.png`, `49-enroll-type-road-test.png`, `50-enroll-type-oe5.png`, `51-enroll-type-oe6.png`, `52-enroll-class-selection-dropdown.png`

> **Known gaps:** All six Student Information Types are now documented. Nothing was submitted. Some dropdown options are test values or school-specific. The enrollment payment forms are covered in doc 17. Screenshot 18 was checked and is valid.

## 1. Purpose and when to use it in onboarding
Staff use this page to enroll a new student into a package or class and, if they want, take payment.
**Order:** Services (Packages) and classes, locations, staff, and a payment gateway need to exist first. Do a test enrollment once setup is done *(general guidance)*.

## 2. Step-by-step walkthrough
1. Click **New Student Enrollment**.
2. On the right, choose the Student Information Type.
3. On the left, pick the Package or Class tab, set the DOB, and click **PROCEED**.
4. Choose the package or class.
5. Fill in the student form (First Name, Last Name, Email, and DOB are required).
6. Click **SAVE**. It asks: "Are you sure you want to save this enrollment without applying payment?" Or click **APPLY PAYMENT & SAVE** and pick a method.

## 3. Left panel — selection

### 3.1 Package Selection / Class Selection tabs
- **What it is:** Choose whether you start from a package or from a class.
- **Type and options:** Tabs: PACKAGE SELECTION, CLASS SELECTION.
- **Required?** No
- **What to enter:** Pick one.
- **How it's used in the system:** Decides what the enrollment is based on.
- **Example:** PACKAGE SELECTION
- **Tips / common mistakes:** —

### 3.2 Description banner
- **What it is:** Shows the description of the selected package or class.
- **Type and options:** Read-only banner.
- **Required?** —
- **What to enter:** —
- **How it's used in the system:** Reference.
- **Example:** —
- **Tips / common mistakes:** —

### 3.3 Select DOB
- **What it is:** The student's date of birth, used to filter what they're eligible for.
- **Type and options:** Dropdowns: Month (Jan–Dec), Day (01–31), Year (2015 down to about 1920), plus a PROCEED button.
- **Required?** No
- **What to enter:** The DOB, then click PROCEED.
- **How it's used in the system:** Filters eligible items by age (see Packages > Service Criteria). Pre-fills Date of Birth on the right, where it's locked.
- **Example:** Jan 01 1990
- **Tips / common mistakes:** Get the DOB right, because it's locked on the right side.

### 3.4 Package Selection / Class Selection dropdown
- **What it is:** The package or class to enroll in.
- **Type and options:** Dropdown (339 packages in the test account). Tooltips: "Select Package", "Select class service".
- **Required?** No
- **What to enter:** The package or class.
- **How it's used in the system:** Creates the enrollment and pricing.
- **Example:** Teen Complete Package
- **Tips / common mistakes:** —

## 4. Right panel — STUDENT INFORMATION (Adult form)

### 4.1 Student Information Type
- **What it is:** The kind of student form to load.
- **Type and options:** Dropdown: Teen, Adult, Knowledge Test, Road Test, OE 5, OE 6. Tooltip: "Select student info type".
- **Required?** No
- **What to enter:** The student type.
- **How it's used in the system:** Loads the matching form. Only Adult was observed.
- **Example:** Adult
- **Tips / common mistakes:** Teen probably adds parent fields *(general guidance)* (not opened).

### 4.2 Assign to Staff
- **What it is:** The staff member who owns the student.
- **Type and options:** Dropdown (Please Select plus about 127 staff).
- **Required?** No
- **What to enter:** Staff.
- **How it's used in the system:** Student Account > Assign To Staff.
- **Example:** —
- **Tips / common mistakes:** —

### 4.3 Assign To Location
- **What it is:** The student's location.
- **Type and options:** Dropdown (about 92 locations).
- **Required?** No
- **What to enter:** Location.
- **How it's used in the system:** Scheduling and coverage *(general guidance)*.
- **Example:** Downtown Office
- **Tips / common mistakes:** —

### 4.4 First Name
- **What it is:** First name.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** First name.
- **How it's used in the system:** Student account.
- **Example:** —
- **Tips / common mistakes:** —

### 4.5 Middle Name
- **What it is:** Middle name.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** —
- **How it's used in the system:** Student account.
- **Example:** —
- **Tips / common mistakes:** —

### 4.6 Last Name
- **What it is:** Last name.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Last name.
- **How it's used in the system:** Student account.
- **Example:** —
- **Tips / common mistakes:** —

### 4.7 Address
- **What it is:** Street address.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Address.
- **How it's used in the system:** Pickup and coverage *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.8 City
- **What it is:** City.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** —
- **How it's used in the system:** —
- **Example:** —
- **Tips / common mistakes:** —

### 4.9 Zip Code
- **What it is:** ZIP.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** ZIP.
- **How it's used in the system:** Probably used by ZIP coverage filters *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.10 Apartment #
- **What it is:** Unit number.
- **Type and options:** Text box, (i) icon.
- **Required?** No
- **What to enter:** Unit number.
- **How it's used in the system:** Address.
- **Example:** —
- **Tips / common mistakes:** —

### 4.11 Email
- **What it is:** The student's email.
- **Type and options:** Text box, (i) icon.
- **Required?** **Yes** (red *)
- **What to enter:** A valid email.
- **How it's used in the system:** Login and enrollment emails *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** It's required.

### 4.12 Home Phone + Send Texts
- **What it is:** Phone, plus permission to text it.
- **Type and options:** Text box plus a Send Texts checkbox (ticked by default).
- **Required?** No
- **What to enter:** Phone.
- **How it's used in the system:** SMS messages *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.13 Emergency Name
- **What it is:** Emergency contact name.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** —
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 4.14 Emergency Phone + Send Texts
- **What it is:** Emergency contact phone.
- **Type and options:** Text box plus Send Texts (ticked by default).
- **Required?** No
- **What to enter:** —
- **How it's used in the system:** Record / SMS.
- **Example:** —
- **Tips / common mistakes:** —

### 4.15 Emergency Relationship
- **What it is:** How the contact is related.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** —
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 4.16 Gender
- **What it is:** Gender.
- **Type and options:** Radio: Male, Female, Transgender, Agender, Other Gender.
- **Required?** No
- **What to enter:** Optional.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 4.17 Date of Birth
- **What it is:** DOB.
- **Type and options:** Month/day/year, pre-filled from the left panel and locked.
- **Required?** **Yes** (red *)
- **What to enter:** Set it on the left.
- **How it's used in the system:** Age eligibility.
- **Example:** —
- **Tips / common mistakes:** —

### 4.18 High School (If applicable)
- **What it is:** The student's high school.
- **Type and options:** Dropdown (52 schools).
- **Required?** No
- **What to enter:** School.
- **How it's used in the system:** Reports and filters *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.19 Permit #
- **What it is:** Learner permit number.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** The number.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 4.20 Permit Issued Date
- **What it is:** Date the permit was issued.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Date.
- **How it's used in the system:** Probably used for permit-based dates *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.21 Permit Expiration Date
- **What it is:** Date the permit expires.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Date.
- **How it's used in the system:** Expiry warnings (see Scheduler Settings).
- **Example:** —
- **Tips / common mistakes:** —

### 4.22 Medical or physical conditions
- **What it is:** "Do you have any medical or physical conditions that we should be aware of?"
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** Relevant info.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** Sensitive.

### 4.23 Disable Self Scheduling
- **What it is:** Stops this student from self-scheduling.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it to block self-scheduling.
- **How it's used in the system:** Student portal scheduling.
- **Example:** —
- **Tips / common mistakes:** —

### 4.24 Terms and Conditions agreement
- **What it is:** "I have read and agreed to … Terms and Conditions."
- **Type and options:** Checkbox, (i) "Terms and Condition". The TERMSS button shows the terms.
- **Required?** No
- **What to enter:** Tick it once the student agrees.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

### 4.25 Student Notes
- **What it is:** Notes.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** Notes.
- **How it's used in the system:** Record.
- **Example:** —
- **Tips / common mistakes:** —

## 5. Student Information Type — Teen form

### 5.1 Residency Declaration
- **What it is:** The "Residency Declaration" field.
- **Type and options:** Dropdown: Please Select, testcase23, option 1, option 2 (test values).
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.2 Student Type
- **What it is:** The "Student Type" field.
- **Type and options:** Teen/Adult.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.3 Student Status
- **What it is:** The "Student Status" field.
- **Type and options:** Dropdown: Activated, Completed, Not Activated, Pending, Potential, Web Signup.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.4 Assign To Location
- **What it is:** The "Assign To Location" field.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.5 Assign to Staff
- **What it is:** The "Assign to Staff" field.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.6 First Name
- **What it is:** The "First Name" field.
- **Type and options:** Text box. Tooltip: "TEEN FIRST NAME".
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.7 Middle Name
- **What it is:** The "Middle Name" field.
- **Type and options:** Text box plus an "I don't have a middle name" checkbox. Tooltip: "Please Enter Middle Name".
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.8 Last Name
- **What it is:** The "Last Name" field.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.9 Address
- **What it is:** The "Address" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.10 City
- **What it is:** The "City" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.11 State
- **What it is:** The "State" field.
- **Type and options:** Dropdown (default WA).
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.12 Zip Code
- **What it is:** The "Zip Code" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.13 Cell Phone
- **What it is:** The "Cell Phone" field.
- **Type and options:** Text box + Send Texts checkbox (ticked by default).
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.14 Home Phone
- **What it is:** The "Home Phone" field.
- **Type and options:** Text box + Send Texts checkbox (ticked by default).
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.15 Email
- **What it is:** The "Email" field.
- **Type and options:** Text box, (i) icon.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.16 Parent Name
- **What it is:** The "Parent Name" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.17 Parent Phone
- **What it is:** The "Parent Phone" field.
- **Type and options:** Text box + Send Texts checkbox (ticked by default).
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.18 Parent Email
- **What it is:** The "Parent Email" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.19 Parent Email 2
- **What it is:** The "Parent Email 2" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.20 Road Test Status
- **What it is:** The "Road Test Status" field.
- **Type and options:** Dropdown: Please Select plus test values (dsstest, dssstest222, Rt1), (i) icon.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.21 Social Security Number
- **What it is:** The "Social Security Number" field.
- **Type and options:** Text box. Tooltip: "Please Enter Valid Social Security Number".
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.22 Student Signature
- **What it is:** The "Student Signature" field.
- **Type and options:** Signature field.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.23 Parent Class Different School
- **What it is:** The "Parent Class Different School" field.
- **Type and options:** Yes/No.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.24 Sibling License #
- **What it is:** The "Sibling License #" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.25 Sibling Name
- **What it is:** The "Sibling Name" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.26 Eye Colour
- **What it is:** The "Eye Colour" field.
- **Type and options:** Dropdown: Blue, Brown, Gray, Green, Hazel, Other.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.27 Gender
- **What it is:** The "Gender" field.
- **Type and options:** Radio: Male, Female, Transgender, Agender, Other Gender.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.28 Date of Birth
- **What it is:** The "Date of Birth" field.
- **Type and options:** Month/day/year.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.29 High School (If applicable)
- **What it is:** The "High School (If applicable)" field.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.30 Medical conditions
- **What it is:** The "Medical conditions" field.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.31 Permit #
- **What it is:** The "Permit #" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.32 Permit Expiration Date
- **What it is:** The "Permit Expiration Date" field.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.33 Permit Issued Date
- **What it is:** The "Permit Issued Date" field.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.34 CLICK HERE TO VIEW TERMS AND CONDITIONS.
- **What it is:** The "CLICK HERE TO VIEW TERMS AND CONDITIONS." field.
- **Type and options:** Button.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.35 Eye Test Result
- **What it is:** The "Eye Test Result" field.
- **Type and options:** Dropdown: Referred, Pass, Restricted.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.36 Disable Self Scheduling
- **What it is:** The "Disable Self Scheduling" field.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.37 CID #
- **What it is:** The "CID #" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.38 Payment Plan
- **What it is:** The "Payment Plan" field.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.39 Preferred Pronoun
- **What it is:** The "Preferred Pronoun" field.
- **Type and options:** Dropdown: He, Him / She, Her / They, Them.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.40 AAA Member #
- **What it is:** The "AAA Member #" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.41 Student Notes
- **What it is:** The "Student Notes" field.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.42 Height
- **What it is:** The "Height" field.
- **Type and options:** Feet 0–12, inches 0–11.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.43 Terms agreement
- **What it is:** The "Terms agreement" field.
- **Type and options:** Checkbox "I have read and agreed to Driving School Terms and Conditions", (i) "Terms and Condition".
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 5.44 Date Picker 18
- **What it is:** The "Date Picker 18" field.
- **Type and options:** Date picker. Probably a school-configured custom date field *(general guidance)*.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

**Shared by all types:** the Assign selects; SAVE; APPLY PAYMENT & SAVE (Process Credit Card, Enter Swiped Transaction, Enter Cash Payment, Enter Check Payment, E-Check, Rewards Cash, Gift Card, Debit Card, Process ACH). The SAVE confirmation reads "Are you sure you want to save this enrollment without applying payment?". State defaults to WA. Some fields (Maryland/Cecil residency, the test-valued dropdowns, Date Picker 12–18, TextBox7) are **school-configured** and will be different in other accounts.

## 6. Student Information Type — Knowledge Test form

### 6.1 Student Type
- **What it is:** The "Student Type" field.
- **Type and options:** Dropdown, (i) icon.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.2 First Name
- **What it is:** The "First Name" field.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.3 Middle Name
- **What it is:** The "Middle Name" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.4 Last Name
- **What it is:** The "Last Name" field.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.5 Address
- **What it is:** The "Address" field.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.6 City
- **What it is:** The "City" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.7 teApartment #
- **What it is:** The "teApartment #" field.
- **Type and options:** Text box (label shown exactly like this), (i) icon.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.8 State
- **What it is:** The "State" field.
- **Type and options:** Dropdown.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.9 int_Funding
- **What it is:** The "int_Funding" field.
- **Type and options:** Dropdown: Source A, Source B, NA.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.10 Zip Code
- **What it is:** The "Zip Code" field.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.11 Student Email
- **What it is:** The "Student Email" field.
- **Type and options:** Text box, (i) icon.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.12 Cell Phone
- **What it is:** The "Cell Phone" field.
- **Type and options:** Text box + Send Texts checkbox (ticked by default).
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.13 Home Phone
- **What it is:** The "Home Phone" field.
- **Type and options:** Text box + Send Texts checkbox (ticked by default).
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.14 Social Security Number
- **What it is:** The "Social Security Number" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.15 Road Test Status
- **What it is:** The "Road Test Status" field.
- **Type and options:** Dropdown: Failed, Passed, Did Not Take, N/A.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.16 Residency Declaration
- **What it is:** The "Residency Declaration" field.
- **Type and options:** Dropdown: Out Of State, Maryland County, Harford County, Kent County, Cecil County.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.17 Citizenship
- **What it is:** The "Citizenship" field.
- **Type and options:** Dropdown: Foreign Country Of Citizenship, Type Of Visa, Permanent Resident Alien, US.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.18 Ethnicity
- **What it is:** The "Ethnicity" field.
- **Type and options:** Dropdown: Not Hispanic/Latino, Hispanic/Latino.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.19 Have You Been Resident Of Cecil More Than 3 Years
- **What it is:** The "Have You Been Resident Of Cecil More Than 3 Years" field.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.20 Have You Been Resident Of Maryland More Than 3 Years
- **What it is:** The "Have You Been Resident Of Maryland More Than 3 Years" field.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.21 Permit #
- **What it is:** The "Permit #" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.22 Permit Issued Date
- **What it is:** The "Permit Issued Date" field.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.23 Permit Expiration Date
- **What it is:** The "Permit Expiration Date" field.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.24 Disable Self Scheduling
- **What it is:** The "Disable Self Scheduling" field.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.25 Payment Plan
- **What it is:** The "Payment Plan" field.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.26 Student Notes
- **What it is:** The "Student Notes" field.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.27 CID #
- **What it is:** The "CID #" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.28 Preferred Nickname
- **What it is:** The "Preferred Nickname" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.29 TextBox7
- **What it is:** The "TextBox7" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.30 Road Test Readiness
- **What it is:** The "Road Test Readiness" field.
- **Type and options:** Dropdown: Not Ready, Ready, N/A.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.31 Preferred Name
- **What it is:** The "Preferred Name" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.32 Date Picker 12
- **What it is:** The "Date Picker 12" field.
- **Type and options:** Date picker. Probably a school-configured custom date field *(general guidance)*.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.33 Date Picker 13
- **What it is:** The "Date Picker 13" field.
- **Type and options:** Date picker. Probably a school-configured custom date field *(general guidance)*.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.34 Date Picker 14
- **What it is:** The "Date Picker 14" field.
- **Type and options:** Date picker. Probably a school-configured custom date field *(general guidance)*.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.35 Date Picker 15
- **What it is:** The "Date Picker 15" field.
- **Type and options:** Date picker. Probably a school-configured custom date field *(general guidance)*.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.36 Date Picker 16
- **What it is:** The "Date Picker 16" field.
- **Type and options:** Date picker. Probably a school-configured custom date field *(general guidance)*.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.37 Date Picker 17
- **What it is:** The "Date Picker 17" field.
- **Type and options:** Date picker. Probably a school-configured custom date field *(general guidance)*.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.38 Date Picker 18
- **What it is:** The "Date Picker 18" field.
- **Type and options:** Date picker. Probably a school-configured custom date field *(general guidance)*.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

## 7. Student Information Type — Road Test form (same as Knowledge Test, plus/changed)

### 7.1 Middle Name (Road Test)
- **What it is:** The "Middle Name (Road Test)" field.
- **Type and options:** Text box plus "I don't have a middle name" checkbox.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.2 City (Road Test)
- **What it is:** The "City (Road Test)" field.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.3 Gender
- **What it is:** The "Gender" field.
- **Type and options:** Radio: Male, Female, Transgender, Agender, Other Gender.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.4 Date of Birth
- **What it is:** The "Date of Birth" field.
- **Type and options:** Month/day/year.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.5 Medical conditions
- **What it is:** The "Medical conditions" field.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.6 CLICK TO VIEW TERMS AND CONDITIONS1
- **What it is:** The "CLICK TO VIEW TERMS AND CONDITIONS1" field.
- **Type and options:** Button.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.7 Terms agreement
- **What it is:** The "Terms agreement" field.
- **Type and options:** Checkbox "I have read and agreed to … Terms and Conditions".
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.8 Preferred Nickname (Road Test)
- **What it is:** The "Preferred Nickname (Road Test)" field.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.9 Field order
- **What it is:** The "Field order" field.
- **Type and options:** Home Phone comes before Cell Phone* on this form.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

## 8. Student Information Type — OE 5 form

### 8.1 Assign To Location
- **What it is:** The "Assign To Location" field.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.2 Student Type
- **What it is:** The "Student Type" field.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.3 First Name
- **What it is:** The "First Name" field.
- **Type and options:** Text box, (i) icon.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.4 Middle Name
- **What it is:** The "Middle Name" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.5 Last Name
- **What it is:** The "Last Name" field.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.6 Address
- **What it is:** The "Address" field.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.7 City
- **What it is:** The "City" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.8 State
- **What it is:** The "State" field.
- **Type and options:** Dropdown.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.9 Zip Code
- **What it is:** The "Zip Code" field.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.10 Student Email
- **What it is:** The "Student Email" field.
- **Type and options:** Text box, (i) icon.
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.11 Cell Phone
- **What it is:** The "Cell Phone" field.
- **Type and options:** Text box + Send Texts checkbox (ticked by default).
- **Required?** **Yes** (red *)
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.12 Home Phone
- **What it is:** The "Home Phone" field.
- **Type and options:** Text box + Send Texts checkbox (ticked by default).
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.13 Social Security Number
- **What it is:** The "Social Security Number" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.14 Have You Been Resident Of Maryland More Than 3 Years
- **What it is:** The "Have You Been Resident Of Maryland More Than 3 Years" field.
- **Type and options:** Dropdown.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.15 Date of Birth
- **What it is:** The "Date of Birth" field.
- **Type and options:** Month/day/year (not required).
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.16 Permit #
- **What it is:** The "Permit #" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.17 Permit Issued Date
- **What it is:** The "Permit Issued Date" field.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.18 Permit Expiration Date
- **What it is:** The "Permit Expiration Date" field.
- **Type and options:** Date picker.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.19 Disable Self Scheduling
- **What it is:** The "Disable Self Scheduling" field.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.20 Payment Plan
- **What it is:** The "Payment Plan" field.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.21 CLICK TO VIEW TERMS AND CONDITIONS
- **What it is:** The "CLICK TO VIEW TERMS AND CONDITIONS" field.
- **Type and options:** Button.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.22 Terms agreement
- **What it is:** The "Terms agreement" field.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.23 Student Notes
- **What it is:** The "Student Notes" field.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.24 CID #
- **What it is:** The "CID #" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.25 Preferred Nickname
- **What it is:** The "Preferred Nickname" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.26 TextBox7
- **What it is:** The "TextBox7" field.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Per the student.
- **How it's used in the system:** Stored on the new student record *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

## 9. Student Information Type — OE 6 form

### 9.1 OE 6 fields
- **What it is:** Same field set as Road Test (see 3.x Road Test plus the Knowledge Test base).
- **Type and options:** Student Type, First*, Middle* (+ no-middle checkbox), Last*, Address*, City*, Apartment #*, State*, int_Funding, Zip*, Email*, Home Phone, Cell Phone*, Road Test Status, SSN, Gender, DOB*, Permit #/Issued/Expiration, medical conditions, Disable Self Scheduling, Payment Plan, Terms checkbox, Student Notes, CID #, Preferred Nickname*, TextBox7, Road Test Readiness, Residency Declaration, Citizenship, Ethnicity, Cecil/Maryland resident questions, Preferred Name, Date Picker 12–18*.
- **Required?** Mixed (as listed)
- **What to enter:** See the Road Test form.
- **How it's used in the system:** An enrollment form for the OE 6 contract type.
- **Example:** —
- **Tips / common mistakes:** —

## 10. Class Selection tab — dropdown

### 10.1 Class Selection dropdown
- **What it is:** After you set the DOB and click PROCEED on the CLASS SELECTION tab, a dropdown of classroom products appears.
- **Type and options:** Dropdown with an (i) icon (59 classroom products in the test account).
- **Required?** No
- **What to enter:** The class product.
- **How it's used in the system:** Creates the class enrollment.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** PROCEED; TERMSS; SAVE; APPLY PAYMENT & SAVE (Process Credit Card, Enter Swiped Transaction, Enter Cash Payment, Enter Check Payment, E-Check, Rewards Cash, Gift Card, Debit Card, Process ACH)

## Dependencies and common mistakes
- Choosing the DOB and clicking PROCEED filters packages by age.
- The DOB is locked on the right side.
- Card payments need a gateway set up (doc 12).

## Sample customer questions (spoken-style answers)
- **"How do I enroll a walk-in?"** — "Open New Student Enrollment. Choose the student type, set their birth date and press Proceed, pick a package, fill in their details, then save or apply payment and save."
- **"Why can't I find a package?"** — "The birth date filters packages by age, and the package needs to be active."
- **"Can I take cash?"** — "Yes. Use Apply Payment and Save and choose Enter Cash Payment."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** use the shared screen documented in S00-generic-page-settings.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/Read All/Read Own/View on this page.

Full details, option by option: **S14-new-student-enrollment-settings**.

## Screenshots
- `16-new-enrollment-initial.png`: Initial
- `17-new-enrollment-adult-form.png`: Adult form (Package tab)
- `18-new-enrollment-class-selection.png`: Class Selection tab
