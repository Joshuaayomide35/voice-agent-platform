# TDS Feature Directory — Where Do I Do X?

**Audience:** the Grok/xAI voice onboarding agent.
**Purpose:** a quick lookup for "where do I do X?" and "what does feature Y do?" questions. It covers every page in KB docs 01–76, grouped by area, with a short description, sample questions, the menu path, the page link, and the detailed doc.

> **Source rule:** Everything here is summarized from KB docs 01–76. If a detail isn't here, open the detailed doc. Don't guess features that aren't listed.

## How to use this directory

1. **Match the question to a feature.** Listen for what the user wants to do, then find the closest entry. The "Common questions this answers" lists are examples, not exact matches. If two entries could fit, ask a short clarifying question, for example: "Do you mean texting one student, or a whole group?"
2. **Say the menu path out loud.** Read it slowly, one level at a time. For example: "In the menu on the left, click Account Management, then Locations." Pause and confirm they've found it.
3. **Offer the link only when it's usable.**
   - Links with a *session-specific* note contain a login token from our capture session. They won't work for the user, so always guide them by the menu path instead.
   - Pages in the separate **SMS**, **File Management**, and **Vehicle Maintenance** apps have to be opened from the TDS sidebar first. Give the menu path first. After the app is open, the user can use the link to jump to a page inside it.
4. **Open the detailed doc for step-by-step help.** If the user wants to actually do the task, or asks about a specific field, open the doc named in "Details" and walk them through it one step at a time.
5. **Say so when something isn't covered.** If no entry fits, say: "I don't have that one in my guide. I'll note it for our support team." Help (doc 76) lists the support contacts.

> **Customization questions:** if the user wants to hide or show fields or columns, change defaults or help text, or change who can add, edit or delete something, use **00-customization-index**. It points to the page settings (gear) doc for each page.

### Areas

- **Setup:** Company Info, Locations, Staff, Vehicle List, Services — Components (Products), Services — Fees, Services — Discounts, Services — Miscellaneous, Services — Services (Packages)
- **Students:** Student Leads, New Student Enrollment, Advanced Search, Student Account — Profile, Student Account — Enrollment/Billing, Student Account — Appointments, Files, Messages, Student Account — TPR, Quiz/Tests, Activity Log
- **Scheduling:** Scheduling — Schedulers, Manage Time Slots, Classroom — Class List and New Class, Scheduling — Single Location, Scheduling — Multi Vehicle, Scheduling — Corporate Time Off, Scheduling — Staff Appointment List
- **Communication:** Communication Center, Email Templates, Student Resources
- **SMS:** SMS Dashboard, SMS Chat, Bulk SMS, SMS Invite, SMS Settings — General, SMS Settings — Templates, SMS Settings — User Rights, SMS History, SMS Conversation History
- **Website:** Website Content — Widget, Website FAQ
- **Quizzes/Files:** Online Quiz / Tests (Quiz Exams list), Add Quiz, File Management (home), File Upload — Student(s)
- **Payroll/Admin:** Payroll Management, High Schools, How Did You Hear
- **Vehicle Maintenance:** Vehicle Maintenance — Dashboard, Vehicle Maintenance — Manage Tasks, Vehicle Maintenance — Recurring Task Setup, Vehicle Maintenance — Device Management, Vehicle Maintenance — Rights Management, Vehicle Maintenance — Service Provider, Vehicle Maintenance — Task Category, Vehicle Maintenance — Task Type, Vehicle Maintenance — Vehicle Settings, Vehicle Maintenance — Vehicle Tracking, Vehicle Maintenance — New Report, Vehicle Maintenance — My Reports
- **Configuration:** Account Settings, Scheduler Settings, Integrate Payment, Marketplace, Security Policies, Zip Code Coverage, User Rights, Portal Settings — Admin Settings (Home page), Staff Mobile Settings — Home, Staff Mobile Settings — Global Settings, Staff Mobile Settings — Scheduler Settings, Staff Mobile Settings — Student Profile, Staff Mobile Settings — Staff Appointment List Settings, Staff Mobile Settings — My Profile, Portal Settings — OE Settings (Online Enrollment)
- **AI:** AI — AI Features (Campaigns, AI4 - IRefer), AI — AI Calling
- **Invoicing:** Invoice — Invoicing, Invoice — DSS Invoicing
- **Help:** Help and Onboarding

## 1. Setup

### Company Info

The school's identity record: name, license, owner, address, and contacts. Its other tabs connect the payment gateway and third-party Marketplace services.

**Common questions this answers:**

- "Where do I put my school's name and address?"
- "How do I change our license number or owner name?"
- "Where do I connect Stripe?"
- "What does the checkmark on a Marketplace tile mean?"

**Menu path:** Configuration > Company Info

**Page URL:** https://www.tds.ms/CentralizeAdmin/CompanyInfo

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 01-company-info

**Navigation screenshot:** `img/nav/NAV-01-company-info.png`

### Locations

Sets up the school's offices, classrooms, satellite sites, ranges, and virtual classrooms. Staff and vehicles are assigned to these locations, and location settings feed scheduling, pickup and drop-off, Zoom classes, and taxes.

**Common questions this answers:**

- "How do I add my office or a new classroom?"
- "How do I set up an online Zoom classroom?"
- "How do I set the area or zip codes we serve?"
- "Where do students get picked up when they book online?"

**Menu path:** Account Management > Locations

**Page URL:** https://www.tds.ms/CentralizeAdmin/Account/SchoolSetup

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 02-locations

**Navigation screenshot:** `img/nav/NAV-02-locations.png`

### Staff

Creates accounts for instructors, teachers, office staff, admins, and owners. Each record holds the person's role, location, vehicle, qualifications, permits, login, and admin-portal access.

**Common questions this answers:**

- "How do I add a new instructor?"
- "How do I give someone a login to the admin portal?"
- "What staff types are there?"
- "Can I export my staff list?"

**Menu path:** Account Management > Staff

**Page URL:** https://www.tds.ms/CentralizeAdmin/Staff/Staff

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 03-staff

