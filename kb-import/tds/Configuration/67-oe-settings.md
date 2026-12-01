pages: oe, /OESettings/OEPages
# Portal Settings — OE Settings (Online Enrollment)

**People ask this as:** online enrollment, OE settings, online registration, web sign up, checkout settings

**Page location:** Configuration > Portal Settings > OE Settings
**Page URL:** https://www.tds.ms/CentralizeAdmin/OESettings/OEPages

**How to get here:** Left menu: Configuration > Portal Settings > OE Settings. OE Settings is below Admin Settings and Staff Mobile Settings (scroll down).

![How to get here: Configuration > Portal Settings > OE Settings](/kb-media/NAV-67-oe-settings.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Configuration > Portal Settings > OE Settings
**URL pattern:** `/OESettings/OEPages`
**Page heading:** OE Settings (tabs GENERAL, PACKAGE, STUDENT INFO DATA, STUDENT INFO SETTINGS, RECEIPT, LOCATION SEARCH)
**Screenshots:** `143-oe-settings-empty.png`, `144-oe-adult-general.png`, `146-oe-adult-student-info-data.png`, `148-oe-adult-receipt.png`

> **Known gaps:** Only the **Adult** page was captured (Teen, KT, RT, and OE 6 weren't). Screenshots 145 (PACKAGE), 147 (STUDENT INFO SETTINGS), and 149 (LOCATION SEARCH) are unreadable thumbnails, so those tabs are documented from the notes only. The exact select options weren't captured. Nothing was submitted.

## 1. Purpose and when to use it in onboarding
Configures the public online-enrollment pages for each student type: duplicate checks, theme, packages shown, form fields, messages, receipt, and location search.

**Onboarding order:** After Packages (09) with web purchase, Locations (02), and the payment gateway (12). Do it before you publish online enrollment.

## 2. Step-by-step walkthrough
1. Pick a page in SELECT OE PAGE.
2. Work through each tab.
3. SUBMIT on each tab.

## 3. GENERAL tab

### 3.1 SELECT OE PAGE
- **What it is:** Which online-enrollment page you're configuring.
- **Type and options:** Dropdown: Select OE Page, Teen, Adult, Knowledge Test(KT), Road Test(RT), OE 6 (a native select in an iframe; choose it with the keyboard).
- **Required?** **Yes** (red *)
- **What to enter:** Pick or type a value. It's required.
- **How it's used in the system:** Nothing shows until you pick a page.
- **Example:** Adult
- **Tips / common mistakes:** —

### 3.2 Settings for student duplicate check
- **What it is:** The **Settings for student duplicate check** setting on this page.
- **Type and options:** Grid of field checkboxes (103 items, paged).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Tooltip: "The more fields selected here, the LESS strict the duplicate check will be. The 2nd student must perfectly match all fields selected in order to be rejected as a duplicate."
- **Example:** —
- **Tips / common mistakes:** —

### 3.3 Theme
- **What it is:** The **Theme** setting on this page.
- **Type and options:** Select (BLUE seen).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** "Save change and refresh the online enrollment page to view the appearance of the different themes."
- **Example:** —
- **Tips / common mistakes:** —

### 3.4 Back to school website url
- **What it is:** The **Back to school website url** setting on this page.
- **Type and options:** Text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** https://www.myschool.com
- **Tips / common mistakes:** —

### 3.5 Company logo
- **What it is:** The **Company logo** setting on this page.
- **Type and options:** Image. "To change logo, email Support."
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.6 Analytics codes
- **What it is:** The **Analytics codes** setting on this page.
- **Type and options:** Display: "To add a Google tag (gtag.js) code, email Support."
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.7 Live chat code / Body text script
- **What it is:** The **Live chat code / Body text script** setting on this page.
- **Type and options:** "To add additional tags, email Support."
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.8 Translation script
- **What it is:** The **Translation script** setting on this page.
- **Type and options:** "To add language translation widget, email the script from Admin Portal>Communication>Website Content>Widget to Support." (doc 35)
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.9 Zip/Postal code
- **What it is:** The **Zip/Postal code** setting on this page.
- **Type and options:** Select (US). "Select appropriate country."
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.10 Auto location assignment
- **What it is:** The **Auto location assignment** setting on this page.
- **Type and options:** Select (CLASS LOCATION seen).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.11 Default State
- **What it is:** The **Default State** setting on this page.
- **Type and options:** Select (SELECT STATE).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.12 Select API
- **What it is:** The LMS/partner API for online courses *(general guidance)*.
- **Type and options:** Dual list: IGD, IEC, Somastream, Pro-Tread, Trubicars, TalentLMS, Local Driving Cali → Selected API.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.13 BaseURL / Auth Token / Client Id
- **What it is:** The selected API's credentials.
- **Type and options:** Text boxes.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** Never read these aloud.

**Button:** SUBMIT.

## 4. PACKAGE tab

### 4.1 Search location / Location list
- **What it is:** Which locations' packages appear.
- **Type and options:** Search + checkbox list (about 92 locations).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.2 Filter By
- **What it is:** The **Filter By** setting on this page.
- **Type and options:** Checkboxes Road Test / Knowledge Test.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.3 Tab name
- **What it is:** The **Tab name** setting on this page.
- **Type and options:** Text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.4 Header text
- **What it is:** The **Header text** setting on this page.
- **Type and options:** Rich text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.5 Package sorting
- **What it is:** The **Package sorting** setting on this page.
- **Type and options:** Select.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.6 Font colour for price / web name column
- **What it is:** The **Font colour for price / web name column** setting on this page.
- **Type and options:** Colour.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.7 Width settings for package grid columns
- **What it is:** The **Width settings for package grid columns** setting on this page.
- **Type and options:** Inputs.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.8 Show/hide and behaviour options
- **What it is:** The **Show/hide and behaviour options** setting on this page.
- **Type and options:** Checkboxes/radios: Show Mobile view, Show Available Classes Button Text, Class selection age restriction, Minimum Age for Class, Class selection start age, Show in session calendar, Allow OE activation up to hours before start time, Show location dropdown, Show Permit Issue Date Filter, Permit field for Classroom, Show date range filter, Bypass Classroom Selection, Show Full Classes, Package amount with tax breakdown (Canadian builds), Only consider service price, Tax Text (Canadian builds), Additional products, Force student to purchase auto selected add-on products, Minimum study spot threshold, Sold By, All-in Classroom Location Setting (Main Package / Add-On Package Locations), Add-On Pickup Location Search, Eligible Locations to Show (All Active Locations / OE Locations Only).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.9 No-package / no-classroom messages
- **What it is:** The **No-package / no-classroom messages** setting on this page.
- **Type and options:** Rich text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.10 Package and Class selection grid columns
- **What it is:** The **Package and Class selection grid columns** setting on this page.
- **Type and options:** Drag lists (Name, Select, Description / Class Name, Session Dates, Start Date, End Date, Location, Session Details, Seat Open…).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 4.11 Add-on Package/Product Default Settings
- **What it is:** The **Add-on Package/Product Default Settings** setting on this page.
- **Type and options:** Table: package → default product.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

**Button:** SUBMIT.

## 5. STUDENT INFO DATA tab

### 5.1 Enrollment-form fields
- **What it is:** Controls the online form's fields.
- **Type and options:** Two-column list of every field (names, address, phone, email, emergency contact, DOB, permit/license, Gender, Pronouns, Wear Glasses, Medical Conditions, Terms link, custom fields) with icon toggles (field type, edit, required, visible).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** It's the online equivalent of the enrollment forms (doc 14).
- **Example:** —
- **Tips / common mistakes:** —

**Button:** SUBMIT.

## 6. STUDENT INFO SETTINGS tab

### 6.1 Tab name / Header text
- **What it is:** The **Tab name / Header text** setting on this page.
- **Type and options:** Text / rich text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.2 Password Confirmation message
- **What it is:** The **Password Confirmation message** setting on this page.
- **Type and options:** Text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.3 Pay now / Pay later texts and button texts
- **What it is:** The **Pay now / Pay later texts and button texts** setting on this page.
- **Type and options:** Text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.4 Referral/Coupon Code text
- **What it is:** The **Referral/Coupon Code text** setting on this page.
- **Type and options:** Text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Relates to Discounts (07) and IRefer (68) *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.5 Pay now instructions / Pay later message / Duplicate record message
- **What it is:** The **Pay now instructions / Pay later message / Duplicate record message** setting on this page.
- **Type and options:** Text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.6 Secondary field popup titles and colour
- **What it is:** The **Secondary field popup titles and colour** setting on this page.
- **Type and options:** Text/colour.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.7 Text upload term link / Upload terms file
- **What it is:** The **Text upload term link / Upload terms file** setting on this page.
- **Type and options:** Text / PDF ("…not greater than 10MB").
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 6.8 Message blocks
- **What it is:** The **Message blocks** setting on this page.
- **Type and options:** Classroom messages, Additional product messages, Email text/student info messages, SMS invite messages, Registration email settings, Auto activation email settings, Additional email/SMS settings (each with To: Student/Parent/Office/Instructor checkboxes and Additional Email).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

**Button:** SUBMIT.

## 7. RECEIPT tab

### 7.1 Header text / Footer text
- **What it is:** The **Header text / Footer text** setting on this page.
- **Type and options:** Rich text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.2 Analytics codes (OE page)
- **What it is:** The **Analytics codes (OE page)** setting on this page.
- **Type and options:** Text. "Please use the place holder [TotalAmount] to replace the total amount in the analytic code."
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.3 Translation Script
- **What it is:** The **Translation Script** setting on this page.
- **Type and options:** Text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.4 SMS invitation popup content
- **What it is:** The **SMS invitation popup content** setting on this page.
- **Type and options:** Rich text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.5 Receipt display checkboxes
- **What it is:** The **Receipt display checkboxes** setting on this page.
- **Type and options:** Show SMS invitation popup, Show student info, Show student details, Show billing info, Show payment info, Package amount with tax breakdown (Canadian builds).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.6 Manage Receipt Page Classroom Info
- **What it is:** The **Manage Receipt Page Classroom Info** setting on this page.
- **Type and options:** Display Class Number / Start Date / Start Time / End Time / Location.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.7 Redirect to URL
- **What it is:** The **Redirect to URL** setting on this page.
- **Type and options:** Textarea.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.8 Redirect to Url parameters
- **What it is:** The **Redirect to Url parameters** setting on this page.
- **Type and options:** Dual list (AmountBalance, AmountDue, AmountPaid, AppointmentDate, … BillingCardNumber…).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.9 Show Contract Number
- **What it is:** The **Show Contract Number** setting on this page.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 7.10 Show School Representative Signature
- **What it is:** The **Show School Representative Signature** setting on this page.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** "Signature of selected staff will be shown on the reciept page."
- **Example:** —
- **Tips / common mistakes:** —

**Button:** SUBMIT.

## 8. LOCATION SEARCH tab ("OPEN LOCATION SEARCH")

### 8.1 Header text
- **What it is:** The **Header text** setting on this page.
- **Type and options:** Rich text.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.2 Search Location By
- **What it is:** The **Search Location By** setting on this page.
- **Type and options:** Radio: ZIP/Postal Code / Address / Both.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.3 Enable Location Clustering / Display Enrollment Type / Enable Student Drip Tracking
- **What it is:** The **Enable Location Clustering / Display Enrollment Type / Enable Student Drip Tracking** setting on this page.
- **Type and options:** Checkboxes.
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 8.4 Per-location switches
- **What it is:** The **Per-location switches** setting on this page.
- **Type and options:** Each location row has CLASS / REGISTRATION columns with Teen:, Adult:, KT:, RT: switches (92 locations).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

## Dependencies and common mistakes
Logos, analytics, and extra scripts are added by emailing Support. Online leads land on the OE LEADS tab (doc 13).

## Sample customer questions (spoken-style answers)
- **"How do I change what packages show online?"** — "In OE Settings, pick the page, for example Adult, then go to the Package tab. Choose the locations and settings, and submit."
- **"Can I add my logo to online enrollment?"** — "Email Support to change the logo."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: User Rights only.

- **Page Settings:** no page-specific options (either the gear has User Rights only, or what Page Settings opens wasn't recorded; see the S doc).
- **User Rights:** User Rights controls which staff types can Edit/View on this page.

Full details, option by option: **S67-oe-settings-settings**.

## Screenshots
- `143-oe-settings-empty.png`: Before you pick a page
- `144-oe-adult-general.png`: GENERAL (Adult)
- `146-oe-adult-student-info-data.png`: STUDENT INFO DATA
- `148-oe-adult-receipt.png`: RECEIPT
- `145-oe-adult-package.png`: PACKAGE tab (**not embedded**, it's an unreadable thumbnail)
- `147-oe-adult-student-info-settings.png`: STUDENT INFO SETTINGS (**not embedded**, it's an unreadable thumbnail)
- `149-oe-adult-location-search.png`: LOCATION SEARCH (**not embedded**, it's an unreadable thumbnail)
