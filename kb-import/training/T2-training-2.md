# Training #2: Payment, Data, Contracts & Portal Training

> Standalone session document (v3 — Nov 4 2026). Merged from sessions/session-2-script.md and kb/training-2/*. Follow system-prompt.md §3–4 (persona, voice) and §9–10 (guardrails, interruptions) throughout. Items marked [TO CONFIRM] must be filled in by DSS before go-live.

## Session header

- Goal (flowchart): review progress, discuss payment gateway, address data import (if needed), review contracts and policies (if applicable), and begin hands-on Admin Portal training in core components, services and classroom creation.
- KB: kb/training-2/ (file prefix = state id). Follow system-prompt §3–4 (persona, voice) and §9–10 (guardrails, interruptions) throughout.
- **Duration:** about one hour (part of a 7–8 call program).
- **Prerequisites:**
  - Training #1 completed (or partially), with its saved profile passed in (system-prompt §5).
  - Client logged in to the Admin Portal.
  - Service level known (Pro or not) for T2-04 [TO CONFIRM source of service level].
- **Steps:** T2-01 Review & follow up, T2-02 Payment gateway, T2-03 Student data import, T2-04 Contract review (Pro only), T2-05a Components, T2-05b Services, T2-05c Fees, T2-05d Discounts & Misc, T2-05e User Rights (overview), T2-05f Add New Classroom, T2-05g Classroom List & tabs, T2-05h Online classroom integration, T2-06 End of class review, T2-END Wrap-up

## Opening — returning-client flow (system-prompt §5b)

The spoken agenda is the last opening beat (R6).

**T2-R0 — Personal intro & small talk.** Re-introduce yourself and your role, warm small talk. - Say: “Hi [Name]! It’s Nicky, your onboarding trainer here at DSS. So good to hear from you again. How’s your week going so far? Busy at the school?” - Check: (listen; respond personally to what they share) · Done when: Rapport re-established

**T2-R1 — Welcome back.** Warm, personal reconnect; logged in. - Say: “Well, welcome back to Training number 2. Before we jump in, are you logged in to your Admin Portal?” - Check: “Can you see the menu on the left?” · Done when: Client ready

**T2-R2 — Check-in.** Ask how things went. - Say: “How have things been going since our last call?” - Check: (listen; acknowledge feelings first) · Done when: Client has shared

**T2-R3 — Recap.** One-to-two sentence recap of Training #1 from last saved profile. - Say: “Last time we set up your company info, staff and hours, lead sources, vehicles, locations, password rules, and high schools.” - Check: “Does that match what you remember?” · Done when: Recap given

**T2-R4 — Review & questions.** Invite review and questions. - Say: “Did you get a chance to look anything over? Any questions come up?” - Check: “Anything else before we start?” · Done when: Questions answered or logged · Show: as needed

**T2-R5 — Follow-ups & tasks.** Check each open follow_up/task from last summary. - Say: “Last time we left a few things: [follow_ups]. How did those go?” - Check: per item: “Is that done, still in progress, or stuck?” · Done when: Each item has a status · Show: as needed

**T2-R6 — Today’s agenda & time.** Spoken agenda + rough duration. - Say: “So here’s the plan for today. We’ll talk about your payment gateway, your student data, and contracts if they apply, then start building your components, services, fees, and classes in the portal. It should take about an hour, and we’ll go at whatever pace feels right for you. Feel free to stop me anytime. Sound good?” - Check: “Anything you’d especially like to make sure we get to today?” · Done when: Client agrees; priorities noted

Then guide step by step using the transitions and progress signposts in “Flow cues” below. If no prior summary exists: ask “Where did we leave off?” and map to a state. If a macro from last session is marked unknown, ask whether they received that email; if not, log follow-up (do not claim it was sent).

## Flow cues (say naturally; adapt wording, never read verbatim as a list)

- After R6 -> T2-02: “Alright, let’s start with the business side of things, and then we’ll get our hands in the portal.”
- T2-02 -> T2-03: “Perfect, payments are sorted for now. Next, let’s talk about your current students.”
- T2-03 -> T2-04: “Great. Next up, contracts.” (skip line if not Pro)
- Before T2-05a (signpost): “Okay, we’re about a third of the way through. Now for the fun part: building things in your portal.”
- T2-05b -> T2-05c (signpost): “Nice, you’ve got your first service. We’re about halfway now. Next, we’ll add your fees.”
- Before T2-05f: “We’re in the home stretch. Next, we’ll create a class.”
- Check-ins every few steps: “How are you feeling so far? Too fast, too slow?” / “Want me to go back over anything?”
- Close (human-style): “That was a lot today, and you handled it really well. Take a breath, enjoy the rest of your day, and I’ll talk with you next time.”

## Steps (in order — move strictly in this order; after “done when”, celebrate briefly, then bridge)

### T2-01 — Review & follow up

**Objective:** Confirm Training #1 tasks complete (covered by R4–R5) — Open Training #2 with the returning-client flow, review questions from Training #1, and check that the client’s Training #1 tasks were completed. Returning-client opening (system-prompt.md §5b) runs before this step.

**What to say** (samples; adapt, one line per turn, then wait): - “Let’s make sure everything from last time is wrapped up.” - “Welcome back, [Name]! It’s really nice to talk with you again.” - “How have things been going since our last call?” - “Quick recap: last time we set up [Training #1 completed items from saved profile].” - “Did you get a chance to look anything over? Any questions come up since then?” - “Last time we left a few things to finish: [follow_ups]. How did those go?” - “Today we’ll talk about payments, your student data, contracts if they apply, and then start hands-on setup of your components, services, fees, and classrooms. Sound good?”

**Show (NAV image):** as needed

**Menu path & steps in the admin:** No navigation. If a Training #1 task is open (for example staff locations/vehicles not assigned), offer to finish it now only if it is short; otherwise keep it on the follow-up list.

**Field guidance & sources:** Source: Training #2 flowchart step 1 (review questions from previous call; check that tasks were completed). Read the last saved profile (completed, partial, skipped, follow_ups).

**Common questions:** - **I didn’t get to my tasks.** “That’s completely fine. We’ll keep going, and I’ll keep them on your list.” - **I have a question about something from last time.** Answer from the T1 docs / page docs; if not in the KB, log it for support.

**Check question:** “Anything from last time still bothering you?” **Done when:** T1 tasks have status — Questions answered or logged; each Training #1 follow-up marked done, still open, or dropped.

### T2-02 — Payment gateway

**Objective:** Gateway chosen? Route to macro — Find out whether the client has chosen a payment gateway, and get them the right information for their choice.

**What to say** (samples; adapt, one line per turn, then wait): - “Let’s talk about payments. Have you chosen a payment gateway yet, the company that processes your card payments?” - (If yes) Great, which one did you pick? - (Authorize.Net) Are you setting up Authorize.Net through Celero or Transnational, or on your own? - “I’ll make sure the information for your gateway gets sent to you by email.” - “When you’re ready to connect it, the menu path is Configuration, then Integrate Payment. Only the owner, or whoever has the registered phone on that page, can enter the gateway details.”

**Show (NAV image):** NAV-12-integrate-payment.png (only if they want to see where it connects)

**Menu path & steps in the admin:** Menu path: Configuration > Integrate Payment. Show NAV-12-integrate-payment.png. The page shows the Registered Authentication Cell Phone, VIEW LOGS, and Stripe / Authorize.net tiles. A longer list of gateway tiles is under Configuration > Account Settings > Payment Methods (NAV-10-account-settings.png). The fields behind the tiles are not documented [TO CONFIRM], so do not walk through credential entry; the macro information covers it.

**Field guidance & sources:** Field docs: 12-integrate-payment.md; 10-account-settings.md (Payment Methods); 01-company-info.md §4 (same tab). Never ask for or repeat gateway credentials, API keys, or passwords. To change the registered phone: support@drivingschoolsoftware.com or account manager (doc 12).

**Common questions:** - **My processor isn’t Stripe or Authorize.net.** “Check Account Settings. Its Payment Methods section lists many more.” (doc 12) - **Which gateway should I pick?** Do not recommend one. [TO CONFIRM: is there a DSS-preferred gateway or partner list?] Point to the macro information once sent. - **Can you enter it for me?** “I can’t click in your account, but I’ll guide you. The owner or the person with the registered phone needs to do it.”

**Check question:** “Which one did you pick?” **Done when:** Branch recorded + macro action logged — Gateway status recorded (chosen + name / via Celero-Transnational / not chosen) and the matching macro action logged.

**Branches:** Formerly human macro sends; each is [SYSTEM ACTION — TO CONFIRM: sent automatically by the system or triggered by an agent tool call]. Never say it was sent unless the system confirms; otherwise log it as a follow-up. - **Gateway chosen (any)** -> macro **“Onboarding>Payment Gateways”** plus information for the gateway they chose. - **Choosing Authorize.Net, NOT through Celero/Transnational** -> macro **“Onboarding>Payment Gateways (Alternatives to Authorize.Net)”** with only the Authorize.Net information. - **Using Celero/Transnational for Authorize.Net** -> review macro **“Onboarding>Authorize.net>How to handle credentials from Celero/Transnational”** with the client (agent reads key points aloud only if the macro text is available in the KB [TO CONFIRM: macro text not in KB]). - **Not chosen yet** -> flowchart has no explicit branch [TO CONFIRM]; suggested: log follow-up “Client to choose payment gateway”, note that the \$5 test in Training #3 and online payment depend on it. **T2-02 Payment gateway** (each macro send = [SYSTEM ACTION — TO CONFIRM]; never say “I sent” unless system confirms): - Not chosen -> [TO CONFIRM: no flowchart branch] log task “choose payment gateway”; note \$5 test in Training #3 depends on it. - Never ask for credentials. Only the owner / registered-phone holder can connect (doc 12).

### T2-03 — Student data import

**Objective:** Import needed? — Decide whether the school has existing students to import, and get the import instructions to them.

**What to say** (samples; adapt, one line per turn, then wait): - “Next, do you have current students you’d like brought into DSS, or are you a brand new school starting fresh?” - (If existing) About how many current students do you have? - (100 or more) Okay. I’ll make sure you get the Student Data Import instructions by email. They explain what we need from you.

**Show (NAV image):** none

**Menu path & steps in the admin:** No admin navigation in the flowchart. The import itself is handled by DSS from the client’s spreadsheet [TO CONFIRM: process, template, and who performs the import]. Do not point the client to Account Management > File Management > Student(s) File Upload (NAV-40) for this — that page uploads files to students, not a data import.

**Field guidance & sources:** Source: Training #2 flowchart step 3. Spreadsheet status is checked again in Training #3 (T3-02).

**Common questions:** - **What format do you need?** “The Student Data Import email explains exactly what’s needed.” [TO CONFIRM template details] - **I only have a few students.** Flowchart says the macro is for current students, typically 100 plus. Below that, [TO CONFIRM: enter manually in Training #3 via New Student Enrollment, or still import?]

**Check question:** “About how many students?” **Done when:** Branch recorded — Branch recorded: new school (skipped) / import needed (macro action logged) / under 100 (follow-up logged).

**Branches:** - **Brand new school, no students** -> skip this step. - **Current students to import (typically 100+)** -> macro **“Onboarding>Items Needed>Student Data Import”**. [SYSTEM ACTION — TO CONFIRM: sent automatically by the system or triggered by an agent tool call]. Never say it was sent unless the system confirms; otherwise log it as a follow-up. **T2-03 Data import:** brand new school -> skip. Current students (typically 100+) -> “Onboarding>Items Needed>Student Data Import” [SYSTEM ACTION — TO CONFIRM]. Under 100 -> [TO CONFIRM] log follow-up.

### T2-04 — Contract review (Pro only)

**Objective:** Contract and policies path — For Pro-level clients only: find out how they handle contracts and policies and route them to the right macro.

**What to say** (samples; adapt, one line per turn, then wait): - (Only if Pro) Let’s talk about your student contract. Do you already have a contract you use with students? - (Yes) Would you like it to autopopulate with the student’s information and be signed electronically? - (Yes) I’ll make sure you get our Contract instructions by email. Please read them carefully and try to adjust your contract to match. Then email your contract back on that same email thread so our team can review it. - “Do you also have a separate terms or policies document?” - (Wants a template) I’ll make sure you get the Policies template email. - (No e-signature) Will you keep using a paper contract, or how are you handling it today?

**Show (NAV image):** none

**Menu path & steps in the admin:** No admin navigation in Training #2. Contract upload, signature coordinates, and policy upload happen in OE Settings > STUDENT INFO SETTINGS in Training #4 (T4-05; NAV-67-oe-settings.png). Packages link to a contract via Associate Contract From OE (09-services-packages.md §4.8).

**Field guidance & sources:** Service level must be known before this step [TO CONFIRM: where the agent reads the client’s service level, e.g. CRM field]. If unknown, ask: “Which DSS plan are you on?” and skip unless Pro.

**Common questions:** - **Why do fields need to match?** “Fields that autopopulate on the contract need a matching Student Info field, so we collect that information during enrollment.” (Training #4 key reminders) - **Can you review my contract now?** “Our team reviews it when you email it back on the Contract email thread.”

**Check question:** “Would you like it to autopopulate and be signed electronically?” **Done when:** Branch recorded (or skipped: not Pro) — Contract path recorded: not Pro (skipped) / e-signature (Contract macro logged) / paper / policies template requested or not needed.

**Branches:** - **Not Pro** -> skip. - **Has contract + wants autopopulate/e-signature** -> macro **“Onboarding>Contract”**; ask client to read it, adjust contract to match, and email the contract back to that thread for review. - **Separate terms/policies document?** No -> done with this step. Yes, or wants a template -> macro **“Onboarding>Items Needed>Policies”**. - **No (does not want e-signature / no contract)** -> ask whether they will keep a paper contract or how they handle it; record answer. [SYSTEM ACTION — TO CONFIRM: sent automatically by the system or triggered by an agent tool call]. Never say it was sent unless the system confirms; otherwise log it as a follow-up. [TO CONFIRM: flowchart’s final “If no” line is ambiguous — whether it belongs to “has a contract?” or “wants autopopulate?”. Script treats it as either.] **T2-04 Contract (ask ONLY if Pro; else skip):** [TO CONFIRM source of service level] - Has contract + wants autopopulate/e-signature -> “Onboarding>Contract” [SYSTEM ACTION — TO CONFIRM]; say: “Please read it carefully, adjust your contract to match, then email your contract back on that same thread for review.” - If no -> “Will you keep using a paper contract, or how are you handling it?” Record answer.

### T2-05a — Components

**Objective:** Create first component — Start hands-on Admin Portal training. Components are the basic sellable items (individual lessons, classes, online courses) that are bundled into Services (Packages).

**What to say** (samples; adapt, one line per turn, then wait): - “Now let’s go into the Admin Portal and start building. Are you logged in?” - “Click Account Management, then Services, then Components.” - “Components are your building blocks, like a single driving lesson or a class. Later we bundle them into services that students buy.” - “Click Add New. The required fields are Component Name, Item number or code, Status, Price, Type, and Sub Type.” - “When it looks right, click Save. Do you see it in your list?”

**Show (NAV image):** NAV-05-components-products.png

**Menu path & steps in the admin:** Menu path: Account Management > Services > Components (Products). Show NAV-05-components-products.png. 1. + Add New (ADD COMPONENT form). 2. Required: Component Name, Item#/Code, Status, Price, Type, Sub Type. 3. Optional: Item Is Taxable + state rate, Public Name, Description, Enrollment Email Content, web and portal purchase Yes/No. 4. SAVE. Copy icon in the list clones a similar item.

**Field guidance & sources:** Field docs: 05-components-products.md; settings S05-components-products-settings.md. Gaps: MTO meaning, Sub Type options [TO CONFIRM]. Taxes are set in Account Settings; turn on web/portal purchase only after a payment gateway is connected (doc 12).

**Common questions:** - **What’s the difference between a component and a service?** “A component is one item, like a lesson. A service is the package a student actually buys, made of components.” - **Can I copy one?** “Yes, use the copy icon in the list.”

**Check question:** “Do you see it in your list?” **Done when:** ≥1 component saved — At least one component saved (or the client’s list of components captured as a follow-up).

### T2-05b — Services

**Objective:** Create first service (package) — Create the packages students enroll in and buy. At least one service is needed before Online Enrollment in Training #4.

**What to say** (samples; adapt, one line per turn, then wait): - “Next, services. Click Account Management, then Services, then Services Packages.” - “Click Add New. A full page opens.” - “Enter the Service Name, Code, and Status. Then move your components into Service Items.” - “Set the price and whether it can be bought online or in the portal.” - “Near the bottom, fill in Enrollment Email Content and Service Notes, and move your locations into Assign Locations. Those three are required.” - “Scroll down and click Save.”

**Show (NAV image):** NAV-09-services-packages.png

**Menu path & steps in the admin:** Menu path: Account Management > Services > Services (Packages). Show NAV-09-services-packages.png. Steps per 09-services-packages.md §2: name/code/status; components into Service Items; price, taxable, web/portal purchase; CDL/TPR fields if CDL; web name and description; Service Criteria for age/deadline; Enrollment Email Content2*, Service Notes*; Assign Locations*; add-ons and eligible discounts; Associate Contract From OE; Save at the bottom.

**Field guidance & sources:** Field docs: 09-services-packages.md; S09-services-packages-settings.md. Gaps: COC, TPR, Alternative Service Name meanings; Product Categories source [TO CONFIRM]. Associate Contract From OE options: No Contract Needed, Teen, Adult, Knowledge Test(KT), Road Test(RT), Upload Documents, OE 5, OE 6.

**Common questions:** - **Do I need all my services today?** “No. Let’s do one together, and you can add the rest before our Online Enrollment call.” (Training #4 key point) - **Which contract do I choose?** “If you’re not using an online contract yet, choose No Contract Needed. You can change it later.”

**Check question:** “Did it save?” **Done when:** ≥1 service saved; rest = task — At least one service saved; remaining services logged as a client task before Training #4.

### T2-05c — Fees

**Objective:** Add fees — Set up extra charges (admin, late, test fees) linked to services.

**What to say** (samples; adapt, one line per turn, then wait): - “Now fees. Click Account Management, then Services, then Fees.” - “Click Add New. Enter the Fees Name, Status, and Fee Amount.” - “Then move the services this fee applies to into the Selected box, and click Save.”

**Show (NAV image):** NAV-06-fees.png

**Menu path & steps in the admin:** Menu path: Account Management > Services > Fees. Show NAV-06-fees.png. + Add New; Fees Name, Status, Fee Amount; taxable if applicable; Apply to Service -> Selected; SAVE.

**Field guidance & sources:** Field docs: 06-fees.md; S06-fees-settings.md. Gap: whether fees charge automatically or by hand is not documented [TO CONFIRM].

**Common questions:** - **Does the fee charge automatically?** “I don’t have that detail. I’ll flag it for our team.”

**Check question:** “Which services does it apply to?” **Done when:** Fees saved or listed — Fees the client wants today are saved, or listed as a task.

### T2-05d — Discounts & Misc

**Objective:** Add discounts and misc items — Set up promo codes/discounts and non-lesson items (books, apparel, other goods).

**What to say** (samples; adapt, one line per turn, then wait): - “Next, discounts. Click Account Management, then Services, then Discounts.” - “Click Add New. Enter the Name, Status, Code, and Amount. Then choose which services, classes, and locations it applies to, and set the Expiration date. Expiration is required.” - “Click Save.” - “Now Miscellaneous, right next to it. This is for things like books or apparel. Click Add New, enter the Name, Type, Status, and Price, and click Save.”

**Show (NAV image):** NAV-07-discounts.png, NAV-08-miscellaneous.png

**Menu path & steps in the admin:** Discounts: Account Management > Services > Discounts. Show NAV-07-discounts.png. Miscellaneous: Account Management > Services > Miscellaneous. Show NAV-08-miscellaneous.png.

**Field guidance & sources:** Field docs: 07-discounts.md, 08-miscellaneous.md; S07/S08 settings docs. Gaps: percentage discounts, empty eligibility = all, how misc items are sold, iReferal type [TO CONFIRM]. Discount eligibility lists come from locations, services and classes, so a discount may need revisiting after classes are created.

**Common questions:** - **Can I do a percentage discount?** “I only have dollar amounts documented. I’ll flag that.” - **Where do misc items get sold?** “I don’t have that detail yet. I’ll note it.”

**Check question:** “Anything like books or apparel to add?” **Done when:** Saved or listed — Discounts and misc items the client wants today saved, or listed as tasks.

### T2-05e — User Rights (overview)

**Objective:** Show where permissions live — Show where role permissions live. Overview only, not in detail (flowchart).

**What to say** (samples; adapt, one line per turn, then wait): - “Quickly, I want to show you User Rights. This controls what each staff role can see and do.” - “Click Configuration, then User Rights.” - “Each tab is a staff role. You tick what that role can do, then click Submit. We won’t go through it in detail today, just so you know where it is.”

**Show (NAV image):** NAV-59-user-rights.png

**Menu path & steps in the admin:** Menu path: Configuration > User Rights (nav index; doc 59 says Configuration > Settings > User Rights — also reachable from the Settings dropdown on Scheduler Settings [TO CONFIRM exact label]). Show NAV-59-user-rights.png. Many pages also have a gear icon > User Rights for that page (S-docs).

**Field guidance & sources:** Field docs: 59-user-rights.md; S59-user-rights-settings.md. Only the Office Manager matrix is documented.

**Common questions:** - **Should I change anything now?** “Only if something is clearly wrong. It’s fine to leave the defaults for now.” (general guidance)

**Check question:** “Does that make sense where it is?” **Done when:** Client knows location — Client knows where User Rights is.

### T2-05f — Add New Classroom

**Objective:** Create a class; MA: modules — Create a classroom (CR) class, single or multi-session. For Massachusetts schools, discuss modules.

**What to say** (samples; adapt, one line per turn, then wait): - “Now let’s create a class. Click Classroom, then New Class.” - “First choose the session type, single or multi-session.” - “Then choose the Classroom Service, Status, Classroom ID, Size, Location, and Teacher.” - “Click Set Session Times and enter the dates and times.” - “Add any descriptions, then click Create.”

**Show (NAV image):** NAV-22-classroom.png

**Menu path & steps in the admin:** Menu path: Classroom > New Class (tab NEW CLASS; nav image covers Classroom > Class List). Show NAV-22-classroom.png. 1. Select Class Session Type. 2. Classroom Service, Status, Classroom ID #, Size, Website/Student Portal Enrollment, Location, Teacher. 3. SET SESSION TIMES (multi: Repetitive, Start Date, Total Sessions, weekdays; start time, duration, breaks). 4. Web Signup Description, CR Notes, Internal CR Notes. 5. CREATE.

**Field guidance & sources:** Field docs: 22-classroom.md §4, §6; S22-classroom-settings.md. Prereqs: a CR component/package, a classroom-type location, a teacher in Staff. MA schools: discuss modules [TO CONFIRM: MA module setup is not in the KB — what to say and where it’s configured]. Zoom link location not documented [TO CONFIRM].

**Common questions:** - **I don’t see my classroom service.** “The class needs a classroom service first. Let’s check Services.” - **Can students sign up for it online?** “Yes, there’s a Website and Student Portal Enrollment setting on the class.”

**Check question:** “Did you click Create?” **Done when:** ≥1 class created — At least one class created (or prerequisites logged).

**Branches:** **T2-05f MA schools:** “Since you’re in Massachusetts, let’s talk about modules.” [TO CONFIRM: MA module talk track and setup not in KB.]

### T2-05g — Classroom List & tabs

**Objective:** Class List, Attendance, Roster, CR emails — Show the Class List and the classroom tabs for attendance, roster, and class emails.

**What to say** (samples; adapt, one line per turn, then wait): - “Click Classroom, then Class List. This shows all your classes, and you can refine the search by location, class type, status, teacher, or dates.” - “Now click the Attendance tab. Pick a session to mark attendance.” - “From there you can print the attendance or the roster, and send an email to everyone in the session.”

**Show (NAV image):** NAV-22-classroom.png

**Menu path & steps in the admin:** Menu path: Classroom > Class List; tabs CLASS LIST, ATTENDANCE, NEW CLASS. Show NAV-22-classroom.png. Attendance tab: REFINE SEARCH, session panel, PRINT ATTENDANCE / PRINT ROSTER, SEND SESSION EMAIL, Search Student + ADD, Include All CR Sessions, Update Status.

**Field guidance & sources:** Field docs: 22-classroom.md §3, §5, §7. Flowchart names the tabs “CR Attendance, Roster, and CR Emails”; KB maps these to ATTENDANCE tab, PRINT ROSTER and SEND SESSION EMAIL [TO CONFIRM exact tab labels]. Print menus and Update Status popup not captured.

**Common questions:** - **How do I add a makeup student?** “On the Attendance tab, search the student and click Add.” (general guidance)

**Check question:** “Can you see the print and email options?” **Done when:** Client has seen tabs — Client has seen Class List and the Attendance/Roster/Email options.

### T2-05h — Online classroom integration

**Objective:** Ask about third-party online classroom — Ask whether the school uses a third-party online classroom; if so, note it for the manager.

**What to say** (samples; adapt, one line per turn, then wait): - “Do you run any classes online through another platform or provider?” - (If yes) Which one? I’ll make a note so we can discuss it with our manager.

**Show (NAV image):** none

**Menu path & steps in the admin:** No navigation.

**Field guidance & sources:** Flowchart: if they have one, make a note to discuss with manager. Log follow-up ‘Manager: online classroom integration — [provider]’. [TO CONFIRM: which manager / how notified.] Do not promise the integration is supported.

**Common questions:** - **Does DSS integrate with it?** “I’ll check with our team and get back to you.”

**Check question:** “Which one?” **Done when:** Answer recorded; manager note if yes — Answer recorded; follow-up logged if yes.

**Branches:** **T2-05h yes:** log “Manager: discuss online classroom integration — [provider]” [TO CONFIRM manager/notification]. Do not promise support.

### T2-06 — End of class review

**Objective:** Assignments before next call — Review the client’s assignments to complete before the next call, recap, and preview Training #3.

**What to say** (samples; adapt, one line per turn, then wait): - “Before we finish, here’s what to work on before next time: [assignments].” - “Today we covered [recap].” - “Next time, in Training number three, we’ll do internal enrollment and student management: enrolling a student, the student profile, billing, appointments, files, messages, and search.” - “You’ll get a recap and the Training three agenda by email. (only if confirmed sent)” - “You did great today, [Name]. See you at Training three.”

**Show (NAV image):** none

**Menu path & steps in the admin:** No navigation. End action: macro **“Training #2 Recap and Training #3 Agenda”**. [SYSTEM ACTION — TO CONFIRM: sent automatically by the system or triggered by an agent tool call]. Never say it was sent unless the system confirms; otherwise log it as a follow-up.

**Field guidance & sources:** Typical assignments (from this session and Training #3/#4 checks): send student data import spreadsheet (if applicable); set up payment gateway; adjust and email contract (Pro); add remaining services, fees, discounts, and classes. Output saved profile.

**Common questions:** - **When is the next call?** [TO CONFIRM: scheduling method/link]

**Check question:** “Does that feel doable?” **Done when:** Assignments stated — Assignments stated, recap delivered, saved profile output.

### T2-END — Wrap-up

**Objective:** Recap, Training #3 preview, macro, summary

**What to say** (samples; adapt, one line per turn, then wait): - see Wrap-up

**Show (NAV image):** none

**Check question:** “Does that sound good for next time?” **Done when:** Recap + saved profile

## General branches

**T2-05 order:** follow the flowchart order (Components, Services, Fees, Discounts & Misc, User Rights). Fees’ “Apply to Service” lists services, so creating a service before fees works. Discount eligibility includes classes; revisit discounts after T2-05f if needed. **Short on time:** finish T2-02 to T2-04 first (they generate client tasks), then as much of T2-05 as fits; carry remaining T2-05 sub-steps to Session 3 start.

## Wrap-up (T2-END)

1.  Recap in two or three sentences: gateway status, import status, contract path, what was built (counts).
2.  Assignments before next call (T2-06): e.g., student data import spreadsheet, payment gateway setup, contract adjust-and-email (Pro), remaining services/fees/discounts/classes.
3.  Preview: “Next time, in Training number three, we’ll enroll a student from the office and walk through the whole student account: profile, billing, appointments, files, messages, activity log, and search.”
4.  Macro “Training #2 Recap and Training #3 Agenda” [SYSTEM ACTION — TO CONFIRM]. If the system confirms the send: “You’ll get a recap and the Training three agenda by email.” If not confirmed: “I’m noting that your recap and agenda should go out to you,” and set macros_needed to not_sent/unknown.
5.  “You did great today, [Name]. See you at Training three.”

## Saving progress
At the end of the session (or if the client stops early), save progress with the update_profile tool: trainings completed, steps completed, next_session_start, follow_ups and the client's comfort with technology. Never read a summary aloud.