**Navigation screenshot:** `img/nav/NAV-03-staff.png`

### Vehicle List

The fleet register for training vehicles. It holds each car's identity, compliance dates, status, location, GPS tracker, mileage, and assigned staff.

**Common questions this answers:**

- "How do I add a car?"
- "How do I mark a car as in the shop?"
- "How do I link an instructor to a car?"
- "Which GPS trackers work, and why isn't my device listed?"

**Menu path:** Account Management > Vehicles > Vehicle List

**Page URL:** https://www.tds.ms/CentralizeAdmin/Account/SchoolSetup

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 04-vehicle-list

**Navigation screenshot:** `img/nav/NAV-04-vehicle-list.png`

### Services — Components (Products)

Components are the basic sellable items, like a single driving lesson, a classroom course, or an online course. You bundle them into packages.

**Common questions this answers:**

- "What's a component?"
- "How do I add a single driving lesson to sell?"
- "How do I let students buy a lesson online?"
- "Why is the Sub Type list empty?"

**Menu path:** Account Management > Services > Components (Products)

**Page URL:** https://www.tds.ms/CentralizeAdmin/Quiz/GetServiceManagementPage

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 05-components-products

**Navigation screenshot:** `img/nav/NAV-05-components-products.png`

### Services — Fees

Extra charges such as admin, late, or test fees, linked to services or packages. Fees can be marked taxable.

**Common questions this answers:**

- "How do I add a registration or road-test fee?"
- "Can a fee be taxed?"
- "How do I attach a fee to a package?"

**Menu path:** Account Management > Services > Fees

**Page URL:** https://www.tds.ms/CentralizeAdmin/Quiz/GetServiceManagementPage

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 06-fees

**Navigation screenshot:** `img/nav/NAV-06-fees.png`

### Services — Discounts

Promo codes and discount amounts that you can limit to certain services, classes, and locations, with an expiry date.

**Common questions this answers:**

- "How do I create a promo code?"
- "Can I limit a discount to one location or package?"
- "How do I set a discount to expire?"
- "Can I do a percent-off discount?"

**Menu path:** Account Management > Services > Discounts

**Page URL:** https://www.tds.ms/CentralizeAdmin/Quiz/GetServiceManagementPage

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 07-discounts

**Navigation screenshot:** `img/nav/NAV-07-discounts.png`

### Services — Miscellaneous

Items you sell that aren't lessons, such as books, apparel, CDs, DVDs, and other goods.

**Common questions this answers:**

- "Where do I add a handbook or workbook we sell?"
- "Can I sell T-shirts or other apparel?"
- "What item types are there?"

**Menu path:** Account Management > Services > Miscellaneous

**Page URL:** https://www.tds.ms/CentralizeAdmin/Quiz/GetServiceManagementPage

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 08-miscellaneous

**Navigation screenshot:** `img/nav/NAV-08-miscellaneous.png`

### Services — Services (Packages)

Packages are what students actually enroll in and buy. Each one bundles components with a price, age rules, locations, add-ons, eligible discounts, and the enrollment email and contract.

**Common questions this answers:**

- "How do I create a package?"
- "Where do I set age limits for a package?"
- "How do I sell a package online?"
- "How do I make a package available at only some locations?"

**Menu path:** Account Management > Services > Services (Packages)

**Page URL:** https://www.tds.ms/CentralizeAdmin/Quiz/GetServiceManagementPage

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 09-services-packages

**Navigation screenshot:** `img/nav/NAV-09-services-packages.png`

## 2. Students

### Student Leads

A lead pipeline where inquiries move through stages on a board. Online-enrollment leads show on their own OE Leads tab.

**Common questions this answers:**

- "How do I add a new lead or inquiry?"
- "Where do online inquiries show up?"
- "Can I have more than one pipeline?"
- "How do I move a lead to the next stage?"

**Menu path:** Student Leads

**Page URL:** https://www.tds.ms/CentralizeAdmin/StudentLead/StudentLead

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 13-student-leads

**Navigation screenshot:** `img/nav/NAV-13-student-leads.png`

### New Student Enrollment

Staff use this page to enroll a new student into a package or class and, if they want, take payment right away.

**Common questions this answers:**

- "How do I enroll a walk-in student?"
- "Why can't I find a package when enrolling?"
- "Can I take a cash payment at enrollment?"
- "How do I enroll a teen versus an adult?"

**Menu path:** New Student Enrollment

**Page URL:** https://www.tds.ms/CentralizeAdmin/Enrollment/newstudentEnrollment

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 14-new-student-enrollment

**Navigation screenshot:** `img/nav/NAV-14-new-student-enrollment.png`

### Advanced Search

The way to find students, and the way into a Student Account: run Filter, then click the edit icon on the student.

**Common questions this answers:**

- "How do I find a student?"
- "How do I open a student's account?"
- "Can I list all the students who signed up online?"

**Menu path:** Advanced Search

**Page URL:** https://www.tds.ms/CentralizeAdmin/StudentSearch/StudentSearch

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 15-advanced-search

**Navigation screenshot:** `img/nav/NAV-15-advanced-search.png`

### Student Account — Profile

The full student record: identity, contacts, parents, permits, certificates, state-report fields, and preferences.

**Common questions this answers:**

- "How do I resend a student's login?"
- "Where do I see a student's permit dates?"
- "How do I stop a student from booking their own lessons?"
- "How do I update a student's phone or address?"

**Menu path:** Student Account > Profile

**Page URL:** https://www.tds.ms/CentralizeAdmin/StudentAccount/StudentAccount

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 16-student-account-profile

**Navigation screenshot:** `img/nav/NAV-16-student-account-profile.png`

### Student Account — Enrollment/Billing

Manages what a student has bought (enrollments) and what they've paid (billing), with totals in the headers.

**Common questions this answers:**

- "How do I add a package to an existing student?"
- "How do I record a cash or check payment?"
- "Can I send a student a payment link?"
- "How do I issue a refund?"

**Menu path:** Student Account > Enrollment/Billing

**Page URL:** https://www.tds.ms/CentralizeAdmin/StudentAccount/StudentAccount

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 17-student-account-enrollment-billing

