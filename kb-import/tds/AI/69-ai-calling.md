pages: ai-calling
# AI — AI Calling

**People ask this as:** AI calling, AI phone agent, voice assistant, automated calls

**Page location:** AI > AI Calling
**Page URL:** https://www.tds.ms/CentralizeAdmin/AICalling

**How to get here:** Left menu: AI > AI Calling.

![How to get here: AI > AI Calling](/kb-media/NAV-69-ai-calling.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** AI > AI Calling
**URL pattern:** `(AI Calling page)`
**Page heading:** AI Calling (tabs Assistants, Knowledge Base, Settings)
**Screenshots:** `151-ai-calling-assistants.png`, `152-ai-calling-knowledge-base.png`, `153-ai-calling-settings.png`, `154-ai-calling-assistant-modal.png`

> **Known gaps:** The blank Add Assistant form wasn't opened separately. The Knowledge Base tab was empty (no controls). The history popups weren't opened. Phone numbers and call flows aren't documented. Nothing was saved.

## 1. Purpose and when to use it in onboarding
Configures the school's AI voice assistants (voice, pacing, interruptions, silence handling) and what student data they can use on calls.

**Onboarding order:** After student data and enrollment are working (14–19) *(general guidance)*.

## 2. Step-by-step walkthrough
1. Assistants: edit or add an assistant, then SAVE.
2. Settings: choose the data the assistant can use and the transcript emails, then SAVE.

## 3. Add/Update Assistant modal

### 3.1 Voice
- **What it is:** The **Voice** setting on this page.
- **Type and options:** Select (329 options, e.g. Iris, Cleo, Willa, Daniel, Leo, Adam, Ashley…).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "options for the assistant's voice."
- **Example:** —
- **Tips / common mistakes:** —

### 3.2 Voice Speed
- **What it is:** The **Voice Speed** setting on this page.
- **Type and options:** Select: 0.5, 1, 1.5, 2.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Range 0.5–2, default 1.
- **Example:** 1
- **Tips / common mistakes:** —

### 3.3 Volume
- **What it is:** The **Volume** setting on this page.
- **Type and options:** Select: 0, 0.5, 1, 1.5, 2.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Range 0–2, default 1.
- **Example:** —
- **Tips / common mistakes:** —

### 3.4 Responsiveness
- **What it is:** The **Responsiveness** setting on this page.
- **Type and options:** Select 0–1 (step 0.1).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Lower = waits longer before replying. Default 1.
- **Example:** —
- **Tips / common mistakes:** —

### 3.5 Interruption Sensitivity
- **What it is:** The **Interruption Sensitivity** setting on this page.
- **Type and options:** Select 0–1 (0.05 steps).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Lower = harder for the caller to interrupt. 0 = never interrupted. Default 1.
- **Example:** —
- **Tips / common mistakes:** —

### 3.6 Enable Backchannel
- **What it is:** The **Enable Backchannel** setting on this page.
- **Type and options:** Radio Yes/No.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** The agent says "yeah/uh-huh" while listening.
- **Example:** —
- **Tips / common mistakes:** —

### 3.7 Backchannel Frequency
- **What it is:** The **Backchannel Frequency** setting on this page.
- **Type and options:** Select 0–1 (step 0.1).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Only applies when backchannel is on. Default 0.8.
- **Example:** —
- **Tips / common mistakes:** —

### 3.8 Backchannel Words
- **What it is:** The **Backchannel Words** setting on this page.
- **Type and options:** Repeating text inputs with + / –.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** Certainly!, yeah
- **Tips / common mistakes:** —

### 3.9 Reminder Trigger (Seconds)
- **What it is:** The **Reminder Trigger (Seconds)** setting on this page.
- **Type and options:** Number.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** How long a silence lasts before a reminder. Default 10 s.
- **Example:** 5
- **Tips / common mistakes:** —

### 3.10 Reminder Max Count
- **What it is:** The **Reminder Max Count** setting on this page.
- **Type and options:** Number.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Default 1. 0 turns reminders off.
- **Example:** 2
- **Tips / common mistakes:** —

### 3.11 End Call After Silence (Seconds)
- **What it is:** The **End Call After Silence (Seconds)** setting on this page.
- **Type and options:** Number.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Minimum 10 s, default 600.
- **Example:** 25
- **Tips / common mistakes:** —

### 3.12 Max Call Duration (seconds)
- **What it is:** The **Max Call Duration (seconds)** setting on this page.
- **Type and options:** Number.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Minimum 1 min, maximum 2 h, default 1 h.
- **Example:** 3600
- **Tips / common mistakes:** —

**Buttons:** SAVE, CLOSE.

## 4. Settings tab

### 4.1 Account Summary Info
- **What it is:** Which student fields the AI can use on calls *(general guidance)*.
- **Type and options:** Checkbox → dual list (125 student profile fields).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.2 Billing Info / Student Balance / Enrollment Info (+ Include Price)
- **What it is:** The **Billing Info / Student Balance / Enrollment Info (+ Include Price)** setting on this page.
- **Type and options:** Checkboxes.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.3 In-Car Lessons / Road Test / Classroom Sessions
- **What it is:** The **In-Car Lessons / Road Test / Classroom Sessions** setting on this page.
- **Type and options:** Checkboxes.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.4 Uploaded Documents
- **What it is:** The **Uploaded Documents** setting on this page.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.5 Send Transcript
- **What it is:** The **Send Transcript** setting on this page.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** "Send Transcript enables calling transcript emails to office email and additional emails added above"
- **Example:** —
- **Tips / common mistakes:** —

### 4.6 Additional Email
- **What it is:** The **Additional Email** setting on this page.
- **Type and options:** Text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

**Button:** SAVE.

## 5. List columns reference

### 5.1 Assistants

#### 5.1.1 Name
e.g. Core-Existing, Core-Sales.

#### 5.1.2 Voice
e.g. Chloe, Anna.

#### 5.1.3 Action
Edit, delete ("Click to delete Assistant"), history.

## Dependencies and common mistakes
No special dependencies were recorded in the notes.

## Sample customer questions (spoken-style answers)
- **"Can the AI tell callers their balance?"** — "Only if you allow it. In AI Calling Settings, tick Student Balance."
- **"Can I get call transcripts?"** — "Yes. Tick Send Transcript, and add any extra email addresses."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** change the page-specific options listed in the S doc.
- **User Rights:** User Rights controls which staff types can act here (values not captured) on this page.

Full details, option by option: **S69-ai-calling-settings**.

## Screenshots
- `151-ai-calling-assistants.png`: Assistants
- `152-ai-calling-knowledge-base.png`: Knowledge Base (empty)
- `153-ai-calling-settings.png`: Settings
- `154-ai-calling-assistant-modal.png`: Add/Update Assistant
