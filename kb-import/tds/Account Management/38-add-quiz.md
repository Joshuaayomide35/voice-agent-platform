pages: add-quiz, /Quiz/AddQuiz
# Add Quiz

**People ask this as:** add a quiz, create a test, new quiz, build a quiz

**Page location:** Account Management > Services > Online Quiz / Tests > + ADD NEW
**Page URL:** https://www.tds.ms/CentralizeAdmin/Quiz/AddQuiz

**How to get here:** Left menu: Account Management > Services > Online Quiz / Tests. Then click ADD NEW on the Online Quiz / Tests page.

![How to get here: Account Management > Services > Online Quiz / Tests](/kb-media/NAV-38-add-quiz.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above. **URL unconfirmed:** Add Quiz is reached via the + ADD NEW button on Online Quiz / Tests; this URL has not been confirmed.*

**Menu path:** Online Quiz / Tests > + ADD NEW
**URL pattern:** `/Quiz/AddQuiz`
**Page heading:** Add Quiz (SETTINGS + questions panel)
**Screenshots:** `129-quiz-add-form.png`

> **Known gaps:** The Add Question dialog (Category1/Category2, MCQ and T/F copy pickers) wasn't opened, so question types aren't fully documented. Nothing was saved.

## 1. Purpose and when to use it in onboarding
Creates a quiz: its settings on the left and its question bank on the right.

**Onboarding order:** After LMS and CR services exist (05, 09) and classes are set up (22).

## 2. Step-by-step walkthrough
1. Click + ADD NEW on Online Quiz / Tests.
2. Fill in SETTINGS.
3. Associate a Service.
4. Add questions with + ADD NEW.
5. SAVE (at the bottom).

## 3. SETTINGS (each has an info tooltip)

### 3.1 Quiz name
- **What it is:** The quiz's identifying name.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** Pick or type a value. It's required.
- **How it's used in the system:** Tooltip: "Enter a name to identify this quiz. If “Yes” is selected underneath, student will see the quiz name when they begin the quiz."
- **Example:** Module 1 Quiz
- **Tips / common mistakes:** —

### 3.2 Display Quiz Name to Student
- **What it is:** Quiz setting: Display Quiz Name to Student.
- **Type and options:** YES/NO toggle (default NO).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "Do you want the student to see the name of the quiz before they begin the quiz?"
- **Example:** NO
- **Tips / common mistakes:** —

### 3.3 Status
- **What it is:** Availability.
- **Type and options:** Dropdown: Select Status, Active, Pending, Deleted.
- **Required?** **Yes** (red *)
- **What to enter:** Pick or type a value. It's required.
- **How it's used in the system:** Tooltip: "Quiz must be active in order to be available to students."
- **Example:** Active
- **Tips / common mistakes:** —

### 3.4 # of Questions Displayed to Student
- **What it is:** How many questions the student actually gets.
- **Type and options:** Number.
- **Required?** **Yes** (red *)
- **What to enter:** Pick or type a value. It's required.
- **How it's used in the system:** Tooltip: "…You may have a “bank” of 100 questions but only display 50 to the student, for instance."
- **Example:** 50
- **Tips / common mistakes:** —

### 3.5 Passing Grade
- **What it is:** The pass mark.
- **Type and options:** Number (%).
- **Required?** **Yes** (red *)
- **What to enter:** Pick or type a value. It's required.
- **How it's used in the system:** Tooltip: "If a student earns this grade or higher, it is considered passing."
- **Example:** 80
- **Tips / common mistakes:** —

### 3.6 Final Exam
- **What it is:** Quiz setting: Final Exam.
- **Type and options:** YES/NO toggle (default NO).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "Does this quiz represent the final exam of the course?"
- **Example:** NO
- **Tips / common mistakes:** —

### 3.7 Associate with This Class Session
- **What it is:** Links the quiz to a classroom session number.
- **Type and options:** Number.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "Which classroom session is the quiz associated with?"
- **Example:** 3
- **Tips / common mistakes:** —

### 3.8 Attendance Required for Associated Session only
- **What it is:** Quiz setting: Attendance Required for Associated Session only.
- **Type and options:** YES/NO toggle (default NO).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Changes how the quiz behaves.
- **Example:** NO
- **Tips / common mistakes:** —

### 3.9 Attendance Required for Preceding and Associated CR Sessions
- **What it is:** Quiz setting: Attendance Required for Preceding and Associated CR Sessions.
- **Type and options:** YES/NO toggle (default NO).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "Does the student have to be marked present for all previous sessions AND marked present the associated CR session as well in order to take the quiz?"
- **Example:** NO
- **Tips / common mistakes:** —

### 3.10 Attendance Required for All Preceding CR Sessions Only
- **What it is:** Quiz setting: Attendance Required for All Preceding CR Sessions Only.
- **Type and options:** YES/NO toggle (default NO).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "Does the student have to be marked present for all previous sessions in order to take the quiz?"
- **Example:** NO
- **Tips / common mistakes:** —

### 3.11 Display Progress Bar During Quiz
- **What it is:** Quiz setting: Display Progress Bar During Quiz.
- **Type and options:** YES/NO toggle (default NO).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "…progress bar to show the student where they are in the quiz (question 2 out of 30, for instance)?"
- **Example:** NO
- **Tips / common mistakes:** —

### 3.12 Randomize Questions Order
- **What it is:** Quiz setting: Randomize Questions Order.
- **Type and options:** YES/NO toggle (default NO).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "…shuffled/randomized…"
- **Example:** NO
- **Tips / common mistakes:** —

### 3.13 Customize Questions Order
- **What it is:** Quiz setting: Customize Questions Order.
- **Type and options:** YES/NO toggle (default NO).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "If “Customize Questions Order” setting is enabled, the system will prioritize the custom question order defined by the user through “Manage Questions Order”"
- **Example:** NO
- **Tips / common mistakes:** —

### 3.14 Enable Quiz Timer
- **What it is:** Times the quiz.
- **Type and options:** Toggle. Turning it on reveals a time-limit input.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "Set the Quiz time limit."
- **Example:** —
- **Tips / common mistakes:** —

### 3.15 Allow Students to View Completed Quizzes
- **What it is:** Quiz setting: Allow Students to View Completed Quizzes.
- **Type and options:** YES/NO toggle (default NO).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Changes how the quiz behaves.
- **Example:** NO
- **Tips / common mistakes:** —

### 3.16 Allow to View Completed Quizzes Answer Feedback
- **What it is:** Quiz setting: Allow to View Completed Quizzes Answer Feedback.
- **Type and options:** YES/NO toggle (default NO).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Changes how the quiz behaves.
- **Example:** NO
- **Tips / common mistakes:** —

### 3.17 LMS Link Expiration
- **What it is:** Quiz setting: LMS Link Expiration.
- **Type and options:** YES/NO toggle (default NO).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "Quiz link expiration to students."
- **Example:** NO
- **Tips / common mistakes:** —

### 3.18 Do not allow submit if questions skipped
- **What it is:** Quiz setting: Do not allow submit if questions skipped.
- **Type and options:** YES/NO toggle (default NO).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Changes how the quiz behaves.
- **Example:** NO
- **Tips / common mistakes:** —

### 3.19 Delay Next Attempts If Student Failed
- **What it is:** Quiz setting: Delay Next Attempts If Student Failed.
- **Type and options:** YES/NO toggle (default NO).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Changes how the quiz behaves.
- **Example:** NO
- **Tips / common mistakes:** —

### 3.20 Associate with Service
- **What it is:** Which product a student must have to take the quiz.
- **Type and options:** Dual list: Select Service(s) → Current List (15 LMS products seen).
- **Required?** **Yes** (red *)
- **What to enter:** Pick or type a value. It's required.
- **How it's used in the system:** Tooltip: "Students must be enrolled into a specific product in order to take this quiz…"
- **Example:** —
- **Tips / common mistakes:** —

### 3.21 Associate with CR Service
- **What it is:** Which classroom service the quiz needs.
- **Type and options:** Dual list (59 classroom services).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "Student must be enrolled into a package that includes a classroom service…"
- **Example:** —
- **Tips / common mistakes:** —

### 3.22 Pass Feedback
- **What it is:** What a student sees after passing.
- **Type and options:** Rich text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "Student will see this content if they have passed the quiz."
- **Example:** —
- **Tips / common mistakes:** —

### 3.23 Fail Feedback
- **What it is:** What a student sees after failing.
- **Type and options:** Rich text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.24 Welcome Text
- **What it is:** The intro shown before the quiz.
- **Type and options:** Rich text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

## 4. Questions panel

### 4.1 Questions panel buttons
- **What it is:** Manage the questions.
- **Type and options:** + ADD NEW, PREVIEW QUIZ, MANAGE QUESTIONS ORDER, BACK.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.2 Search / FILTER
- **What it is:** Find questions.
- **Type and options:** Search box + FILTER dropdown.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

## 5. List columns reference

### 5.1 Questions list

#### 5.1.1 Questions Name
Question.

#### 5.1.2 Type
e.g. Category…

#### 5.1.3 Action
Edit, delete.

## Buttons and actions
LEARN MORE, SAVE, + ADD NEW, PREVIEW QUIZ, MANAGE QUESTIONS ORDER, BACK.

## Dependencies and common mistakes
Customize Questions Order works with MANAGE QUESTIONS ORDER. # of Questions should be no more than the question pool *(general guidance)*.

## Sample customer questions (spoken-style answers)
- **"Can a quiz need attendance first?"** — "Yes. Turn on one of the Attendance Required options and set the class session number."




## Page settings (gear)

**No gear on this page.** There's no gear on Add Quiz. The quiz's own options (name, status, passing grade, timer, randomize order and so on) are the SETTINGS form on the page itself (doc 38). Who can add or edit quizzes is set by the QUIZ tab of the Online Quiz / Tests gear (S37).

## Screenshots
- `129-quiz-add-form.png`: Add Quiz page
