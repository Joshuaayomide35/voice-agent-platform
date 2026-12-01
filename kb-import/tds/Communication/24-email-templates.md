pages: email-templates, /Settings/EmailTemplateSettings
# Email Templates

**People ask this as:** email templates, edit email template, automated emails, notification emails

**Page location:** Communication > Email Templates
**Page URL:** https://www.tds.ms/CentralizeAdmin/Settings/EmailTemplateSettings/EmailTemplateSettings

**How to get here:** Left menu: Communication > Email Templates.

![How to get here: Communication > Email Templates](/kb-media/NAV-24-email-templates.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Communication > Email Templates
**URL pattern:** `/Settings/EmailTemplateSettings`
**Page heading:** STUDENT PORTAL / STAFF MOBILE / ADMIN PORTAL / REMINDERS EMAILS
**Screenshots:** `80-email-templates-student-portal.png`, `81-email-templates-staff-mobile.png`, `82-email-templates-admin-portal.png`, `83-email-templates-reminders.png`, `84-email-template-edit-modal.png`

> **Known gaps:** Only the Reminders > Balance Reminder edit modal was opened. The edit modals for the other tabs may not have Timing or Recipient Criteria (not checked). The mobile-preview, view, and history icons weren't opened. Nothing was saved.

## 1. Purpose and when to use it in onboarding
Controls every automatic email the system sends: the text, subject, on/off switch, recipients, and (for reminders) the timing.

**Onboarding order:** Do it before go-live, after Company Info (01, for the [School…] merge data) and your Services (09). Check which emails are Sending = YES *(general guidance)*.

## 2. Step-by-step walkthrough
1. Open Communication > Email Templates.
2. Pick a tab: STUDENT PORTAL, STAFF MOBILE, ADMIN PORTAL, or REMINDERS.
3. Find the email and click edit.
4. Set Send Email, the subject, text, recipients, and attachments (and for reminders, the timing).
5. SAVE.

## 3. Edit Email Template modal

### 3.1 Send Email
- **What it is:** Turns this email on or off.
- **Type and options:** Toggle (YES/NO).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** The Sending column shows YES or NO.
- **Example:** YES
- **Tips / common mistakes:** —

### 3.2 Email Subject
- **What it is:** The subject line.
- **Type and options:** Text box. Tooltip: "Enter email subject."
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** Your balance with [SchoolName]
- **Tips / common mistakes:** —

### 3.3 Email Text
- **What it is:** The email body.
- **Type and options:** Rich-text editor with merge-field chips such as [SchoolName], [StudentFirstNameLastName], [AmountBalance].
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** The merge fields are filled in for each student when the email is sent.
- **Example:** —
- **Tips / common mistakes:** Don't break the [bracket] merge fields.

### 3.4 PREVIEW device toggles
- **What it is:** Previews the email on different screen sizes.
- **Type and options:** Buttons.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.5 Email Timing
- **What it is:** When a reminder goes out (seen on Reminders > Balance Reminder).
- **Type and options:** Text + date, e.g. "Send monthly, starting on this date (Email sent at 9:00 AM EST)".
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Schedules the reminder.
- **Example:** —
- **Tips / common mistakes:** —

### 3.6 Recipient Criteria
- **What it is:** Limits which accounts get the reminder.
- **Type and options:** Number: "Send to student accounts created within last __ days".
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** 90
- **Tips / common mistakes:** —

### 3.7 To: Student / CC: Office / CC: Instr/Teacher / CC: Parent
- **What it is:** Who gets the email.
- **Type and options:** Checkboxes.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.8 Additional Email
- **What it is:** Extra recipients.
- **Type and options:** Text box (comma-separated emails).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** office@school.com
- **Tips / common mistakes:** —

### 3.9 Attachments (x3)
- **What it is:** PDF attachments.
- **Type and options:** Upload slots. "Upload only .PDF file and it's size should not be greater than 10MB".
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** PDF, max 10 MB.

### 3.10 Merge field list
- **What it is:** Inserts a placeholder into the text.
- **Type and options:** A scrolling list ([12MonthsFromEnrollmentDate], [AdminPortalLoginLink], [AmountBalance], [AppointmentDate], …), each with a + to insert it.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

**Buttons:** SAVE, CLOSE.

## 4. List columns reference

### 4.1 Template list (all tabs)

#### 4.1.1 Email Name
The name of the trigger. Examples: Student Portal has Adult In-Car Appointment Cancellation (No Fee), Billing: Payment Confirmation, Authorization Code… Staff Mobile has Appointment Completion (Sign via email), ClassRoom Attendance Marked Absent… Admin Portal has Adjustment Received, Bulk Appointment Confirmation… Reminders has Balance Reminder, Birthday Reminder, BTW Reminder Email, Classroom Session Reminder 01–07+.

#### 4.1.2 Email Subject
The subject line.

#### 4.1.3 Sending
YES (green) / NO (red). Whether the email goes out.

#### 4.1.4 Action
Edit, mobile preview, view (eye), and history (clock).

## Buttons and actions
Edit icon, SAVE, CLOSE.

## Dependencies and common mistakes
The merge fields come from Company Info and the student records. Sending must be YES for an email to go out (e.g. Adjustment Received was NO). Some Classroom Session Reminders (03+) were NO.

## Sample customer questions (spoken-style answers)
- **"How do I turn off a reminder email?"** — "Open Email Templates, go to Reminders, edit the email, set Send Email to No, and save."
- **"Can I copy the office on emails?"** — "Yes. In the template, tick CC Office, or add addresses under Additional Email."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** nothing page-specific. Page Settings opens the generic enrollment settings screen (S00-generic-page-settings).
- **User Rights:** User Rights controls which staff types can Edit on this page.

Full details, option by option: **S24-email-templates-settings**.

## Screenshots
- `80-email-templates-student-portal.png`: Student Portal tab
- `81-email-templates-staff-mobile.png`: Staff Mobile tab
- `82-email-templates-admin-portal.png`: Admin Portal tab
- `83-email-templates-reminders.png`: Reminders tab
- `84-email-template-edit-modal.png`: Edit Email Template (Balance Reminder)
