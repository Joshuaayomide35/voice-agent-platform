pages: locations
# Locations

**People ask this as:** add a location, new branch, office address, edit a location, multiple offices

**Page location:** Account Management > Locations
**Page URL:** https://www.tds.ms/CentralizeAdmin/Account/SchoolSetup

**How to get here:** Left menu: Account Management > Locations.

![How to get here: Account Management > Locations](/kb-media/NAV-02-locations.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Account Management > Locations
**URL pattern:** `/CentralizeAdmin/Account/SchoolSetup?encID=...&sm=SchoolSetup&tab=LOCATIONS`
**Page heading:** "School Setup". Tabs: **LOCATIONS** (active), HIGH SCHOOLS, HOW DID YOU HEAR, VEHICLES
**Screenshots:** `02-locations-list.png`, `02-locations-add-modal-top.png`, `02-locations-add-modal-bottom.webp` (embedded in the docx as a converted PNG)

> **Known gaps:** Tooltips (i) were not captured. The modal was closed without saving, so we don't have validation messages. The option lists for State, Local Tax Code, and Pickup/Dropoff were not captured. Only page 1 of the list was captured. The purposes of **Other**, **Provider Location Id**, the SEO columns, and two Action icons are not documented. Anything labelled *general guidance* is inferred typical usage, not a confirmed feature.

## 1. Purpose and when to use it in onboarding
Locations is where you set up the school's offices, classrooms, satellite sites, ranges, and virtual classrooms. Staff (the **Location** field) and Vehicles (the **At Location** field) are assigned to these locations. The location settings also feed scheduling, self-scheduling pickup and drop-off, Zoom classes, taxes, and the map *(general guidance for the scheduling and tax effects)*.
**Onboarding order:** Company Info, then **Locations**, then Staff and Vehicles.

## 2. Step-by-step walkthrough
1. In the sidebar, open **Account Management** and click **Locations**.
2. On the LOCATIONS tab you can use **Status**, **Search**, and **Show** (10, 25 by default, 50, or 100) to look at existing sites.
3. Click **+ ADD NEW**. The **NEW LOCATION** modal opens.
4. Fill in the four required fields: **Location Name**, **Location Code**, **Location Status**, and **Location Type**.
5. Fill in the address, license, tax, travel time, phone, manager, and test checkboxes in the left column.
6. In the right column, set pickup and drop-off, the color, area coverage ZIPs, notes, distance scheduling, Zoom, provider ID, and cash drawer.
7. At the bottom, check the map (**CLEAR MAP** resets it) and add a **Location Survey Link** if you have one.
8. Click **SAVE**, or **CLOSE** to leave without saving. Repeat for each site.

## 3. Field-by-field reference — New Location form
The fields are in on-screen order: the left column top to bottom, then the right column, then the bottom section. Red * means required.

### 3.1 Location Name
- **What it is:** The display name of this site. It appears throughout the portal.
- **Type and options:** Text box (placeholder "Location Name").
- **Required?** **Yes** (red *)
- **What to enter:** A clear, unique name that staff and students will recognize.
- **How it's used in the system:** Shown in the Location Name list column. It's the value you pick in the Staff **Location** dropdown and the Vehicle **At Location** dropdown. It probably also appears in scheduling, the student portal, and reports *(general guidance)*.
- **Example:** Downtown Office
- **Tips / common mistakes:** Use a unique name for each site. Avoid internal shorthand that students won't understand.

### 3.2 Location Code
- **What it is:** A short identifier for the site.
- **Type and options:** Text box.
- **Required?** **Yes**
- **What to enter:** A short code, for example 3–6 characters.
- **How it's used in the system:** Shown in the Location Code list column. Handy for searching, and probably for reports and exports *(general guidance)*.
- **Example:** DTN
- **Tips / common mistakes:** Keep codes unique and consistent, for example a city abbreviation.

### 3.3 Location Status
- **What it is:** Whether the site is in use.
- **Type and options:** Dropdown: Please Select, Active, Deleted, Inactive.
- **Required?** **Yes**
- **What to enter:** **Active** for a site you're using now.
- **How it's used in the system:** Shown in the Status list column (an ACTIVE badge) and used by the list's Status filter. Inactive or Deleted sites are probably hidden from selection in scheduling, staff, and vehicles *(general guidance)*.
- **Example:** Active
- **Tips / common mistakes:** Use Inactive for a closed site. Use Deleted only if you're sure; what Deleted does exactly is not documented.

### 3.4 Location Type
- **What it is:** The kind of site.
- **Type and options:** Radio buttons (pick one): Main office only; Main office with classroom; Class Room; Other (Satellite Office Only); Other Classroom (Satellite Office with Classroom); Range.
- **Required?** **Yes**
- **What to enter:** Pick the option that describes the site.
- **How it's used in the system:** Shown in the Type list column. Types that include a classroom are probably the ones offered for classroom sessions, and Range for behind-the-wheel range training *(general guidance)*.
- **Example:** Main office with classroom
- **Tips / common mistakes:** This is required, so the form won't save if you skip it. For satellite sites, choose the satellite type that has or doesn't have a classroom.

### 3.5 Location License Number
- **What it is:** The license number for this specific site, if your state issues one.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** The site license number, or leave it blank.
- **How it's used in the system:** Kept as a compliance record and may show on paperwork or reports *(general guidance)*. Not shown as a list column.
- **Example:** LOC-5678
- **Tips / common mistakes:** This is separate from the school-wide License Number on Company Info.

### 3.6 Address
- **What it is:** The site's street address.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** The street address.
- **How it's used in the system:** Probably used to place the site on the map, for pickup and drop-off directions, and for what students see *(general guidance)*.
- **Example:** 200 Oak Ave
- **Tips / common mistakes:** Enter a complete, accurate address so the map and distance features work.

### 3.7 City
- **What it is:** The city.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** The city name.
- **How it's used in the system:** Part of the site address *(general guidance)*.
- **Example:** Springfield
- **Tips / common mistakes:** —

### 3.8 State
- **What it is:** The state.
- **Type and options:** Dropdown (default "Please Select"; full option list not captured on this form. Company Info uses two-letter state codes).
- **Required?** No
- **What to enter:** The state.
- **How it's used in the system:** Part of the address. May affect state-specific rules *(general guidance)*.
- **Example:** IL
- **Tips / common mistakes:** —

### 3.9 Zip
- **What it is:** The ZIP code.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** 5-digit ZIP.
- **How it's used in the system:** Part of the address. Probably related to the Area Coverage ZIP list *(general guidance)*.
- **Example:** 62701
- **Tips / common mistakes:** —

### 3.10 County
- **What it is:** The county.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** The county name.
- **How it's used in the system:** Address detail. Possibly related to local tax codes; the Tax Code values seen look like "County - code" *(general guidance)*.
- **Example:** Sangamon
- **Tips / common mistakes:** —

### 3.11 Remote Class (e.g. Zoom)
- **What it is:** Marks this as a remote/virtual class location.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it for an online or virtual classroom.
- **How it's used in the system:** Probably drives the **Virtual Location** list column (Yes/No). Use it with **Zoom Email** and the Marketplace Zoom connection for online classes *(general guidance)*.
- **Example:** Ticked for "Online Classroom"
- **Tips / common mistakes:** Many schools set up a separate location just for virtual classes *(general guidance)*.

### 3.12 Local Tax Code
- **What it is:** The local tax rate or code for this site.
- **Type and options:** Dropdown (default "Please Select"; options not captured. List values look like "<County> - <code>").
- **Required?** No
- **What to enter:** The tax code for the site's jurisdiction.
- **How it's used in the system:** Shown in the **Tax Code** list column. Probably used to calculate tax on invoices or payments for this location *(general guidance)*.
- **Example:** (choose your county's code)
- **Tips / common mistakes:** Check with your accountant which code applies. Leave it blank if you don't charge sales tax.

### 3.13 Travel Time
- **What it is:** A travel-time setting for the site.
- **Type and options:** Radio buttons: 15 / 30 (units not shown; probably minutes).
- **Required?** No
- **What to enter:** 15 or 30.
- **How it's used in the system:** Probably the buffer added between scheduled lessons for travel to and from this location *(general guidance)*.
- **Example:** 15
- **Tips / common mistakes:** Pick the longer buffer if your instructors cover a wide area. The exact meaning isn't confirmed, so check the (i) tooltip.

### 3.14 Phone
- **What it is:** The site's phone number.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Phone number.
- **How it's used in the system:** Contact for the site, possibly shown to students *(general guidance)*.
- **Example:** (555) 010-2000
- **Tips / common mistakes:** —

### 3.15 Fax
- **What it is:** The site's fax number.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Fax number, if you have one.
- **How it's used in the system:** Contact record.
- **Example:** —
- **Tips / common mistakes:** Leave it blank if you don't have one.

### 3.16 Location Manager
- **What it is:** The person in charge of the site.
- **Type and options:** Free text box (not a staff picker).
- **Required?** No
- **What to enter:** The manager's name.
- **How it's used in the system:** Reference only. It is not linked to Staff records (it's free text).
- **Example:** Site Manager
- **Tips / common mistakes:** Because it's free text, update it by hand when the manager changes.

### 3.17 Road Test
- **What it is:** Road (driving) tests are given here.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it if you give road tests at this site.
- **How it's used in the system:** Shown in the **Road Test** list column. Probably lets you pick this site when booking road tests *(general guidance)*.
- **Example:** Ticked
- **Tips / common mistakes:** —

### 3.18 Knowledge Test
- **What it is:** Knowledge (written) tests are given here.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it if you give knowledge tests at this site.
- **How it's used in the system:** Probably lets you pick this site when booking knowledge tests *(general guidance)*. Not shown as a list column.
- **Example:** Ticked
- **Tips / common mistakes:** —

### 3.19 Pickup location for self-scheduling
- **What it is:** The default or allowed pickup point when students book their own lessons.
- **Type and options:** Dropdown (default "SELECT"; options not captured) with a green **+** button to add a new pickup location.
- **Required?** No
- **What to enter:** Choose a pickup point, or click + to create one.
- **How it's used in the system:** Used when students self-schedule in the student portal or online booking, so the instructor knows where to meet them *(general guidance)*.
- **Example:** Downtown Office front entrance
- **Tips / common mistakes:** Set this before you turn on self-scheduling *(general guidance)*.

### 3.20 Dropoff location for self-scheduling
- **What it is:** The drop-off point for self-scheduled lessons.
- **Type and options:** Dropdown (default "SELECT") with a **+** button.
- **Required?** No
- **What to enter:** Choose a drop-off point, or click + to create one.
- **How it's used in the system:** Same as Pickup, but for the end of the lesson *(general guidance)*.
- **Example:** Downtown Office
- **Tips / common mistakes:** It is often the same as the pickup point *(general guidance)*.

### 3.21 Other
- **What it is:** An extra free-text field.
- **Type and options:** Text box (placeholder "Other").
- **Required?** No
- **What to enter:** Any extra information.
- **How it's used in the system:** **Purpose not documented.** No matching list column.
- **Example:** —
- **Tips / common mistakes:** Ask support what this field is for.

### 3.22 Appointment Color
- **What it is:** Turns on a calendar color for this location.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it to use a color.
- **How it's used in the system:** Shown in the Appointment Color list column as a color swatch. Probably colors this site's appointments on the scheduling calendar *(general guidance)*.
- **Example:** Ticked
- **Tips / common mistakes:** You have to tick this for the Color Picker value to apply *(general guidance)*.

### 3.23 Color Picker
- **What it is:** The color for this location's appointments.
- **Type and options:** Color picker with a hex value box (default #FFFFFF, white) and an × to clear it.
- **Required?** No
- **What to enter:** A hex color.
- **How it's used in the system:** Used together with Appointment Color (see above).
- **Example:** #1E88E5
- **Tips / common mistakes:** White (#FFFFFF) won't stand out, so pick a distinct color for each site.

### 3.24 Area Coverage
- **What it is:** The ZIP codes this location serves.
- **Type and options:** Dual listbox: available ZIP codes on the left, the ones you select on the right, with ⇄ arrows to move them.
- **Required?** No
- **What to enter:** Move each ZIP you serve to the right-hand list.
- **How it's used in the system:** Probably used to decide which location serves a student's address, for example during online enrollment or scheduling *(general guidance)*. The ZIP list probably comes from Configuration > Zip Code *(general guidance)*.
- **Example:** 62701, 62702, 62703
- **Tips / common mistakes:** Only ZIPs in the right-hand box count. If a ZIP is missing, add it under Configuration > Zip Code first *(general guidance)*.

### 3.25 Location Note
- **What it is:** Formatted notes about the site.
- **Type and options:** Rich-text editor: bold, italic, underline, clear formatting, font (Open Sans), size (13), bulleted and numbered lists, alignment, link.
- **Required?** No
- **What to enter:** Parking, entrance, or what-to-bring information.
- **How it's used in the system:** Internal notes, or possibly shown to students *(general guidance)*.
- **Example:** "Park in rear lot; enter by side door."
- **Tips / common mistakes:** —

### 3.26 Distance based scheduling
- **What it is:** Turns on distance-based scheduling for the site.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it if you want booking limited by distance.
- **How it's used in the system:** Shown in the **Distance based scheduling** list column (Yes/No). Probably limits or prioritizes lessons by how far the student is from the site *(general guidance)*.
- **Example:** Ticked
- **Tips / common mistakes:** Also fill in Distance Coverage in Miles.

### 3.27 Distance Coverage in Miles
- **What it is:** The service radius.
- **Type and options:** Text box (number).
- **Required?** No
- **What to enter:** A number of miles.
- **How it's used in the system:** Shown in the **Distance Coverage** list column (it shows 0 when blank). Used with distance-based scheduling *(general guidance)*.
- **Example:** 15
- **Tips / common mistakes:** Leaving it at 0 while distance-based scheduling is on may stop any booking from matching *(general guidance)*.

### 3.28 Zoom Email
- **What it is:** The Zoom account email for this site.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** The Zoom account email.
- **How it's used in the system:** Shown in the **Zoom Email** list column. Used to create Zoom meetings for remote classes. Needs the Zoom connection in Company Info > Marketplace *(general guidance)*.
- **Example:** zoom@yourschool.com
- **Tips / common mistakes:** Use a real Zoom account email, not a personal address.

### 3.29 Provider Location Id
- **What it is:** A location ID from an outside provider.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** The ID the provider gave you, if any.
- **How it's used in the system:** **Exact provider not documented.** Probably maps this site to an outside integration, such as a registry or a Marketplace service *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** Leave it blank unless an integration asks for it.

### 3.30 Cash Drawer Location
- **What it is:** This site takes cash payments.
- **Type and options:** Checkbox.
- **Required?** No
- **What to enter:** Tick it if the site has a cash drawer.
- **How it's used in the system:** Probably makes the site available for recording cash payments and cash reports *(general guidance)*.
- **Example:** Ticked for the main office
- **Tips / common mistakes:** —

### 3.31 Map / Clear Map
- **What it is:** An interactive Google map (Map/Satellite views, full screen, Street View) with a **CLEAR MAP** button.
- **Type and options:** Map widget plus a button.
- **Required?** No
- **What to enter:** Check the site's position, or draw or mark the area. Clear Map resets it.
- **How it's used in the system:** Probably the source for the list's **Location Map** action and for distance or area features *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** How you mark the area exactly wasn't captured. Use Clear Map to start over.

### 3.32 Location Survey Link
- **What it is:** A survey URL for this site.
- **Type and options:** Full-width text box.
- **Required?** No
- **What to enter:** A survey or feedback URL.
- **How it's used in the system:** Probably sent to students who take lessons here, for example after a lesson *(general guidance)*.
- **Example:** https://survey.example.com/dtn
- **Tips / common mistakes:** Test the link before you save it.

**Form buttons:** CLOSE (leave without saving), SAVE (save the location).

*Note:* The "Start a call" widget at the top of the screenshots is an overlay, not part of the form.

## 4. List page reference
**Toolbar:** LOCATIONS label, **STATUS** filter dropdown, **+ ADD NEW**, Search box, **Show** (10/25/50/100), and pagination (4 pages at 25 per page in the captured account). The search box and pagination appear at both the top and the bottom.

### List columns (on-screen order)
#### 4.1 Location Name
The site's name, from the form field of the same name.

#### 4.2 Location Code
The short code, from the form.

#### 4.3 Appointment Color
A color swatch, from Appointment Color + Color Picker (blank if not set).

#### 4.4 Type
The Location Type radio option.

#### 4.5 Status
Location Status, shown as a badge (e.g. ACTIVE).

#### 4.6 Distance Coverage
Distance Coverage in Miles (shows 0 if not set).

#### 4.7 Distance based scheduling
Yes/No, from the checkbox.

#### 4.8 SEO Title
Search-engine title for the location. **No matching field in the captured New Location form**; it may be set somewhere else (not confirmed). Probably used on public or online-enrollment web pages for the location *(general guidance)*.

#### 4.9 SEO Tags
SEO keywords. Same caveat as SEO Title.

#### 4.10 SEO Description
SEO meta description. Same caveat as SEO Title.

#### 4.11 Zoom Email
From the Zoom Email field.

#### 4.12 Virtual Location
Yes/No. Probably reflects the Remote Class (e.g. Zoom) checkbox *(general guidance)*.

#### 4.13 Road Test
Yes/No, from the Road Test checkbox.

#### 4.14 Tax Code
From Local Tax Code (values look like "County - code").

#### 4.15 Action
Four icons: **Edit** (opens the location form), **Location Map**, a **clock** icon (probably schedule or hours, not confirmed), and a fourth icon whose purpose was not captured.

## 5. Dependencies and common mistakes
- Complete Company Info first. Add Locations **before** Staff and Vehicles.
- Connect Zoom in Marketplace before relying on Zoom Email or Remote Class.
- Area Coverage ZIPs need to be in the right-hand box. If a ZIP is missing, check Configuration > Zip Code *(general guidance)*.
- If you turn on distance-based scheduling, enter a mileage too.
- If you tick Appointment Color, choose a color other than white.
- Use Inactive rather than Deleted for a closed site.

## 6. Sample customer questions (spoken-style answers)
- **"How do I add my office?"** — "Go to Account Management, then Locations, and click Add New. Fill in the name, code, status, and type, then press Save."
- **"Which fields are required?"** — "Just four: Location Name, Location Code, Location Status, and Location Type."
- **"What's the difference between Class Room and Main office with classroom?"** — "Choose Main office with classroom if your main office also has a classroom. Choose Class Room if the site is only a classroom."
- **"How do I set up online classes?"** — "Create a location, tick Remote Class, and enter your Zoom email. Make sure Zoom is connected in the Marketplace."
- **"How do I set the area I serve?"** — "Use Area Coverage and move the zip codes you serve into the right-hand box. You can also turn on distance-based scheduling and enter a radius in miles."
- **"Where do students get picked up when they book online?"** — "That's the Pickup location for self-scheduling. Choose one, or press the plus button to add a new one."
- **"What is Local Tax Code for?"** — "It sets the tax code for that location, which is most likely used for tax on payments there. Choose your local code from the list."
- **"What does Travel Time 15 or 30 mean?"** — "It's a travel-time setting, most likely a buffer in minutes. Hover over the info icon to see the exact meaning."
- **"What's the Other field or Provider Location Id?"** — "I don't have details on those. You can leave them blank, or ask support."
- **"Do I need locations before adding instructors?"** — "Yes. Staff and vehicles both pick a location from your list."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** show or hide fields, make them read-only or required, and choose list columns.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/Read All/Read Own/View on this page.

Full details, option by option: **S02-locations-settings**.

## 7. Screenshots
- List and columns: `02-locations-list.png`
- Form, left and right columns: `02-locations-add-modal-top.png`
- Form, lower part (map, survey link, Close/Save): `02-locations-add-modal-bottom.webp`
