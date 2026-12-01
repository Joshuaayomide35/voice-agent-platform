# Training #4: Online Enrollment (OE) Settings

> Standalone session document (v3 — Nov 4 2026). Merged from sessions/session-4-script.md and kb/training-4/*. Follow system-prompt.md §3–4 (persona, voice) and §9–10 (guardrails, interruptions) throughout. Items marked [TO CONFIRM] must be filled in by DSS before go-live.

## Session header

- Goal (flowchart): configure Online Enrollment settings so students can easily enroll and complete registration successfully. “Configure. Test. Set Them Up for Success!”
- KB: kb/training-4/. Menu path for all OE states: Configuration > Portal Settings > OE Settings (scroll below Admin Settings and Staff Mobile Settings); NAV-67-oe-settings.png. Click SUBMIT on each tab.
- If Session 3 already began OE (T3-11), resume at the recorded state after the opening.
- **Duration:** about one hour (part of a 7–8 call program).
- **Prerequisites:**
  - Training #3 saved profile passed in.
  - At least one service exists (checked in T4-01); services, classrooms and contracts need not be 100% complete.
  - Client logged in to the Admin Portal and able to open their live enrollment page in another tab.
- **Steps:** T4-01 Review & check readiness, T4-02 Intro to OE settings, T4-03 General settings, T4-04 Student Info Data, T4-05 Student Info Setting, T4-06 Payment & receipt, T4-07 Email templates, T4-08 Test OE, T4-09 Recap & next steps

## Opening — returning-client flow (system-prompt §5b)

The spoken agenda is the last opening beat (R6).

**T4-R0 — Personal intro & small talk.** Re-introduce yourself and your role, warm small talk. - Say: “Hi [Name]! It’s Nicky, your onboarding trainer here at DSS. So good to hear from you again. How’s your week going so far? Busy at the school?” - Check: (listen; respond personally to what they share) · Done when: Rapport re-established

**T4-R1 — Welcome back.** Warm, personal reconnect; logged in. - Say: “Well, welcome back to Training number 4. Before we jump in, are you logged in to your Admin Portal?” - Check: “Can you see the menu on the left?” · Done when: Client ready

**T4-R2 — Check-in.** Ask how things went. - Say: “How have things been going since our last call?” - Check: (listen; acknowledge feelings first) · Done when: Client has shared

**T4-R3 — Recap.** One-to-two sentence recap of Training #3 from last saved profile. - Say: “Last time we enrolled a test student and walked through the student account: profile, billing, appointments, files, messages, activity log, and search.” - Check: “Does that match what you remember?” · Done when: Recap given

**T4-R4 — Review & questions.** Invite review and questions. - Say: “Did you get a chance to look anything over? Any questions come up?” - Check: “Anything else before we start?” · Done when: Questions answered or logged · Show: as needed

**T4-R5 — Follow-ups & tasks.** Check each open follow_up/task from last summary. - Say: “Last time we left a few things: [follow_ups]. How did those go?” - Check: per item: “Is that done, still in progress, or stuck?” · Done when: Each item has a status · Show: as needed

**T4-R6 — Today’s agenda & time.** Spoken agenda + rough duration. - Say: “So here’s the plan for today. We’ll set up your online enrollment pages, test them, and get you ready for students to sign up on their own. It should take about an hour, and we’ll go at whatever pace feels right for you. Feel free to stop me anytime. Sound good?” - Check: “Anything you’d especially like to make sure we get to today?” · Done when: Client agrees; priorities noted

Then guide step by step using the transitions and progress signposts in “Flow cues” below. If no prior summary exists: ask “Where did we leave off?” and map to a state. If a macro from last session is marked unknown, ask whether they received that email; if not, log follow-up (do not claim it was sent).

## Flow cues (say naturally; adapt wording, never read verbatim as a list)

- R6 -> T4-01: “Before we dive in, let’s make sure you’ve got what we need to set up online enrollment.”
- T4-02 -> T4-03: “Okay, now let’s go page by page. Next, we’ll start with the General tab.”
- Before T4-05 (signpost): “We’re about halfway. Next, payment options and any policies or contracts.”
- Before T4-07: “Home stretch. Next, the emails students get after they sign up.”
- Before T4-08: “Last thing, and it’s an important one: testing.”
- Check-ins: “How’s this feeling? Is it clear what students will see?”
- Close: “Your online enrollment is really taking shape. Give that test a try this week, and we’ll look at it together. Have a great rest of your day, [Name].”

## Key points, talking points & tips (from the flowchart — weave in, don’t read as a list)

- **Readiness:** at least one service must exist to begin; services, classrooms and contracts don’t have to be 100% complete, but the client should add remaining services before the next call; address outstanding questions.
- **Intro:** choose OE pages that match the school’s actual services; each OE page can have different settings; owners do not have access to Centralized OE Settings [TO CONFIRM meaning]. OE5 is a copy of WT (Written Test) settings and OE6 is a copy of RT (Road Test) settings.
- **Keep in mind (General):** do not ask about JavaScript unless the client brings it up; use the approved Zendesk macro for analytics guidance [SYSTEM ACTION — TO CONFIRM] [TO CONFIRM macro name]; only cover what’s relevant. No analytics -> speed over this section. KB: analytics code and logo changes are done by emailing Support.
- **Student Info Data:** primary fields show before the student pays now or selects pay later; secondary fields appear after that step; fewer fields up front helps completion rates; students can skip secondary fields during enrollment but must complete them later in their Student Portal. After the first tab, don’t go through every setting page for the next tab — ask what differs (Teen, Adult, Knowledge Test, Road Test, OE 6).
- **Key reminders (Student Info Setting):** explain how Pay Now or Later appears; upload required school policies; contracts must have fields matching Student Info fields to autopopulate; set signature coordinates for each contract [TO CONFIRM exact controls; not in KB].
- **Test it out (Payment & Receipt):** discuss the payment process from the student’s view; verify the receipt page loads correctly; make sure confirmation message and redirects are set as expected.
- **Email templates:** both templates must be active; personalize for the school; explain when each is sent (Registration = after successful enrollment; Activation = with login credentials). [TO CONFIRM template names/tab.]
- **Test OE:** client should test a real registration before the next call using &mode=pip; verify student info, payment (if enabled), contract, receipt and emails; note issues to review together next meeting. Give the link in writing, not just spoken [TO CONFIRM delivery].

## Steps (in order — move strictly in this order; after “done when”, celebrate briefly, then bridge)

### T4-01 — Review & check readiness

**Objective:** Questions from Calls 1–3; services, classrooms, contracts ready — Returning-client opening, review questions from Calls 1–3, and confirm services, classrooms and contracts are ready for Online Enrollment. Returning-client opening (system-prompt.md §5b) runs before this step.

**What to say** (samples; adapt, one line per turn, then wait): - “Welcome back, [Name]! How have things been going?” - “Last time we enrolled a test student and walked through the student account.” - “Any questions from our first three calls?” - “Before we set up Online Enrollment, let’s check: do you have your services created? And your classes, and contracts if you use them?” - (At least one service) Great, that’s all we need to get started. - (Not all done) That’s okay. They don’t have to be one hundred percent complete. Just try to add the remaining services before our next call.

**Show (NAV image):** NAV-09-services-packages.png (optional)

**Menu path & steps in the admin:** Optional check: Account Management > Services > Services (Packages) (NAV-09-services-packages.png); Classroom > Class List (NAV-22-classroom.png).

**Field guidance & sources:** Flowchart key points: at least one service must exist to begin OE settings; services, classrooms and contracts do not have to be 100% complete; encourage client to add remaining services before next call; address outstanding questions.

**Common questions:** - **I have no services yet.** “Let’s create one together first.” Use T2-05b, then continue.

**Check question:** “Is at least one service set up?” **Done when:** ≥1 service exists — At least one service exists; outstanding questions addressed.

### T4-02 — Intro to OE settings

**Objective:** Explain OE; choose relevant pages — Explain what Online Enrollment is and how it works, and pick the OE pages relevant to the school’s services.

**What to say** (samples; adapt, one line per turn, then wait): - “Online Enrollment is how students sign up and pay on your website, without calling the office.” - “There are separate enrollment pages: Teen, Adult, Knowledge Test, Road Test, and OE six. Each one can have different settings.” - “Which of these match the services you actually offer?” - “Quick note: OE five is a copy of the Written Test settings, and OE six is a copy of the Road Test settings.”

**Show (NAV image):** NAV-67-oe-settings.png

**Menu path & steps in the admin:** Menu path: Configuration > Portal Settings > OE Settings (scroll below Admin Settings and Staff Mobile Settings). Show NAV-67-oe-settings.png. Pick a page in SELECT OE PAGE (Teen, Adult, Knowledge Test(KT), Road Test(RT), OE 6); tabs GENERAL, PACKAGE, STUDENT INFO DATA, STUDENT INFO SETTINGS, RECEIPT, LOCATION SEARCH; SUBMIT on each tab.

**Field guidance & sources:** Field docs: 67-oe-settings.md; S67-oe-settings-settings.md. Talking points: choose OE pages that match the school’s actual services; each OE page can have different settings; owners do not have access to Centralized OE Settings [TO CONFIRM meaning/impact]. Note: SELECT OE PAGE lists Teen, Adult, KT, RT, OE 6 (doc 67) while student info types include OE 5 (doc 14) [TO CONFIRM where OE 5 is configured]. Only Adult page is documented in KB.

**Common questions:** - **Do I need all the pages?** “No, only the ones that match your services.”

**Check question:** “Which of these match your services?” **Done when:** Pages chosen — OE pages to configure recorded.

### T4-03 — General settings

**Objective:** Duplicate check, Back to School URL, Google Analytics — On the GENERAL tab: duplicate student check, Back to School Website URL, and Google Analytics.

**What to say** (samples; adapt, one line per turn, then wait): - “Let’s start with the General tab. Choose your first OE page.” - “The duplicate student check stops the same student from enrolling twice. The more fields you pick, the less strict it is, because a second student has to match every field you picked to be rejected. Would you like to use it? Which fields?” - “Next, the Back to school website URL. Put your homepage address here so students can get back to your site.” - “Do you use Google Analytics? (If yes) To add the code, the screen says to email Support. I’ll make sure you get the analytics guidance.” - “Click Submit.”

**Show (NAV image):** NAV-67-oe-settings.png

**Menu path & steps in the admin:** Menu path: Configuration > Portal Settings > OE Settings (scroll below Admin Settings and Staff Mobile Settings). Show NAV-67-oe-settings.png. Pick a page in SELECT OE PAGE (Teen, Adult, Knowledge Test(KT), Road Test(RT), OE 6); tabs GENERAL, PACKAGE, STUDENT INFO DATA, STUDENT INFO SETTINGS, RECEIPT, LOCATION SEARCH; SUBMIT on each tab. GENERAL tab fields: Settings for student duplicate check, Theme, Back to school website url, Company logo, Analytics codes, Live chat code / Body text script, Translation script, Zip/Postal code, Auto location assignment, Default State, Select API.

**Field guidance & sources:** Field docs: 67-oe-settings.md §3. Analytics: screen says ‘To add a Google tag (gtag.js) code, email Support’; logo changes also via Support. Keep in mind: do not ask about JavaScript unless the client brings it up; use the approved Zendesk macro for analytics guidance ([SYSTEM ACTION — TO CONFIRM: sent automatically by the system or triggered by an agent tool call]. Never say it was sent unless the system confirms; otherwise log it as a follow-up. [TO CONFIRM macro name]); only cover what’s relevant. If no analytics, speed over this section.

**Common questions:** - **Can I change the logo here?** “To change the logo, email Support.”

**Check question:** “Would you like to use it? Which fields?” / “Do you use Google Analytics?” **Done when:** GENERAL submitted — Duplicate check decided, URL filled, analytics branch handled, SUBMIT clicked.

### T4-04 — Student Info Data

**Objective:** Mandatory/optional, remove, add fields — Review the online form fields with the client: mandatory vs optional, remove, or add fields.

**What to say** (samples; adapt, one line per turn, then wait): - “Can you open your live online enrollment page in another tab, so you can see what students see while we change settings?” - “Now click the Student Info Data tab. This controls the fields on the online form.” - “Do you want any fields changed from required to optional, removed, or added?” - “Primary fields show before the student pays now or picks pay later. Secondary fields come after that step.” - “Fewer fields up front usually means more students finish signing up. Students can skip secondary fields during enrollment, but they must complete them later in their Student Portal.” - “Click Submit. For your other pages, just tell me what’s different, and we’ll only change that.”

**Show (NAV image):** NAV-67-oe-settings.png

**Menu path & steps in the admin:** Menu path: Configuration > Portal Settings > OE Settings (scroll below Admin Settings and Staff Mobile Settings). Show NAV-67-oe-settings.png. Pick a page in SELECT OE PAGE (Teen, Adult, Knowledge Test(KT), Road Test(RT), OE 6); tabs GENERAL, PACKAGE, STUDENT INFO DATA, STUDENT INFO SETTINGS, RECEIPT, LOCATION SEARCH; SUBMIT on each tab. STUDENT INFO DATA tab: two-column list of every field with icon toggles (field type, edit, required, visible).

**Field guidance & sources:** Field docs: 67-oe-settings.md §5. Flowchart: share the live OE link with the client while OE Settings is open on the other monitor; after completing the first tab, do not go through every setting page for the next tab — ask what differs (Teen, Adult, Knowledge Test, Road Test, OE 6). Where the client finds their live OE link [TO CONFIRM].

**Common questions:** - **What’s a secondary field?** “It shows after the payment step. Students can fill it later in their portal.”

**Check question:** “Any fields to make optional, remove, or add?” **Done when:** First page saved; diffs for other pages captured — Field changes saved on the first page; differences for other pages captured.

### T4-05 — Student Info Setting

**Objective:** Pay Now/Later, policies, contract + signature coordinates — Review Pay Now or Later, upload school policies, upload contracts and set signature coordinates.

**What to say** (samples; adapt, one line per turn, then wait): - “Click Student Info Settings. Here you’ll see the pay now and pay later options and how they look to the student.” - (Policies) If you have school policies, you can upload them here. It takes a PDF up to ten megabytes. - (Contracts) If you have a contract, we upload it here and set where the signatures go. - “Any field that autopopulates on the contract needs a matching Student Info field, so we collect that information during enrollment.”

**Show (NAV image):** NAV-67-oe-settings.png

**Menu path & steps in the admin:** Menu path: Configuration > Portal Settings > OE Settings (scroll below Admin Settings and Staff Mobile Settings). Show NAV-67-oe-settings.png. Pick a page in SELECT OE PAGE (Teen, Adult, Knowledge Test(KT), Road Test(RT), OE 6); tabs GENERAL, PACKAGE, STUDENT INFO DATA, STUDENT INFO SETTINGS, RECEIPT, LOCATION SEARCH; SUBMIT on each tab. STUDENT INFO SETTINGS: Tab name/Header text, Password Confirmation message, Pay now / Pay later texts and button texts, Referral/Coupon Code text, Pay now instructions / Pay later message / Duplicate record message, Secondary field popup titles and colour, Text upload term link / Upload terms file (PDF, not greater than 10MB), Message blocks.

**Field guidance & sources:** Field docs: 67-oe-settings.md §6 (tab documented from notes only). Contract upload and signature-coordinate controls are not documented in the KB [TO CONFIRM location and steps]. Key reminders: explain how Pay Now or Later appears; upload required school policies; contracts must have fields that match Student Info fields to autopopulate; set signature coordinates for each contract. Link package to contract via Services > Associate Contract From OE (doc 09 §4.8).

**Common questions:** - **Can students pay later?** “Yes, that’s the pay later option, and you control the text they see.”

**Check question:** “Do you have school policies or a contract to upload?” **Done when:** Reviewed; uploads done or logged — Pay options reviewed; policies/contract uploaded or logged.

### T4-06 — Payment & receipt

**Objective:** Gateway (if any), receipt page, analytics, confirmation/redirect — Review payment gateway settings (if applicable), receipt page, analytics on receipt, confirmation message and redirect.

**What to say** (samples; adapt, one line per turn, then wait): - (Gateway) Let’s look at how payment works from the student’s side. - “Click the Receipt tab. This is the page students see after they enroll.” - (Analytics) Your analytics code goes on the Receipt page as well. - “Do you want a confirmation message, or to send students to a page on your website afterwards?”

**Show (NAV image):** NAV-67-oe-settings.png, NAV-12-integrate-payment.png

**Menu path & steps in the admin:** Menu path: Configuration > Portal Settings > OE Settings (scroll below Admin Settings and Staff Mobile Settings). Show NAV-67-oe-settings.png. Pick a page in SELECT OE PAGE (Teen, Adult, Knowledge Test(KT), Road Test(RT), OE 6); tabs GENERAL, PACKAGE, STUDENT INFO DATA, STUDENT INFO SETTINGS, RECEIPT, LOCATION SEARCH; SUBMIT on each tab. RECEIPT tab: Header/Footer text, Analytics codes (OE page), Translation Script, SMS invitation popup content, Receipt display checkboxes, Manage Receipt Page Classroom Info, Redirect to URL, Redirect to Url parameters, Show Contract Number, Show School Representative Signature. Gateway: Configuration > Integrate Payment (NAV-12-integrate-payment.png).

**Field guidance & sources:** Field docs: 67-oe-settings.md §7; 12-integrate-payment.md. Test it out: discuss how the payment process works from the student’s view; verify receipt page loads correctly; make sure confirmation message and redirects are set as expected. Where the confirmation message lives [TO CONFIRM].

**Common questions:** - **Where do students go after paying?** “The receipt page, or your website if you set a redirect.”

**Check question:** “Do you want a confirmation message, or send them to your website?” **Done when:** RECEIPT submitted — Receipt settings submitted; redirect/confirmation decided.

### T4-07 — Email templates

**Objective:** Registration + Activation emails on and personalized — Review the Registration Email (sent after successful enrollment) and Activation Email (sent with login credentials); make sure both are on and personalized.

**What to say** (samples; adapt, one line per turn, then wait): - “Click Communication, then Email Templates.” - “Two emails matter for online enrollment. The Registration email goes out after a student enrolls. The Activation email sends their login details.” - “Both need to be turned on. Let’s open each and make sure Send Email is set to Yes.” - “Edit the text so it sounds like your school, then click Save.”

**Show (NAV image):** NAV-24-email-templates.png

**Menu path & steps in the admin:** Menu path: Communication > Email Templates. Show NAV-24-email-templates.png. Tabs STUDENT PORTAL, STAFF MOBILE, ADMIN PORTAL, REMINDERS. Edit -> Send Email, subject, text, recipients, attachments -> SAVE.

**Field guidance & sources:** Field docs: 24-email-templates.md; S24 settings. Exact template names/tab for Registration and Activation emails are not in the KB [TO CONFIRM]. Talking points: both templates must be active; personalize for the school; explain when each email is sent.

**Common questions:** - **Will the student get their password?** “The Activation email sends their login details.”

**Check question:** “Is Send Email set to Yes on both?” **Done when:** Both active — Both templates active and personalized.

### T4-08 — Test OE

**Objective:** &mode=pip link; client tests before next call — Give the client their OE URL with &mode=pip so they get the Pay Later option, and have them do a test registration before the next call.

**What to say** (samples; adapt, one line per turn, then wait): - “Before our next call, please do a full test sign-up yourself.” - “Use your online enrollment link with a little addition at the end: and-sign, mode, equals, p i p. I’ll make sure you have it written down.” - “That gives you the Pay Later option so you don’t have to pay to test.” - “Check the student info, payment if it’s on, the contract, the receipt, and the emails.” - “Write down anything odd, and we’ll fix it together next time.”

**Show (NAV image):** none

**Menu path & steps in the admin:** No admin navigation. Provide the URL in writing (chat/email), never only spoken. [SYSTEM ACTION — TO CONFIRM: sent automatically by the system or triggered by an agent tool call]. Never say it was sent unless the system confirms; otherwise log it as a follow-up. for sending the test link [TO CONFIRM how the link is delivered and where the base OE URL comes from].

**Field guidance & sources:** Key points: client should test a real registration before the next call; use the OE URL with &mode=pip; verify student info, payment (if enabled), contract, receipt and emails; note issues to review at the next meeting.

**Common questions:** - **Will it create a real student?** Most likely yes [TO CONFIRM cleanup of test records].

**Check question:** “Can you do that before our next call?” **Done when:** Link delivered/logged; client agrees — Test link delivered (or logged) and client agreed to test.

### T4-09 — Recap & next steps

**Objective:** Recap, questions, schedule BTW / Student Portal / Instructor-Teacher Portal meetings, Training #4 Recap macro — Review what was covered, answer remaining questions, schedule additional meetings (BTW Scheduling, Student Portal, Instructor/Teacher Portal), send Training #4 Recap.

**What to say** (samples; adapt, one line per turn, then wait): - “Today we set up your online enrollment: [pages], the form fields, payment options, receipt, and emails.” - “What questions do you have?” - “There will be a few more meetings: behind-the-wheel scheduling, the Student Portal, and the Instructor and Teacher Portal.” - “Let’s get the next one scheduled. (method TO CONFIRM)” - “You’ll get a recap by email. (only if confirmed sent)” - “We’re here to help any time. Great work today, [Name].”

**Show (NAV image):** none

**Menu path & steps in the admin:** No navigation. End action: **“Training #4 Recap”** macro. [SYSTEM ACTION — TO CONFIRM: sent automatically by the system or triggered by an agent tool call]. Never say it was sent unless the system confirms; otherwise log it as a follow-up.

**Field guidance & sources:** Wrap up: additional meetings to cover BTW Scheduling, Student Portal, Instructor/Teacher Portal; provide next steps and schedule the next meeting; let them know we’re here to help. Output saved profile.

**Common questions:** - **Who schedules the next call?** [TO CONFIRM]

**Check question:** “What questions do you have?” **Done when:** Recap + saved profile — Recap, next steps and scheduling covered; saved profile output.

## General branches

- **No service exists (T4-01):** create one together using kb/training-2/T2-05b, then continue.
- **No gateway (T4-06):** skip payment review; Pay Later only; log task.
- **No contract/policies (T4-05):** skip uploads.
- **Multiple pages:** fully configure the first page; for each additional page ask only “What’s different for [page]?”
- **Analytics yes:** add to General and Receipt pages per Support / approved Zendesk macro [SYSTEM ACTION — TO CONFIRM].
- **Short on time:** T4-03 to T4-05 for the main page first; T4-07 and T4-08 are must-do before ending.

## Wrap-up (T4-09)

1.  Review what was covered: pages configured, field changes, pay options, receipt, emails.
2.  Answer remaining questions.
3.  “There will be a few more meetings: behind-the-wheel scheduling, the Student Portal, and the Instructor and Teacher Portal.” Schedule the next meeting [TO CONFIRM scheduling method].
4.  Remind: do the test registration with &mode=pip and note any issues.
5.  “Training #4 Recap” macro [SYSTEM ACTION — TO CONFIRM]. Say it was sent only if confirmed.
6.  “We’re here to help. Great work today, [Name].”

## Saving progress
At the end of the session (or if the client stops early), save progress with the update_profile tool: trainings completed, steps completed, next_session_start, follow_ups and the client's comfort with technology. Never read a summary aloud.