**Navigation screenshot:** `img/nav/NAV-17-student-account-enrollment-billing.png`

### Student Account — Appointments, Files, Messages

Three student-account tabs: Appointments shows classroom sessions, attendance, and in-car lessons; Files holds uploaded documents; Messages holds emails and texts to the student and parents.

**Common questions this answers:**

- "How do I upload a student's permit?"
- "Can I email a student's parents?"
- "Where's a student's attendance?"
- "Where can I see a student's upcoming lessons?"

**Menu path:** Student Account > Appointments / Files / Messages

**Page URL:** Appointments; Files; Messages

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 18-student-account-appointments-files-messages

**Navigation screenshot:** `img/nav/NAV-18-student-account-appointments.png`, `img/nav/NAV-18-student-account-files.png`, `img/nav/NAV-18-student-account-messages.png`

### Student Account — TPR, Quiz/Tests, Activity Log

Three student-account tabs: TPR holds CDL Training Provider Registry data, Quiz/Tests shows online quiz progress, and the Activity Log is an audit trail of changes.

**Common questions this answers:**

- "Who changed this student's package?"
- "Where is a student's CDL registry data?"
- "Where are a student's quiz scores?"

**Menu path:** Student Account > TPR / Quiz/Tests / Activity

**Page URL:** TPR; Quiz; Activity

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 19-student-account-tpr-quiz-activity

**Navigation screenshot:** `img/nav/NAV-19-student-account-tpr.png`, `img/nav/NAV-19-student-account-quiz-tests.png`, `img/nav/NAV-19-student-account-activity.png`

## 3. Scheduling

### Scheduling — Schedulers

The main booking tools: a calendar for one instructor or several, booking on a student's behalf the way they would in the portal, and a list-style (non-graphical) scheduler.

**Common questions this answers:**

- "How do I book a driving lesson?"
- "How do I block an instructor's vacation?"
- "How do I see all instructors at once?"
- "Is there a list view instead of a calendar?"

**Menu path:** Scheduling > Schedule as Student / Single Instructor / Multi Instructor / Non Graphical

**Page URL:** https://www.tds.ms/CentralizeAdmin/GraphicalScheduler/SingleInstructorScheduler

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 20-scheduling-schedulers

**Navigation screenshot:** `img/nav/NAV-20-scheduling-schedulers.png`

### Manage Time Slots

Creates open time slots in batches that students can book online, bulk-edits or moves appointments, shows logs, and bulk-processes appointments.

**Common questions this answers:**

- "How do I let students book lessons online?"
- "How do I create a lot of time slots at once?"
- "How do I move a batch of lessons by an hour?"

**Menu path:** Scheduling > Manage Time Slots > Bulk Appointment / Open Time Slots / Bulk Process

**Page URL:** https://www.tds.ms/CentralizeAdmin/Enrollment/ManageBulkAppointment

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 21-manage-time-slots

**Navigation screenshot:** `img/nav/NAV-21-manage-time-slots.png`

### Classroom — Class List and New Class

Creates and manages classroom classes, single or multi-session, and their attendance. Students enroll in these classes.

**Common questions this answers:**

- "How do I set up a 10-session class?"
- "What's the difference between Open and Pending classes?"
- "Where do I take attendance for a session?"
- "Why is there a teacher warning on my class?"

**Menu path:** Classroom > Class List / New Class

**Page URL:** https://www.tds.ms/CentralizeAdmin/Classroom/Classroom

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 22-classroom

**Navigation screenshot:** `img/nav/NAV-22-classroom.png`

### Scheduling — Single Location

A calendar of every appointment at one location.

**Common questions this answers:**

- "Can I see everything happening at one location?"
- "How busy is our north office this week?"

**Menu path:** Scheduling > Single Location

**Page URL:** https://www.tds.ms/CentralizeAdmin/GraphicalScheduler/SingleLocationScheduler

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 72-single-location-scheduler

**Navigation screenshot:** `img/nav/NAV-72-single-location-scheduler.png`

### Scheduling — Multi Vehicle

A day calendar with one column per vehicle, to see which cars are free.

**Common questions this answers:**

- "Which cars are free tomorrow?"
- "How do I see bookings for each vehicle?"

**Menu path:** Scheduling > Multi Vehicle

**Page URL:** https://www.tds.ms/CentralizeAdmin/GraphicalScheduler/MultiVehicleScheduler

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 73-multi-vehicle-scheduler

**Navigation screenshot:** `img/nav/NAV-73-multi-vehicle-scheduler.png`

### Scheduling — Corporate Time Off

Blocks school-wide holidays and closures for all or selected teaching staff.

**Common questions this answers:**

- "How do I block Thanksgiving for everyone?"
- "How do I close the school for a day?"
- "Can I block a closure for just some instructors?"

**Menu path:** Scheduling > Corporate Time Off

**Page URL:** https://www.tds.ms/CentralizeAdmin/CorporateTimeOff/CorporateTimeOff

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 74-corporate-time-off

**Navigation screenshot:** `img/nav/NAV-74-corporate-time-off.png`

### Scheduling — Staff Appointment List

A filterable list of each staff member's appointments over a date range.

**Common questions this answers:**

- "What's an instructor's schedule for today?"
- "Can I print a list of appointments for a staff member?"
- "How do I see all appointments this week by instructor?"

**Menu path:** Scheduling > Staff Appointment List

**Page URL:** https://www.tds.ms/CentralizeAdmin/DailyStaffSchedule/DailyScheduleList

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 75-staff-appointment-list

**Navigation screenshot:** `img/nav/NAV-75-staff-appointment-list.png`

## 4. Communication

### Communication Center

Posts announcements on the Student Portal and the staff portal, with visibility dates, expiry, and audience filters.

**Common questions this answers:**

- "How do I post a notice on the student portal?"
- "Can I show a message only to teen students?"
- "Can I post a message for staff only?"
- "Can I attach a file to an announcement?"

**Menu path:** Communication > Communication Center

**Page URL:** https://www.tds.ms/CentralizeAdmin/CommunicationCenter/CommunicationCenter

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 23-communication-center

