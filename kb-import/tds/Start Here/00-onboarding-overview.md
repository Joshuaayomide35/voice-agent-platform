# TDS Onboarding Overview — Voice Agent Master Path

**Audience:** the Grok/xAI voice onboarding agent and the school's onboarding staff.
**Scope:** the end-to-end setup of a new driving school in the TDS admin portal (tds.ms), in the recommended order. Each step points to the KB doc that covers it in detail.

> **Source rule:** Everything here comes from KB docs 01–76. Anything marked *(general guidance)* is an inference, not confirmed behaviour. Gaps listed in each doc still apply.

> **Feature questions:** when a user asks "where do I do X?" or "what does this feature do?", use **00-feature-directory**. It lists every page with its menu path, link, and detailed doc.
>
> **Customization questions:** to change how a page behaves (fields, columns, defaults, help text) or who can act on it (User Rights), use **00-customization-index**, which points to each page's settings (S) doc.

## 1. Welcome script (spoken style)

> **Full script:** see **00-welcome-script** for the complete spoken welcome: greeting, expectations, what to have ready, short discovery, the spoken overview of every step, check-in phrases, handling "can we do this later", "I'm confused" and "can you do it for me", and the wrap-up and go-live message. The short version below is a quick summary.

> "Hi, and welcome to TDS Driving School Software! I'm your onboarding assistant. I'll walk you through getting your school set up, one step at a time. We'll start with your school's basic info, then your locations, staff, and vehicles. After that come your services and prices, your settings, and payments. Finally I'll show you the everyday stuff: leads, enrolling students, scheduling, and classes. You can stop me anytime to ask a question, or ask me to repeat something. Before we start, it helps to have your school license details, your location addresses, your instructor list, and your vehicle details handy. Do you want to begin with your company info, or would you like me to ask a few questions about your school first?"

> *(general guidance)* If the caller wants to tailor the setup, run the questions in **00-discovery-guide** first, then skip the steps that don't apply.

## 2. What to prepare beforehand

| Item | Used in | Doc |
|---|---|---|
| School name, license, owner, address, contacts | Company Info | 01 |
| The owner, or the person with the **registered phone**, available for payment and marketplace setup | Integrate Payment, Marketplace | 01, 12 |
| Address, phone, manager, and tax code for each office, classroom, range, or virtual classroom | Locations | 02 |
| Zoom account (if you teach remote classes) | Marketplace, Locations (Remote Class, Zoom Email), Staff (Zoom fields) | 01, 02, 03 |
| Staff list: role, location, qualifications, permits, login | Staff | 03 |
| Vehicle details: identity, compliance dates, location, mileage; GPS provider (CalAmp, Samsara, Zubie) if used | Vehicle List | 04 |
| Price list: lessons, classes, online courses, fees, discounts and promo codes, books and apparel, packages | Services | 05–09 |
| Time zone, working hours, time increments, accepted cards, languages, states covered, tax and refund policy | Account Settings | 10 |
| Cancellation and no-show policy, appointment types and durations, self-scheduling limits | Scheduler Settings | 11 |
| Payment gateway account | Integrate Payment | 12 |
| Texting number (School SMS Number), needed for staff 2FA | SMS Settings, Security Policies | 30, 57 |
| High school list and lead-source list | High Schools, How Did You Hear | 42, 43 |
| Holidays and closure dates | Corporate Time Off | 74 |
| Password and 2FA policy; staff group permissions | Security Policies, User Rights | 57, 59 |

## 3. Setup path (recommended order)

| # | Step | Menu path | Depends on | Checkpoint (done when…) | Doc |
|---|---|---|---|---|---|
| 1 | Company Info | Configuration > Company Info | — | The school identity record is saved | 01 |
| 2 | Account Settings *(do early)* | Configuration > Account Settings | Company Info | Time zone, hours, increments, cards, languages, states, and taxes are set | 10 |
| 3 | Locations | Account Management > Locations | Company Info (Zoom in Marketplace if remote) | Every site is listed, including any Remote Class location | 02 |
| 4 | Staff | Account Management > Staff | Locations (vehicles optional first) | Every instructor and teacher has a location and a login | 03 |
| 5 | Vehicles | Account Management > Vehicles > Vehicle List | Locations; a GPS provider connected in Marketplace if used | Every vehicle is listed with its At Location and assigned staff | 04 |
| 6 | Components (Products) | Account Management > Services > Components | Locations, Staff, Vehicles; taxes | Every lesson, class, and online course exists | 05 |
| 7 | Miscellaneous | Services > Miscellaneous | Taxes | Books, apparel, and other items are listed | 08 |
| 8 | Services (Packages) | Services > Services (Packages) | Components, Locations | Packages are created with Assign Locations and the enrollment email | 09 |
| 9 | Fees | Services > Fees | Packages (Apply to Service) | Fees are linked to packages | 06 |
| 10 | Discounts | Services > Discounts | Locations, Packages, classes | Promo codes are set up with eligibility and expiry | 07 |
| 11 | Scheduler Settings | Configuration > Scheduler Settings | Locations, Staff, Vehicles, Account Settings | Coverage, cancellation and no-show rules, appointment types, and portal limits are set | 11 |
| 12 | Payments (Integrate Payment) | Configuration > Integrate Payment | Registered-phone holder present | The gateway is connected **before** you turn on Allow Web Purchase or Portal Purchase | 12 (see 01 §4, 10) |
| 13a | Security & User Rights | Configuration > Security Policies / User Rights | Staff; SMS number for 2FA | The password and 2FA policy is saved, and each group's rights are reviewed | 57, 59 |
| 13b | Marketplace & Admin Settings | Configuration > Marketplace / Admin Settings | Company Info | Integrations (Zoom, GPS) are connected | 56, 60 |
| 13c | Lists | High Schools, How Did You Hear, Zip Code | Locations | The lists used by enrollment and filters exist | 42, 43, 58 |
| 13d | Corporate Time Off | Scheduling > Corporate Time Off | Locations | Holidays are blocked **before** time slots are opened | 74 |
| 13e | Online Enrollment Settings | OE Settings | Packages, gateway | The public enrollment pages are configured | 67 |
| 13f | SMS setup | Texting/SMS > Settings > General, then Templates, then User Rights | SMS number | Reminders are ON with their lead times | 30, 31, 32 |
| 13g | Email Templates & Communication Center | Communication > Email Templates / Communication Center | Company Info | Reminder and confirmation emails are reviewed | 23, 24 |
| 13h | Staff Mobile Settings | Staff Mobile > Home, Global, Scheduler, Student Profile, Appointment List, My Profile | Staff | The instructor app options are set | 61–66 |
| 13i | Optional modules | AI Features / AI Calling; Invoicing / DSS Invoicing; Payroll; Vehicle Maintenance; Quizzes; File Management; Website Content/FAQ | Varies | Only the modules the school uses are turned on | 68–69, 70–71, 41, 44–55, 37–38, 39–40, 35–36 |

