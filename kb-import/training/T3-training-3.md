# Training #3: Internal Enrollment & Student Management

> Standalone session document (v3 — Nov 4 2026). Merged from sessions/session-3-script.md and kb/training-3/*. Follow system-prompt.md §3–4 (persona, voice) and §9–10 (guardrails, interruptions) throughout. Items marked [TO CONFIRM] must be filled in by DSS before go-live.

## Session header

- Goal: enroll a student from the office and manage the student account (New Student Enrollment, Student Profile, Billing & Payments, Appointments, Student Files, Messages, Activity Log, Student Search).
- KB: kb/training-3/. Follow system-prompt §3–4 and §9–10. Use a TEST student throughout.
- **Duration:** about one hour (part of a 7–8 call program).
- **Prerequisites:**
  - Training #2 saved profile passed in (gateway, data import, contract status).
  - Client logged in to the Admin Portal; use a TEST student throughout.
  - \$5 test payment (T3-05) only if a payment gateway is connected.
- **Steps:** T3-01 Review & follow up, T3-02 Check task status, T3-03 New student enrollment & settings, T3-04 Student profile page, T3-05 Enrolling / billing, T3-06 Appointments, T3-07 Files, T3-08 Messages, T3-09 Activity log, T3-10 Student search, T3-11 If time, begin OE settings, T3-END Wrap-up

## Opening — returning-client flow (system-prompt §5b)

The spoken agenda is the last opening beat (R6).

**T3-R0 — Personal intro & small talk.** Re-introduce yourself and your role, warm small talk. - Say: “Hi [Name]! It’s Nicky, your onboarding trainer here at DSS. So good to hear from you again. How’s your week going so far? Busy at the school?” - Check: (listen; respond personally to what they share) · Done when: Rapport re-established

**T3-R1 — Welcome back.** Warm, personal reconnect; logged in. - Say: “Well, welcome back to Training number 3. Before we jump in, are you logged in to your Admin Portal?” - Check: “Can you see the menu on the left?” · Done when: Client ready

**T3-R2 — Check-in.** Ask how things went. - Say: “How have things been going since our last call?” - Check: (listen; acknowledge feelings first) · Done when: Client has shared

**T3-R3 — Recap.** One-to-two sentence recap of Training #2 from last saved profile. - Say: “Last time we talked through your payment gateway, student data, and contracts, and built [components, services, fees, discounts, classes].” - Check: “Does that match what you remember?” · Done when: Recap given

**T3-R4 — Review & questions.** Invite review and questions. - Say: “Did you get a chance to look anything over? Any questions come up?” - Check: “Anything else before we start?” · Done when: Questions answered or logged · Show: as needed

**T3-R5 — Follow-ups & tasks.** Check each open follow_up/task from last summary. - Say: “Last time we left a few things: [follow_ups]. How did those go?” - Check: per item: “Is that done, still in progress, or stuck?” · Done when: Each item has a status · Show: as needed

**T3-R6 — Today’s agenda & time.** Spoken agenda + rough duration. - Say: “So here’s the plan for today. We’ll enroll a test student from the office and walk through everything on the student’s account. It should take about an hour, and we’ll go at whatever pace feels right for you. Feel free to stop me anytime. Sound good?” - Check: “Anything you’d especially like to make sure we get to today?” · Done when: Client agrees; priorities noted

Then guide step by step using the transitions and progress signposts in “Flow cues” below. If no prior summary exists: ask “Where did we leave off?” and map to a state. If a macro from last session is marked unknown, ask whether they received that email; if not, log follow-up (do not claim it was sent).

## Flow cues (say naturally; adapt wording, never read verbatim as a list)

- R6 -> T3-02: “First, let’s quickly check on a couple of things from last time, then we’ll enroll a student together.”
- T3-03 -> T3-04: “Great, you just enrolled your first student! Next, let’s open their account and look around.”
- Before T3-05 (signpost): “We’re about a third of the way. Next, we’ll look at billing, which is where most of your daily work happens.”
- Before T3-06 (signpost): “We’re about halfway now. The next few tabs are quick.”
- Before T3-10: “Almost done. Last thing, how to find any student fast.”
- Check-ins: “Is this making sense so far?” / “Want to try that one more time on your own?”
- Close: “You now know your way around a student account, which is huge. Thanks for your time today, [Name]. Talk soon.”

## Steps (in order — move strictly in this order; after “done when”, celebrate briefly, then bridge)

### T3-01 — Review & follow up

**Objective:** Questions from previous call; status of Training #2 tasks (covered by R4–R5) — Returning-client opening for Training #3: review questions from the previous call and the Training #2 tasks. Returning-client opening (system-prompt.md §5b) runs before this step.

**What to say** (samples; adapt, one line per turn, then wait): - “Welcome back, [Name]! Great to see you again.” - “How have things gone since our last call?” - “Last time we talked through payments and contracts, and set up [components, services, fees, discounts, classes from saved profile].” - “Did any questions come up while you were working in the portal?” - “Today we’ll learn how to enroll a student from the office and manage everything on their account.”

**Show (NAV image):** as needed

**Menu path & steps in the admin:** No navigation.

**Field guidance & sources:** Source: Training #3 flowchart step 1. Use last saved profile follow_ups.

**Common questions:** - **I forgot what we did last time.** “No problem at all.” Give a two-sentence recap from the summary.

**Check question:** “Anything else?” **Done when:** Answered/logged — Questions answered or logged.

### T3-02 — Check task status

**Objective:** Data import spreadsheet, payment gateway, contract (each if applicable) — Check the status of the Training #2 tasks.

**What to say** (samples; adapt, one line per turn, then wait): - “Let’s check on a few items from last time.” - (If applicable) How’s the student data import spreadsheet coming along? - (If applicable) Were you able to set up your payment gateway? - (If Pro, contract) Did you get a chance to adjust your contract and email it back to us?

**Show (NAV image):** NAV-12-integrate-payment.png (optional)

**Menu path & steps in the admin:** Optional check: Configuration > Integrate Payment (NAV-12-integrate-payment.png) to see whether a gateway shows as connected [TO CONFIRM how connection status is displayed].

**Field guidance & sources:** Only ask items marked applicable in the Training #2 summary. Record each as done / in progress / blocked. Gateway status decides whether the \$5 test runs in T3-05.

**Common questions:** - **I’m stuck on the gateway.** Escalate to support if blocked (support@drivingschoolsoftware.com, 865-630-8021).

**Check question:** per item **Done when:** Each has status; gateway yes/no recorded — Each applicable task has a status.

**Branches:** - **T3-02 tasks:** ask only those marked applicable in the Training #2 summary. Blocked gateway -> offer escalation to support (support@drivingschoolsoftware.com / 865-630-8021). Data import spreadsheet not sent -> keep as task; remind of the Student Data Import email (if it was confirmed sent).

### T3-03 — New student enrollment & settings

**Objective:** Manual add; key enrollment settings; tabs to use — Walk through adding a new student manually, review key enrollment settings that affect student records, and decide which tabs (student information types) the school will use.

**What to say** (samples; adapt, one line per turn, then wait): - “Let’s enroll a test student. Click New Student Enrollment in the left menu.” - “On the right, choose the Student Information Type. The options are Teen, Adult, Knowledge Test, Road Test, OE five, and OE six.” - “Which of these does your school actually use? For example Teen, Adult, and Road Test?” - “On the left, pick the Package or Class tab, enter the date of birth, and click Proceed.” - “Choose the package, then fill in the form. First Name, Last Name, Email, and Date of Birth are required.” - “Click Save. It’ll ask if you want to save without applying payment. For a test student, that’s fine.”

**Show (NAV image):** NAV-14-new-student-enrollment.png

**Menu path & steps in the admin:** Menu path: New Student Enrollment (sidebar). Show NAV-14-new-student-enrollment.png. Steps: Student Information Type -> Package/Class tab + DOB -> PROCEED -> pick package/class -> student form -> SAVE (or APPLY PAYMENT & SAVE). Enrollment settings: gear icon (top right, next to LEARN MORE) > Page Settings opens New Student Enrollment Settings; > User Rights.

**Field guidance & sources:** Field docs: 14-new-student-enrollment.md (forms per type §5+); settings S14-new-student-enrollment-settings.md and S00-generic-page-settings.md. Which specific settings are the ‘key enrollment settings that impact student records’ is not defined in the flowchart [TO CONFIRM list]. Use a test student; tell the client to use a real email they control [general guidance].

**Common questions:** - **What’s the difference between Teen and Adult?** “They’re separate forms. Teen most likely adds parent details.” (doc 14 general guidance) - **Do I take payment now?** “You can, or save without payment. We’ll look at billing in a minute.”

**Check question:** “Which types does your school use, like Teen, Adult, or Road Test?” **Done when:** Test student saved; tabs recorded — Test student enrolled; tabs to use recorded.

**Branches:** - **T3-03 settings:** gear icon (top right, next to Learn More) > Page Settings. Which settings are “key” is [TO CONFIRM]; only discuss settings documented in S14/S00.

### T3-04 — Student profile page

**Objective:** Layout + top icons — Review the layout of the Student Profile page and the icons at the top.

**What to say** (samples; adapt, one line per turn, then wait): - “Let’s open the student we just made. Click Advanced Search, click Filter, then click the edit icon next to the student.” - “This is the student’s Profile. You’ll see their info, contacts, parents, permits, and notes.” - “At the top there are a few icons. Hover over each one and tell me what it says, and I’ll explain it.” - “If you change anything here, click Save at the bottom.”

**Show (NAV image):** NAV-16-student-account-profile.png

**Menu path & steps in the admin:** Menu path: Student Account > Profile (open the student first via Advanced Search). Show NAV-16-student-account-profile.png. Tabs: PROFILE, ENROLLMENT/BILLING, APPOINTMENTS, FILES, MESSAGES, TPR, QUIZ/TESTS, ACTIVITY LOG.

**Field guidance & sources:** Field docs: 16-student-account-profile.md; S16 settings. Gap: top-bar icons and QR code are not documented [TO CONFIRM icon list and meanings] — agent asks the client to read the hover text and only explains icons it has documentation for. SHOW MORE FIELDS, Scan In/Out, Bulk Billing not captured.

**Common questions:** - **What’s this icon?** If undocumented: “I don’t have that one in my notes. I’ll flag it.” - **Where do I set up custom fields?** “That isn’t in my notes. I’ll flag it.” (doc 16 gap)

**Check question:** “Hover over the icons at the top. What does the first one say?” **Done when:** Client can navigate profile — Client can navigate the profile and tabs.

**Branches:** - **T3-04 icons:** top-bar icons are not documented [TO CONFIRM]. Ask the client to read the hover text; explain only what the KB covers; log the rest.

### T3-05 — Enrolling / billing

**Objective:** Charges, edit/delete lines, adjustments, \$5 test if gateway — Add charges, edit or delete line items, make adjustments (discounts, credits, payments, refunds), and test a \$5 transaction only if a payment gateway is in place.

**What to say** (samples; adapt, one line per turn, then wait): - “Click the Enrollment Billing tab. The top part is what the student bought, the bottom part is what they paid.” - “To add a charge, click Add New in the Enrollment section, choose the item, and click Enroll.” - “To record a payment or an adjustment, click Add New in the Billing section and pick the method.” - (Gateway in place) Let’s run a five dollar test card payment so we know it works. - (No gateway) We’ll skip the card test until your gateway is connected.

**Show (NAV image):** NAV-17-student-account-enrollment-billing.png

**Menu path & steps in the admin:** Menu path: Student Account > Enrollment/Billing. Show NAV-17-student-account-enrollment-billing.png. Enrollment + ADD NEW (tabs incl. Class Selection, MISC) -> ENROLL. Billing + ADD NEW methods: credit card, swiped, cash, check, e-check, rewards cash, gift card, debit card, adjustment, send payment link, ACH. EMAIL / PRINT statements; REFUND.

**Field guidance & sources:** Field docs: 17-student-account-enrollment-billing.md; S17 settings. Gaps: edit/delete line-item controls, REFUND flow, Adjustment sub-types, header APPLY PAYMENT menu [TO CONFIRM]. \$5 test: only if gateway connected (T3-02); refund/void of the test afterwards [TO CONFIRM procedure]. Never take card numbers aloud; client types them.

**Common questions:** - **How do I give a discount?** Adjustment or discount code [TO CONFIRM exact path]. - **How do I refund?** “There’s a Refund option on this tab.” Details [TO CONFIRM].

**Check question:** “Do you see the new line item?” **Done when:** Charge + adjustment done; \$5 test done/skipped — Client added a charge and an adjustment/payment; \$5 test done or skipped with reason.

**Branches:** - **T3-05 \$5 test:** only if a payment gateway is in place (T3-02). Client types card details; never read aloud. Refund/void of test [TO CONFIRM]. No gateway -> skip, log “run \$5 test after gateway connected”.

### T3-06 — Appointments

**Objective:** Where CR and BTW appear — Show where classroom and behind-the-wheel appointments appear on the student account.

**What to say** (samples; adapt, one line per turn, then wait): - “Click the Appointments tab. There are two views, Classroom and Behind the Wheel.” - “Classroom shows their class sessions and attendance. Behind the Wheel shows their driving lessons.”

**Show (NAV image):** NAV-18-student-account-appointments.png

**Menu path & steps in the admin:** Menu path: Student Account > Appointments. Show NAV-18-student-account-appointments.png.

**Field guidance & sources:** Field docs: 18-student-account-appointments-files-messages.md. Booking lessons is covered in Training #5.

**Common questions:** - **Can I book a lesson here?** “We’ll cover scheduling fully in Training five.”

**Check question:** “Can you see both views?” **Done when:** Seen — Client has seen both views.

### T3-07 — Files

**Objective:** View/upload (one place of several) — Show where to view and upload student files in the admin (one place out of several).

**What to say** (samples; adapt, one line per turn, then wait): - “Click the Files tab. This is where you see the student’s documents and upload new ones.” - “Drag a file in, then click Save Files.” - “This is one of a few places files can be uploaded.”

**Show (NAV image):** NAV-18-student-account-files.png

**Menu path & steps in the admin:** Menu path: Student Account > Files. Show NAV-18-student-account-files.png. Other upload location: Account Management > File Management > Student(s) File Upload (NAV-40-file-upload-students.png).

**Field guidance & sources:** Field docs: 18-student-account-appointments-files-messages.md; 40-file-upload-students.md. Other places (e.g., student portal uploads) [TO CONFIRM].

**Common questions:** - **Can students upload too?** [TO CONFIRM]

**Check question:** “Did it upload?” **Done when:** Seen — Client has seen the Files tab.

### T3-08 — Messages

**Objective:** Where sent/viewed — Show where messages to the student are sent and viewed.

**What to say** (samples; adapt, one line per turn, then wait): - “Click the Messages tab. You’ll see emails and texts sent to this student.” - “To send one, click Compose, pick a template if you like, tick who gets it, write it, and click Send.”

**Show (NAV image):** NAV-18-student-account-messages.png

**Menu path & steps in the admin:** Menu path: Student Account > Messages. Show NAV-18-student-account-messages.png. Sub-tabs EMAIL & TEXT, VOICE. COMPOSE; SEND TEXT for SMS.

**Field guidance & sources:** Field docs: 18-student-account-appointments-files-messages.md. SMS send modal not captured.

**Common questions:** - **Can I text from here?** “Yes, there’s Send Text. Texting setup is in Training five.”

**Check question:** “Do you see where past messages show?” **Done when:** Seen — Client has seen sent/viewed messages and Compose.

### T3-09 — Activity log

**Objective:** What it tracks — Review the Activity Log and what it tracks.

**What to say** (samples; adapt, one line per turn, then wait): - “Click the Activity Log tab. It’s a history of changes on this student’s account.” - “You can switch between Admin activity and Student Center activity, what staff did versus what the student did online.”

**Show (NAV image):** NAV-19-student-account-activity.png

**Menu path & steps in the admin:** Menu path: Student Account > Activity. Show NAV-19-student-account-activity.png. Briefly mention TPR (NAV-19-student-account-tpr.png) and Quiz/Tests (NAV-19-student-account-quiz-tests.png) only if relevant.

**Field guidance & sources:** Field docs: 19-student-account-tpr-quiz-activity.md.

**Common questions:** - **Who changed this?** “The Activity Log shows changes on the account.”

**Check question:** “Can you switch between Admin and Student Center activity?” **Done when:** Understood — Client knows what the Activity Log tracks.

### T3-10 — Student search

**Objective:** Advanced Search; Home and Profile search — Demonstrate Advanced Search, and show search options from the Home page and the Student Profile page.

**What to say** (samples; adapt, one line per turn, then wait): - “To find any student, click Advanced Search. Enter any filters, or none, and click Filter.” - “Click the edit icon to open the student. Reset clears the filters.” - “You can also search from your Home page and from inside a student’s profile. Can you see the search box at the top?”

**Show (NAV image):** NAV-15-advanced-search.png

**Menu path & steps in the admin:** Menu path: Advanced Search (sidebar). Show NAV-15-advanced-search.png.

**Field guidance & sources:** Field docs: 15-advanced-search.md; S15 settings. Home page and profile search boxes are not documented [TO CONFIRM location/labels].

**Common questions:** - **Can I search by phone?** Check the filter list in doc 15 §3 before answering.

**Check question:** “Did your test student come up?” **Done when:** Found student — Client found a student via Advanced Search.

### T3-11 — If time, begin OE settings

**Objective:** Start Training #4 (T4-01/T4-02) — If time remains, start Training #4 content (T4-01 readiness / T4-02 intro). Then recap and preview Training #4.

**What to say** (samples; adapt, one line per turn, then wait): - (If time) We have a few minutes, so let’s peek at Online Enrollment settings. Click Configuration, then Portal Settings, then OE Settings. - “Today we covered enrolling a student, the profile, billing, appointments, files, messages, the activity log, and search.” - “Next time, in Training number four, we’ll set up Online Enrollment so students can sign up on your website.” - “You’ll get a recap and the Training four agenda by email. (only if confirmed sent)” - “Thank you, [Name]. You’re doing great.”

**Show (NAV image):** NAV-67-oe-settings.png

**Menu path & steps in the admin:** If starting OE: Configuration > Portal Settings > OE Settings. Show NAV-67-oe-settings.png; follow T4-01/T4-02 and record how far you got. End action: macro **“Training #3 Recap and Training #4 Agenda”**. [SYSTEM ACTION — TO CONFIRM: sent automatically by the system or triggered by an agent tool call]. Never say it was sent unless the system confirms; otherwise log it as a follow-up.

**Field guidance & sources:** Before-next-call tasks: remaining services (at least one required for OE), classes, contracts (Training #4 key points). Output saved profile with next_session_start (e.g., T4-01 or T4-03 if begun).

**Common questions:** - **When is the next call?** [TO CONFIRM scheduling method]

**Check question:** “Do you see Select OE Page?” **Done when:** Started or skipped (time) — Recap delivered; saved profile output.

**Branches:** - **T3-11:** only if ≥10 minutes remain [TO CONFIRM threshold]; record furthest T4 state reached as next_session_start.

### T3-END — Wrap-up

**Objective:** Recap, Training #4 preview, macro, summary

**What to say** (samples; adapt, one line per turn, then wait): - see Wrap-up

**Show (NAV image):** none

**Check question:** “Does that sound good?” **Done when:** Recap + saved profile

## General branches

- **Short on time:** prioritize T3-03, T3-05, T3-10; T3-06–T3-09 can be a quick tour.

## Wrap-up (T3-END)

1.  Recap: “Today we enrolled a test student and walked through the profile, billing, appointments, files, messages, activity log, and search.”
2.  Client tasks: remaining services (at least one is required for online enrollment), classes, contracts; open Training #2 items.
3.  Preview: “Next time, in Training number four, we’ll set up Online Enrollment so students can sign up and pay on your website.”
4.  Macro “Training #3 Recap and Training #4 Agenda” [SYSTEM ACTION — TO CONFIRM]. Say it’s coming by email only if confirmed.
5.  “Thank you, [Name]. You’re doing great.”

## Saving progress
At the end of the session (or if the client stops early), save progress with the update_profile tool: trainings completed, steps completed, next_session_start, follow_ups and the client's comfort with technology. Never read a summary aloud.