**Navigation screenshot:** `img/nav/NAV-23-communication-center.png`

### Email Templates

Controls every automatic email the system sends: the text, subject, on/off switch, recipients, and, for reminders, the timing.

**Common questions this answers:**

- "How do I turn off a reminder email?"
- "How do I change the wording of the confirmation email?"
- "Can I copy the office on emails?"
- "When do reminder emails go out?"

**Menu path:** Communication > Email Templates

**Page URL:** https://www.tds.ms/CentralizeAdmin/Settings/EmailTemplateSettings/EmailTemplateSettings

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 24-email-templates

**Navigation screenshot:** `img/nav/NAV-24-email-templates.png`

### Student Resources

A free-form content page for each topic (Class, In-Car, Road Test, Parents) that's shown on the Student Portal.

**Common questions this answers:**

- "Where do I put information for parents?"
- "How do I add road-test tips to the student portal?"
- "Can I edit what students see about in-car lessons?"

**Menu path:** Communication > Student Resources

**Page URL:** https://www.tds.ms/CentralizeAdmin/Resources/Index

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 25-student-resources

**Navigation screenshot:** `img/nav/NAV-25-student-resources.png`

## 5. SMS

### SMS Dashboard

A summary of how many texts were sent in a chosen period.

**Common questions this answers:**

- "How many texts did we send this month?"
- "Where can I see our texting volume?"

**Menu path:** Communication > Texting / SMS > SMS Dashboard (SMS app menu)