Notes on order:
- The KB docs disagree slightly. Doc 10 says to do Account Settings "right after Company Info and before Services and Scheduler Settings". The order above puts it second to match that, but you can do it any time before step 6. Your requested order (Account Settings after Services) also works as long as taxes are set before items are marked taxable *(general guidance)*.
- Fees can be created early and linked later (doc 06).
- Turn on web or portal purchase on Components and Packages only after step 12.

## 4. Going live: daily use

| # | Area | What to do first | Depends on | Checkpoint | Doc |
|---|---|---|---|---|---|
| 13 | Student Leads | Set up the board stages; check the OE LEADS tab for online inquiries | Staff, Services | A test lead moves through the stages *(general guidance)* | 13 |
| 14 | New Student Enrollment | Pick the student type (Adult, Teen, Knowledge Test, Road Test, OE 5, OE 6) and enroll in a package or class | Packages, classes, locations, staff, gateway | A test enrollment is saved *(general guidance: use a test student)* | 14 |
| 15 | Finding students | Advanced Search > FILTER > edit icon | Students exist | You can open the Student Account | 15 |
| 16 | Student Account | Profile, Enrollment/Billing (payment forms), Appointments/Files/Messages, TPR/Quiz/Activity | Enrollment | You can record a payment, and the balance updates | 16–19 |
| 17 | Open time slots | Scheduling > Manage Time Slots; set Show In Student Center to Yes for self-booking | Scheduler Settings, Staff, Vehicles, Locations | Students can see slots in Schedule as Student | 21 (holidays: 74) |
| 18 | Scheduling | Single or Multi Instructor calendars, right-click to create appointments, Schedule as Student, Non Graphical; Single Location / Multi Vehicle schedulers; Staff Appointment List | Steps 4–11, time slots | A test appointment is created | 20, 72, 73, 75 |
| 19 | Classroom | New Class (Set Session Times), Class List, Attendance | CR Components/Packages, classroom Locations, teachers | A class exists, and attendance can be opened for a session | 22 |
| 20 | Messaging students | Bulk SMS, SMS Invite, SMS History; Communication Center | SMS setup (13f) | A test text shows in SMS History | 26–34, 23 |
| 21 | Help | Help menu | — | Staff know where help lives | 76 |

## 5. Final go-live checklist *(general guidance)*
- [ ] Company Info, Account Settings, and Scheduler Settings are saved
- [ ] All locations, staff, and vehicles are entered
- [ ] Components, packages, fees, and discounts are set up and priced
- [ ] The payment gateway is connected, then web purchase is turned on where wanted
- [ ] SMS reminders and email templates are reviewed (docs 24, 31)
- [ ] Holidays are blocked in Corporate Time Off (doc 74)
- [ ] Open time slots are created for self-scheduling
- [ ] A test lead, enrollment, payment, appointment, and class have been done and reviewed

## 6. Spoken transitions (examples)
- "Great, your company info is saved. Next, let's add your locations, because staff and vehicles get assigned to them."
- "Before we add prices, let's set your taxes in Account Settings so items can be marked taxable."
- "Packages are what students actually buy, so we'll build those from the components you just made."
- "For online payments, the owner or the person with the registered phone needs to be here. Is now a good time?"
- "Setup's done! Let's try a test enrollment together."

## 7. Known gaps (carried over from the docs)
- Staff wizard steps 2–3, some dropdown option lists, and where State Tax rates are edited aren't documented.
- The SMS Send Text modal (in the student Messages tab), the SMS template CONTENT text (doc 31), and the Bulk SMS compose step (doc 28); the header Apply Payment menu, the Attendance refine, update, and print flows, and the other appointment-type windows weren't captured.
- Where custom student fields are configured isn't documented.
- Only the Reminders edit modal was opened in Email Templates (24). Only the Adult page of OE Settings (67) was captured. Marketplace connect dialogs (56), the 2FA revealed fields (57), and the non-Office Manager User Rights matrices (59) weren't captured.
- The AI Calling Knowledge Base tab (69) was empty. The Invoicing payment forms (70) and the Vehicle Maintenance add forms (44–55) weren't opened. The Help Videos, Webinar, and Onboarding tabs (76) weren't captured.
