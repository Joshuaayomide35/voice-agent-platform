# TDS Discovery Guide — Questions for a New School

**Purpose:** questions the voice agent asks to understand the school, and what each answer means for setup: which steps or docs apply, which settings to use, and what can be skipped. Use this before, or alongside, **00-onboarding-overview**.

> **Source rule:** The facts come from KB docs 01–22. Anything marked *(general guidance)* is an inference.

## How to use it
Ask one question at a time, in a friendly spoken style. Write the answers down, then tailor the path in 00-onboarding-overview. Everything is set up step by step, so if something doesn't apply, skip the step (or field) and say so out loud.

## Questions

### 1. School size
- **Ask:** "Roughly how many students do you train each month, and how many people work at the school?"
- **If small (one or two people):** you still need Company Info, Locations, and at least one Staff record (03). The Single Instructor scheduler (20) is probably enough *(general guidance)*.
- **If larger:** add staff roles and admin-portal access (03). Use the Multi Instructor scheduler (20), and Manage Time Slots for bulk creation and bulk edits (21). Set up the Student Leads board stages early (13).

### 2. Locations
- **Ask:** "How many places do you work from: offices, classrooms, driving ranges, or satellite sites?"
- **Apply:** add one location for each (02). Staff (the Location field) and Vehicles (At Location) are assigned to them. Packages need **Assign Locations** (09), and Discounts can be limited by location (07).
- **Multiple locations:** each one has its own tax code, travel time, and manager (02). Set the scheduler coverage filters (11).
- **Spoken:** "Let's add each of your sites so we can assign instructors and cars to them."

### 3. Instructors and staff
- **Ask:** "How many instructors and classroom teachers do you have, and does anyone else need to log in, like office staff?"
- **Apply:** a Staff record for each person, with role, location, qualifications, permits, and login (03). Teachers are needed before creating classes (22). Working hours appear in Instructor Detail (20).
- **Spoken:** "Each instructor needs their own login so they show up on the schedule."

### 4. Vehicles
- **Ask:** "How many training vehicles do you have, and do they use GPS trackers?"
- **Apply:** a Vehicle List entry for each, with compliance dates, location, mileage, and assigned staff (04). Vehicle colors and the vehicle-required rule are set in Scheduler Settings (11).
- **No vehicles (classroom only):** skip doc 04, the BTW parts of 11, and the scheduling docs 20–21 *(general guidance)*.

### 5. GPS
- **Ask:** "Do you use CalAmp, Samsara, or Zubie for GPS tracking?"
- **Yes:** connect the provider in Company Info > Marketplace first (01), then pick the GPS Tracker on each vehicle and use SYNC GPS TRACKER IDs (04).
- **No:** skip the GPS fields.
- **Spoken:** "We support CalAmp, Samsara, and Zubie. If you use one, we'll connect it before we add your cars."

### 6. Student types: teen, adult, CDL, tests
- **Ask:** "Who do you train: teens, adults, CDL drivers? And do you do knowledge tests or road tests?"
- **Teen:** the Teen enrollment form has parent fields, permit details, and an eye test (14). Set the Teen self-scheduling limits in Scheduler Settings (11).
- **Adult:** the Adult enrollment form (14).
- **Knowledge Test / Road Test:** their own enrollment types (14). Road Test is a create option on the scheduler and has portal limits (11, 20). Road-test students book through Schedule as Student (20).
- **CDL:** set the CDL fields and TPR on the package (09). The student's TPR tab holds the registry data (19) *(general guidance: FMCSA Training Provider Registry)*.
- **OE 5 / OE 6:** these are extra enrollment types configured for this account (14). Confirm with the school whether they use them *(general guidance)*.

### 7. Classroom vs behind-the-wheel (BTW)
- **Ask:** "Do you teach classroom sessions, in-car lessons, or both?"
- **Classroom:** create CR components and packages (05, 09), classroom-type locations (02), teachers (03), then classes with Set Session Times (22). Use Attendance during daily work (22).
- **BTW:** in-car components (05), vehicles (04), Scheduler Settings (11), open time slots (21), and schedulers (20).
- **Only one of the two:** skip the other's docs.

### 8. Online or Zoom classes
- **Ask:** "Do you hold any classes online over Zoom?"
- **Yes:** connect Zoom in Marketplace (01). Create a location with **Remote Class** ticked and a Zoom Email (02), and fill in the staff Zoom Host URL and PMI (03).
- **No:** skip the Zoom fields.
- **Spoken:** "Let's connect Zoom first. Then we'll make a virtual classroom location."

### 9. State
- **Ask:** "Which state, or states, do you operate in?"
- **Apply:** set state coverage and taxes in Account Settings (10), and the tax code for each location (02). State-specific student fields (e.g. IL, OH, TX, PT-964) appear on the Profile (16). The Receipt # is only needed in certain states, such as NY (17).
- **Note:** where State Tax rates are edited isn't documented (10).

### 10. Payments
- **Ask:** "How do students pay: card, cash, check, ACH, or gift cards? And do you already have a payment gateway?"
- **Card online:** connect the gateway in Integrate Payment with the owner or registered-phone holder present (12, 01). Set the accepted cards in Account Settings (10).
- **Payment forms available** (17): Credit Card, Swiped (record only), Cash, Check, E-Check, Rewards Cash, Gift Card, Debit Card (record only), Adjustment, Send Payment Link, ACH.
- **Only offline payments:** you can delay the gateway step, but don't turn on web or portal purchase until it's done (05, 09) *(general guidance)*.
- **Policies:** cancellation and no-show charges (11), refunds (10), and fees such as handling or processing fees (06).

### 11. Online enrollment and self-scheduling
- **Ask:** "Should students be able to sign up, pay, or book lessons online by themselves?"
- **Yes:** set Allow Web Purchase or Portal Purchase on components and packages (05, 09) after the gateway is connected (12). Online inquiries appear on the OE LEADS tab (13). For self-booking, create open time slots with Show In Student Center = Yes (21), and set the portal limits and pickup/drop-off defaults (11).
- **No:** skip the web-purchase options and portal limits. Staff enroll students through New Student Enrollment (14).

### 12. SMS or text messages
- **Ask:** "Do you want to text students and parents?"
- **Yes:** the Send Texts checkboxes on enrollment forms (14) and SEND TEXT under Student Account > Messages (18) handle this. The SEND TEXT window wasn't captured, so how to set up SMS numbers isn't documented.
- **Spoken:** "You can text students from their account under Messages. I don't have the full texting setup steps yet, so I'll flag that for our support team."

### 13. Discounts, fees, and extras (optional)
- **Ask:** "Do you use promo codes, extra fees like test or late fees, or sell books or apparel?"
- **Apply:** Discounts (07), Fees (06), Miscellaneous (08). Skip any you don't use.

## Summary: what to skip, by answer

| Answer | Skip |
|---|---|
| No vehicles or BTW | 04, the BTW parts of 11, 20, 21 |
| No classroom | 22, classroom locations, the CR components |
| No Zoom | The Zoom Marketplace connection and the Remote Class and Zoom fields |
| No GPS | The GPS tracker fields and sync |
| No online purchase or booking | Web and portal purchase, the portal limits, Show In Student Center slots |
| No CDL | The CDL and TPR fields (09, 19) |
| No promos, fees, or merch | 07, 06, 08 |