**Page URL:** [https://www.tds.ms/SMS/StudentComm/Dashboard](https://www.tds.ms/SMS/StudentComm/Dashboard)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 26-sms-dashboard

**Navigation screenshot:** `img/nav/NAV-26-sms-dashboard.png`

### SMS Chat

A future two-way text chat page. For now it only shows "Coming Soon".

**Common questions this answers:**

- "Can I chat with students by text?"
- "Is two-way texting available?"

**Menu path:** Communication > Texting / SMS > SMS Chat (SMS app menu)

**Page URL:** [https://www.tds.ms/SMS/StudentComm/SMSChat](https://www.tds.ms/SMS/StudentComm/SMSChat)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 27-sms-chat

**Navigation screenshot:** `img/nav/NAV-27-sms-chat.png`

### Bulk SMS

Finds a group of students with filters and texts them all at once. Paging works one page at a time: select and send on the first page, then move to the next.

**Common questions this answers:**

- "Can I text everyone with a road test this week?"
- "How do I send one text to a whole class?"
- "Why is a student missing from the Bulk SMS list?"

**Menu path:** Communication > Texting / SMS > Bulk SMS (SMS app menu)

**Page URL:** [https://www.tds.ms/SMS/BulkSMS/Index](https://www.tds.ms/SMS/BulkSMS/Index)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 28-sms-bulk-sms

**Navigation screenshot:** `img/nav/NAV-28-sms-bulk-sms.png`

### SMS Invite

Finds students and sends them an invitation to opt in to texts.

**Common questions this answers:**

- "How do students sign up for texts?"
- "How do I invite students to receive text messages?"

**Menu path:** Communication > Texting / SMS > SMS Invite (SMS app menu)

**Page URL:** [https://www.tds.ms/SMS/StudentInvitation/InvitationIndex](https://www.tds.ms/SMS/StudentInvitation/InvitationIndex)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 29-sms-invite

**Navigation screenshot:** `img/nav/NAV-29-sms-invite.png`

### SMS Settings — General

The school-wide texting settings, including the school's SMS number and PrivacyShield, which masks student and staff contact details.

**Common questions this answers:**

- "What number do our texts come from?"
- "What is PrivacyShield?"
- "Where are the general texting settings?"

**Menu path:** Communication > Texting / SMS > Settings > General (SMS app menu)

**Page URL:** [https://www.tds.ms/SMS/Templates/General](https://www.tds.ms/SMS/Templates/General)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 30-sms-settings-general

**Navigation screenshot:** `img/nav/NAV-30-sms-settings-general.png`

### SMS Settings — Templates

Turns each automatic text on or off and sets when it's sent, for example a number of days or hours before a lesson.

**Common questions this answers:**

- "Can it text students the day before a lesson?"
- "How do I turn off an automatic text?"
- "How do I change when reminder texts go out?"

**Menu path:** Communication > Texting / SMS > Settings > Templates (SMS app menu)

**Page URL:** [https://www.tds.ms/SMS/Templates/Index](https://www.tds.ms/SMS/Templates/Index)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 31-sms-settings-templates

**Navigation screenshot:** `img/nav/NAV-31-sms-settings-templates.png`

### SMS Settings — User Rights

Controls which staff groups can use each page of the SMS app.

**Common questions this answers:**

- "Can I stop instructors from sending bulk texts?"
- "Who can see SMS History?"
- "Where do I set texting permissions?"

**Menu path:** Communication > Texting / SMS > Settings > User Rights (SMS app menu)

**Page URL:** [https://www.tds.ms/SMS/UserRights/Index](https://www.tds.ms/SMS/UserRights/Index)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 32-sms-settings-user-rights

**Navigation screenshot:** `img/nav/NAV-32-sms-settings-user-rights.png`

### SMS History

A log of the texts that were sent and their delivery status.

**Common questions this answers:**

- "Did my text go through?"
- "How do I see texts sent to one phone number?"
- "Why did a text fail?"

**Menu path:** Communication > Texting / SMS > SMS History (SMS app menu)

**Page URL:** [https://www.tds.ms/SMS/SMSHistory/SMSHistoryIndex](https://www.tds.ms/SMS/SMSHistory/SMSHistoryIndex)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 33-sms-history

**Navigation screenshot:** `img/nav/NAV-33-sms-history.png`

### SMS Conversation History

A log of PrivacyShield conversations between students and staff.

**Common questions this answers:**

- "Where can I read texts between a student and an instructor?"
- "How do I review PrivacyShield conversations?"

**Menu path:** Communication > Texting / SMS > Conversation History (SMS app menu)

**Page URL:** [https://www.tds.ms/SMS/PCHistory/PCHistoryIndex](https://www.tds.ms/SMS/PCHistory/PCHistoryIndex)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 34-sms-conversation-history

**Navigation screenshot:** `img/nav/NAV-34-sms-conversation-history.png`

## 6. Website

### Website Content — Widget

Content blocks and a language-translation widget for the school's own website.

**Common questions this answers:**

- "Can my website show Spanish?"
- "Where do I edit content blocks for our website?"
- "How do I get the translation widget?"

**Menu path:** Communication > Website Content > Widget

**Page URL:** https://www.tds.ms/CentralizeAdmin/WebsiteContent/WebsiteContent

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 35-website-content-widget

**Navigation screenshot:** `img/nav/NAV-35-website-content-widget.png`

### Website FAQ

Builds FAQ blocks for the school's website from templates, with a live preview.

**Common questions this answers:**

- "How do I add an FAQ section to our website?"
- "Can I preview the FAQ before publishing?"
- "Where do I edit our website FAQs?"

**Menu path:** Communication > Website FAQ

**Page URL:** https://www.tds.ms/CentralizeAdmin/WebsiteFAQ/WebsiteFAQ

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 36-website-faq

**Navigation screenshot:** `img/nav/NAV-36-website-faq.png`

## 7. Quizzes/Files

### Online Quiz / Tests (Quiz Exams list)

Lists the online quizzes and exams that students take. It's one of the Service Management tabs, next to Components, Fees, and Packages.

**Common questions this answers:**

- "Where are my online quizzes?"
- "How do I copy an existing quiz?"
- "Where do I see quiz results for students?"

**Menu path:** Account Management > Services > Online Quiz / Tests

**Page URL:** https://www.tds.ms/CentralizeAdmin/Quiz/GetServiceManagementPage

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 37-online-quiz-tests

**Navigation screenshot:** `img/nav/NAV-37-online-quiz-tests.png`

### Add Quiz

Creates a quiz, with its settings on one side and its question bank on the other.

**Common questions this answers:**

- "How do I create a new quiz?"
- "Can a quiz require class attendance first?"
- "How do I add questions to a quiz?"

**Menu path:** Account Management > Services > Online Quiz / Tests > + ADD NEW

**Page URL:** https://www.tds.ms/CentralizeAdmin/Quiz/AddQuiz

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above. **URL unconfirmed:** Add Quiz is reached via the + ADD NEW button on Online Quiz / Tests; this URL has not been confirmed.*

**Details:** doc 38-add-quiz

**Navigation screenshot:** `img/nav/NAV-38-add-quiz.png`

### File Management (home)

A separate File Management app for uploading files to students, classes, or sessions. It also manages file categories, including required paperwork, and shows storage use.

**Common questions this answers:**

- "How do I make students upload their permit?"
- "How do I share a file with a whole class?"
- "How much storage are we using?"

**Menu path:** Account Management > File Management

**Page URL:** [https://www.tds.ms/FileUpload/](https://www.tds.ms/FileUpload/)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 39-file-management

**Navigation screenshot:** `img/nav/NAV-39-file-management.png`

### File Upload — Student(s)

Uploads files to one or more students at once, inside the File Management app.

**Common questions this answers:**

- "How do I upload a document to several students?"
- "How do I send a file to one student?"

**Menu path:** Account Management > File Management > STUDENT(S) FILE UPLOAD

**Page URL:** [https://www.tds.ms/FileUpload/Upload/UploadIndex](https://www.tds.ms/FileUpload/Upload/UploadIndex?tab=StudentTab)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 40-file-upload-students

**Navigation screenshot:** `img/nav/NAV-40-file-upload-students.png`

## 8. Payroll/Admin

### Payroll Management

Instructor and employee pay: payroll cycles, timesheets, pay rates and rate types, fuel subsidies, and hours review.

**Common questions this answers:**

- "How do I run payroll for instructors?"
- "Where do I set an instructor's pay rate?"
- "Can I reopen a closed payroll?"
- "Where do I review hours worked?"

**Menu path:** Account Management > Payroll Management

**Page URL:** https://www.tds.ms/CentralizeAdmin/PayrollManagement

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 41-payroll-management

**Navigation screenshot:** `img/nav/NAV-41-payroll-management.png`

### High Schools

The list of high schools that students attend. It's used on the teen enrollment form and in SMS filters.

**Common questions this answers:**

- "Where do I add high schools?"
- "Why isn't a school in the enrollment dropdown?"
- "Can I text all students from one high school?"

**Menu path:** Account Management > High Schools

**Page URL:** https://www.tds.ms/CentralizeAdmin/Account/SchoolSetup

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 42-high-schools

**Navigation screenshot:** `img/nav/NAV-42-high-schools.png`

### How Did You Hear

The referral sources ("How did you hear about us?") shown on the student profile and, if you choose, during online enrollment.

**Common questions this answers:**

- "How do I add a new referral source?"
- "Can students pick how they heard about us when they sign up online?"
- "Where do I edit the How did you hear list?"

**Menu path:** Account Management > How did you hear

**Page URL:** https://www.tds.ms/CentralizeAdmin/Account/SchoolSetup

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 43-how-did-you-hear

**Navigation screenshot:** `img/nav/NAV-43-how-did-you-hear.png`

## 9. Vehicle Maintenance

### Vehicle Maintenance — Dashboard

Lists the open maintenance tasks for each vehicle, and lets you add a new service task.

**Common questions this answers:**

- "How do I log an oil change?"
- "Which cars have maintenance due?"
- "How do I add a service task for a car?"

**Menu path:** Account Management > Vehicles > Maintenance > Dashboard (Vehicle Management app menu)

**Page URL:** [https://www.myeform4.net/VehicleManagement/Dashboard](https://www.myeform4.net/VehicleManagement/Dashboard)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 44-vehicle-maint-dashboard

**Navigation screenshot:** `img/nav/NAV-44-vehicle-maint-dashboard.png`

### Vehicle Maintenance — Manage Tasks

A detailed list of maintenance tasks with due dates and distances.

**Common questions this answers:**

- "Where can I see all maintenance tasks?"
- "Which tasks are overdue?"
- "How far away is the next service for a car?"

**Menu path:** Account Management > Vehicles > Maintenance > Vehicle Tasks > Manage Tasks (Vehicle Management app menu)

**Page URL:** [https://www.myeform4.net/VehicleManagement/VehicleTasks/VehicleTaskList](https://www.myeform4.net/VehicleManagement/VehicleTasks/VehicleTaskList)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 45-vehicle-maint-manage-tasks

**Navigation screenshot:** `img/nav/NAV-45-vehicle-maint-manage-tasks.png`

### Vehicle Maintenance — Recurring Task Setup

Sets up repeating maintenance by distance or time, such as an oil change every few thousand miles.

**Common questions this answers:**

- "How do I schedule an oil change every few thousand miles?"
- "Can maintenance repeat every few months?"

**Menu path:** Account Management > Vehicles > Maintenance > Vehicle Tasks > Recurring Task Setup (Vehicle Management app menu)

**Page URL:** [https://www.myeform4.net/VehicleManagement/VehicleTasks/RecurringTaskSetup](https://www.myeform4.net/VehicleManagement/VehicleTasks/RecurringTaskSetup)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 46-vehicle-maint-recurring-tasks

**Navigation screenshot:** `img/nav/NAV-46-vehicle-maint-recurring-tasks.png`

### Vehicle Maintenance — Device Management

Lists the GPS tracking devices and which vehicle each one is assigned to.

**Common questions this answers:**

- "Which GPS device is in which car?"
- "Where do I see our tracking devices?"

**Menu path:** Account Management > Vehicles > Maintenance > Settings > Device Management (Vehicle Management app menu)

**Page URL:** [https://www.myeform4.net/VehicleManagement/DeviceManagement](https://www.myeform4.net/VehicleManagement/DeviceManagement)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 47-vehicle-maint-device-mgmt

**Navigation screenshot:** `img/nav/NAV-47-vehicle-maint-device-mgmt.png`

### Vehicle Maintenance — Rights Management

Sets the permissions each staff group has on the maintenance pages.

**Common questions this answers:**

- "Can I stop instructors editing maintenance tasks?"
- "Who can see vehicle maintenance?"

**Menu path:** Account Management > Vehicles > Maintenance > Settings > Rights Management (Vehicle Management app menu)

**Page URL:** [https://www.myeform4.net/VehicleManagement/RightsManagement/Rights](https://www.myeform4.net/VehicleManagement/RightsManagement/Rights)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 48-vehicle-maint-rights

**Navigation screenshot:** `img/nav/NAV-48-vehicle-maint-rights.png`

### Vehicle Maintenance — Service Provider

The garages, fuel stations, and DMV offices used for maintenance tasks.

**Common questions this answers:**

- "How do I add our garage or mechanic?"
- "Where do I list fuel stations or DMV offices?"

**Menu path:** Account Management > Vehicles > Maintenance > Settings > Service Provider (Vehicle Management app menu)

**Page URL:** [https://www.myeform4.net/VehicleManagement/ServiceStation](https://www.myeform4.net/VehicleManagement/ServiceStation)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 49-vehicle-maint-service-provider

**Navigation screenshot:** `img/nav/NAV-49-vehicle-maint-service-provider.png`

### Vehicle Maintenance — Task Category

Groups maintenance task types into categories such as Cleaning, Inspection, Maintenance, and Renewal.

**Common questions this answers:**

- "How do I add a new maintenance category?"
- "Can I load the default categories?"

**Menu path:** Account Management > Vehicles > Maintenance > Settings > Task Category (Vehicle Management app menu)

**Page URL:** [https://www.myeform4.net/VehicleManagement/Settings/TaskCategoryManagement](https://www.myeform4.net/VehicleManagement/Settings/TaskCategoryManagement)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 50-vehicle-maint-task-category

**Navigation screenshot:** `img/nav/NAV-50-vehicle-maint-task-category.png`

### Vehicle Maintenance — Task Type

The specific maintenance task types, each in a category.

**Common questions this answers:**

- "How do I add a task type like tire rotation?"
- "Where do I edit maintenance task types?"

**Menu path:** Account Management > Vehicles > Maintenance > Settings > Task Type (Vehicle Management app menu)

**Page URL:** [https://www.myeform4.net/VehicleManagement/TaskType](https://www.myeform4.net/VehicleManagement/TaskType)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 51-vehicle-maint-task-type

**Navigation screenshot:** `img/nav/NAV-51-vehicle-maint-task-type.png`

### Vehicle Maintenance — Vehicle Settings

The units and country used by the maintenance app.

**Common questions this answers:**

- "Can I switch between miles and kilometers?"
- "Where do I set the country for vehicle maintenance?"

**Menu path:** Account Management > Vehicles > Maintenance > Settings > Vehicle Settings (Vehicle Management app menu)

**Page URL:** [https://www.myeform4.net/VehicleManagement/Settings/VehicalSettings](https://www.myeform4.net/VehicleManagement/Settings/VehicalSettings)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 52-vehicle-maint-settings

**Navigation screenshot:** `img/nav/NAV-52-vehicle-maint-settings.png`

### Vehicle Maintenance — Vehicle Tracking

Shows vehicles on a Google map using their GPS trackers.

**Common questions this answers:**

- "Where are our cars right now?"
- "How do I see vehicles on a map?"

**Menu path:** Account Management > Vehicles > Maintenance > Vehicle Tracking (Vehicle Management app menu)

**Page URL:** [https://www.myeform4.net/VehicleManagement/VehicleTracking](https://www.myeform4.net/VehicleManagement/VehicleTracking)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 53-vehicle-maint-tracking

**Navigation screenshot:** `img/nav/NAV-53-vehicle-maint-tracking.png`

### Vehicle Maintenance — New Report

Requests a vehicle report for a date range.

**Common questions this answers:**

- "How do I get a report on a car's trips?"
- "Can I run a vehicle report for last month?"

**Menu path:** Account Management > Vehicles > Maintenance > Reports > New Report (Vehicle Management app menu)

**Page URL:** [https://www.myeform4.net/VehicleManagement/VehicleTracking/GenerateReportdata](https://www.myeform4.net/VehicleManagement/VehicleTracking/GenerateReportdata)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 54-vehicle-maint-new-report

**Navigation screenshot:** `img/nav/NAV-54-vehicle-maint-new-report.png`

### Vehicle Maintenance — My Reports

Lists the vehicle reports you've requested so you can download them.

**Common questions this answers:**

- "Where do I download my vehicle report?"
- "Is my report ready?"

**Menu path:** Account Management > Vehicles > Maintenance > Reports > My Reports (Vehicle Management app menu)

**Page URL:** [https://www.myeform4.net/VehicleManagement/VehicleTracking/ReportList](https://www.myeform4.net/VehicleManagement/VehicleTracking/ReportList)

> *Note: This page is in a separate app: open it from the TDS sidebar first (menu path above), because the direct link fails without a session.*

**Details:** doc 55-vehicle-maint-my-reports

**Navigation screenshot:** `img/nav/NAV-55-vehicle-maint-my-reports.png`

## 10. Configuration

### Account Settings

School-wide settings: time zone, business hours, time increments, accepted cards, languages, state coverage, taxes, refunds, and email. It's best set early, because so much else depends on it.

**Common questions this answers:**

- "Where do I set my time zone or business hours?"
- "Which cards do we accept, and where do I change that?"
- "Can I offer the system in Spanish?"
- "Where do I see our tax settings?"

**Menu path:** Configuration > Account Settings

**Page URL:** https://www.tds.ms/CentralizeAdmin/GraphicalSchedulerSettings/LoadDefaultSettingsView

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 10-account-settings

**Navigation screenshot:** `img/nav/NAV-10-account-settings.png`

### Scheduler Settings

Controls how scheduling works: cancellation and no-show charges, appointment types and durations, booking rules, student self-scheduling limits, and calendar colors and views.

**Common questions this answers:**

- "How do I charge for late cancellations or no-shows?"
- "How do I stop students booking too many lessons?"
- "Can calendar colors follow the instructor?"
- "How do I warn about double-booking a student?"

**Menu path:** Configuration > Scheduler Settings

**Page URL:** https://www.tds.ms/CentralizeAdmin/GraphicalSchedulerSettings/LoadDefaultSettingsView

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 11-scheduler-settings

**Navigation screenshot:** `img/nav/NAV-11-scheduler-settings.png`

### Integrate Payment

Connects the school's payment gateway so it can take card payments for enrollment, the portal, and invoices. It's the same screen as the Integrate Payment tab in Company Info.

**Common questions this answers:**

- "How do I connect online payments?"
- "Which payment processors are supported?"
- "How do I change the authorized phone on the payment account?"

**Menu path:** Configuration > Integrate Payment

**Page URL:** https://www.tds.ms/CentralizeAdmin/CompanyInfo

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 12-integrate-payment

**Navigation screenshot:** `img/nav/NAV-12-integrate-payment.png`

### Marketplace

Connects TDS to third-party services such as Zoom and GPS trackers. A green check on a tile means that service is connected.

**Common questions this answers:**

- "How do I connect Zoom?"
- "Which GPS trackers can I connect?"
- "What other services can we integrate with?"

**Menu path:** Configuration > Marketplace

**Page URL:** https://www.tds.ms/CentralizeAdmin/CompanyInfo

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 56-marketplace

**Navigation screenshot:** `img/nav/NAV-56-marketplace.png`

### Security Policies

Password rules and two-factor login for staff, admins, and students.

**Common questions this answers:**

- "How do I turn on two-factor login for staff?"
- "How do I set password rules?"
- "Can students use two-factor login?"

**Menu path:** Configuration > Security Policies

**Page URL:** https://www.tds.ms/CentralizeAdmin/Enrollment/ManagePasswordPolicies

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 57-security-policies

**Navigation screenshot:** `img/nav/NAV-57-security-policies.png`

### Zip Code Coverage

Sets the zip codes the school covers.

**Common questions this answers:**

- "How do I set the zip codes we serve?"
- "Where do I add a new service area?"

**Menu path:** Configuration > Settings > Zip Codes

**Page URL:** https://www.tds.ms/CentralizeAdmin/GraphicalSchedulerSettings/LoadDefaultSettingsView

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 58-zip-code

**Navigation screenshot:** `img/nav/NAV-58-zip-code.png`

### User Rights

Sets which pages and actions each staff role can use in the admin portal.

**Common questions this answers:**

- "Can I stop instructors from deleting appointments?"
- "What can an office manager see?"
- "How do I change a staff role's permissions?"

**Menu path:** Configuration > Settings > User Rights

**Page URL:** https://www.tds.ms/CentralizeAdmin/GraphicalSchedulerSettings/LoadDefaultSettingsView

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 59-user-rights

**Navigation screenshot:** `img/nav/NAV-59-user-rights.png`

### Portal Settings — Admin Settings (Home page)

Customizes the admin Home page and sidebar: which menu items show, which widgets appear, and quick links.

**Common questions this answers:**

- "How do I hide menu items I don't use?"
- "How do I add a quick link to the home page?"
- "Can I change the widgets on the admin home page?"

**Menu path:** Configuration > Portal Settings > Admin Settings

**Page URL:** https://www.tds.ms/CentralizeAdmin/NewHomePageSettings/NewHomePageSettings

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 60-admin-settings

**Navigation screenshot:** `img/nav/NAV-60-admin-settings.png`

### Staff Mobile Settings — Home

Chooses the widgets instructors see on the home screen of the instructor mobile portal.

**Common questions this answers:**

- "What do instructors see when they open the app?"
- "How do I add quick links for instructors?"

**Menu path:** Configuration > Portal Settings > Staff Mobile Settings > Home

**Page URL:** https://www.tds.ms/CentralizeAdmin/StaffPortalSetting/HomeSetting

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 61-staff-mobile-home

**Navigation screenshot:** `img/nav/NAV-61-staff-mobile-home.png`

### Staff Mobile Settings — Global Settings

Controls what instructors can see and do on the mobile portal: notes, charges, signatures, evaluations, odometer, and contact details.

**Common questions this answers:**

- "Can instructors collect signatures in the app?"
- "Can instructors see student charges?"
- "How do I require odometer readings?"

**Menu path:** Configuration > Portal Settings > Staff Mobile Settings > Global Settings

**Page URL:** https://www.tds.ms/CentralizeAdmin/StaffPortalSetting/GlobalSettings

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 62-staff-mobile-global-settings

**Navigation screenshot:** `img/nav/NAV-62-staff-mobile-global-settings.png`

### Staff Mobile Settings — Scheduler Settings

The calendar settings for the instructor mobile portal.

**Common questions this answers:**

- "How do I change the instructor app calendar view?"
- "Where are the calendar settings for the instructor app?"

**Menu path:** Configuration > Portal Settings > Staff Mobile Settings > Scheduler Settings

**Page URL:** https://www.tds.ms/CentralizeAdmin/StaffPortalSetting/SchedulerSettings

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 63-staff-mobile-scheduler-settings

**Navigation screenshot:** `img/nav/NAV-63-staff-mobile-scheduler-settings.png`

### Staff Mobile Settings — Student Profile

Chooses which student fields instructors can see or edit on the mobile portal.

**Common questions this answers:**

- "Can instructors see a student's phone number?"
- "Which student details can instructors edit?"

**Menu path:** Configuration > Portal Settings > Staff Mobile Settings > Student Profile

**Page URL:** https://www.tds.ms/CentralizeAdmin/StaffPortalSetting/FetchStudentProfile

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 64-staff-mobile-student-profile

**Navigation screenshot:** `img/nav/NAV-64-staff-mobile-student-profile.png`

### Staff Mobile Settings — Staff Appointment List Settings

Chooses the columns on the instructor's appointment lists in the mobile portal. It's different from the admin Staff Appointment List.

**Common questions this answers:**

- "How do I change what's shown on instructors' appointment lists?"
- "Can instructors see pickup locations in their list?"

**Menu path:** Configuration > Portal Settings > Staff Mobile Settings > Staff Appointment List

**Page URL:** https://www.tds.ms/CentralizeAdmin/StaffPortalSetting/DailyStaffScheduleSetting

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 65-staff-mobile-staff-appt-list-settings

**Navigation screenshot:** `img/nav/NAV-65-staff-mobile-staff-appt-list-settings.png`

### Staff Mobile Settings — My Profile

Chooses which of their own profile fields instructors can see or edit.

**Common questions this answers:**

- "Can instructors update their own contact info?"
- "Which profile fields can staff edit?"

**Menu path:** Configuration > Portal Settings > Staff Mobile Settings > My Profile

**Page URL:** https://www.tds.ms/CentralizeAdmin/StaffPortalSetting/FetchStaffProfile

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 66-staff-mobile-my-profile

**Navigation screenshot:** `img/nav/NAV-66-staff-mobile-my-profile.png`

### Portal Settings — OE Settings (Online Enrollment)

Configures the public online-enrollment pages for each student type: duplicate checks, theme, packages shown, form fields, messages, receipt, and location search.

**Common questions this answers:**

- "How do I change which packages show online?"
- "How do I set up online enrollment for adults?"
- "Can I change the online enrollment form fields?"
- "Can I add my logo to online enrollment?"

**Menu path:** Configuration > Portal Settings > OE Settings

**Page URL:** https://www.tds.ms/CentralizeAdmin/OESettings/OEPages

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 67-oe-settings

**Navigation screenshot:** `img/nav/NAV-67-oe-settings.png`

## 11. AI

### AI — AI Features (Campaigns, AI4 - IRefer)

Automated follow-up campaigns by email and text, and IRefer, a student referral program with rewards.

**Common questions this answers:**

- "Can students earn a reward for referring friends?"
- "How do I set up automatic follow-up campaigns?"
- "What AI features are available?"

**Menu path:** AI > AI Features

**Page URL:** https://www.tds.ms/CentralizeAdmin/AI/Features

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 68-ai-features

**Navigation screenshot:** `img/nav/NAV-68-ai-features.png`

### AI — AI Calling

Configures the school's AI voice assistants, including voice, pacing, interruptions, and silence handling, and what student data they can use on calls.

**Common questions this answers:**

- "Can the AI tell callers their balance?"
- "Can I get call transcripts?"
- "How do I change the AI assistant's voice?"

**Menu path:** AI > AI Calling

**Page URL:** https://www.tds.ms/CentralizeAdmin/AICalling

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 69-ai-calling

**Navigation screenshot:** `img/nav/NAV-69-ai-calling.png`

## 12. Invoicing

### Invoice — Invoicing

Shows invoices and balances, and saves the payment methods used to pay them.

**Common questions this answers:**

- "Where do I see our invoices?"
- "What's our current balance?"
- "How do I save a payment method for invoices?"

**Menu path:** Invoice > Invoicing

**Page URL:** https://www.tds.ms/CentralizeAdmin/Invoice

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 70-invoicing

**Navigation screenshot:** `img/nav/NAV-70-invoicing.png`

### Invoice — DSS Invoicing

Processes invoices for each company, with auto-invoice settings, invoice email templates, and logs.

**Common questions this answers:**

- "How do I set up automatic invoicing?"
- "Where do I edit the invoice email?"
- "Where can I see the invoice log?"

**Menu path:** Invoice > DSS Invoicing

**Page URL:** https://www.tds.ms/CentralizeAdmin/Invoice/SchoolInvoice

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 71-dss-invoicing

**Navigation screenshot:** `img/nav/NAV-71-dss-invoicing.png`

## 13. Help

### Help and Onboarding

Support contacts, support tickets, the mailing list, and help articles.

**Common questions this answers:**

- "How do I reach support?"
- "How do I open a support ticket?"
- "Where are the help articles?"

**Menu path:** Help

**Page URL:** https://www.tds.ms/CentralizeAdmin/Help/Help

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Details:** doc 76-help
