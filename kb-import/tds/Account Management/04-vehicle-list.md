pages: vehicle-list
# Vehicle List

**People ask this as:** add a vehicle, car list, fleet, register a new car, vehicle details

**Page location:** Account Management > Vehicles > Vehicle List
**Page URL:** https://www.tds.ms/CentralizeAdmin/Account/SchoolSetup

**How to get here:** Left menu: Account Management > Vehicles > Vehicle List.

![How to get here: Account Management > Vehicles > Vehicle List](/kb-media/NAV-04-vehicle-list.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Account Management > Vehicles > Vehicle List (the sidebar also has Vehicles > Maintenance)
**URL pattern:** `/CentralizeAdmin/Account/SchoolSetup?encID=...&sm=VehicleList&tab=VEHICLE`
**Page heading:** "School Setup". **VEHICLES** tab active (the others are Locations, High Schools, How did you hear)
**Screenshots:** `04-vehicle-list.png`, `04-vehicle-add-modal.png`

> **Known gaps:** The tooltips were not captured. The **Vehicle Type dropdown may be incomplete** (only Bus and Car-ICE-Automatic were seen). SYNC GPS TRACKER IDs was not clicked, and the Maintenance page was not captured. The GPS Device Ids and Vehicle Year options were not captured. The purposes of the clock and activity Action icons are not documented. The modal was closed without saving. Whether the date fields mean the due date or the completed date isn't specified.

## 1. Purpose and when to use it in onboarding
This is the fleet register for your training vehicles. It holds each vehicle's identity, compliance dates, status, location, GPS tracker, mileage, and assigned staff.
**Onboarding order:** Do it after Locations, and before or alongside Staff. If you use GPS, connect the provider in Marketplace first.

## 2. Step-by-step walkthrough
1. Go to Account Management > Vehicles > **Vehicle List**.
2. Click **+ ADD NEW**. The **ADD VEHICLE** form opens.
3. Enter the required fields: Vehicle Name and Vehicle Status.
4. Fill in the description, the four compliance dates, At Location, Vehicle Type, number, make, plate, VIN, model, and year.
5. Fill in the right column: color and enable, note, GPS tracker and device, odometer and initial mileage, image, and assigned staff.
6. Click **SAVE**, or **CLOSE** to leave without saving.
7. Use **SYNC GPS TRACKER IDs** on the list to refresh devices (the flow wasn't captured).

## 3. Field-by-field reference — Add Vehicle, left column

### 3.1 Vehicle Name
- **What it is:** The vehicle's display name.
- **Type and options:** Text box.
- **Required?** **Yes** (red *)
- **What to enter:** A name your staff will recognize.
- **How it's used in the system:** Shown in the Vehicle Name list column. It's the value you pick in Staff > Vehicle Assigned. Probably appears on lesson schedules *(general guidance)*.
- **Example:** Car 1 – Corolla
- **Tips / common mistakes:** Use unique names.

### 3.2 Description
- **What it is:** A short description.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** A brief description.
- **How it's used in the system:** Reference.
- **Example:** Dual-brake sedan
- **Tips / common mistakes:** —

### 3.3 Inspection
- **What it is:** Vehicle inspection date.
- **Type and options:** Date picker (MM/DD/YYYY) with a calendar icon.
- **Required?** No
- **What to enter:** Inspection date. Whether it means due or done isn't specified.
- **How it's used in the system:** Compliance tracking, possibly reminders *(general guidance)*.
- **Example:** 05/01/2026
- **Tips / common mistakes:** Keep it current.

### 3.4 Registration
- **What it is:** Registration date (e.g. expiry).
- **Type and options:** Date picker (MM/DD/YYYY) with a calendar icon.
- **Required?** No
- **What to enter:** The date.
- **How it's used in the system:** Compliance tracking *(general guidance)*.
- **Example:** 07/31/2026
- **Tips / common mistakes:** —

### 3.5 Insurance
- **What it is:** Insurance date (e.g. expiry).
- **Type and options:** Date picker (MM/DD/YYYY) with a calendar icon.
- **Required?** No
- **What to enter:** The date.
- **How it's used in the system:** Compliance tracking *(general guidance)*.
- **Example:** 12/31/2026
- **Tips / common mistakes:** —

### 3.6 Instructor Brake
- **What it is:** Date for the instructor (dual-control) brake, e.g. its inspection or certification.
- **Type and options:** Date picker (MM/DD/YYYY) with a calendar icon.
- **Required?** No
- **What to enter:** The date.
- **How it's used in the system:** Compliance tracking *(general guidance)*.
- **Example:** 05/01/2026
- **Tips / common mistakes:** —

### 3.7 Vehicle Status
- **What it is:** Whether the vehicle is available.
- **Type and options:** Dropdown (default "Please Select"): Active, Inactive, Out Of Service, Repair, Sold.
- **Required?** **Yes** (red *)
- **What to enter:** Active for a car in service.
- **How it's used in the system:** Shown in the Vehicle Status list column (badge) and used by the Status filter. Non-active vehicles are probably not offered for scheduling *(general guidance)*.
- **Example:** Active
- **Tips / common mistakes:** Use Repair or Out Of Service for a temporary outage, and Sold for a disposed vehicle.

### 3.8 At Location
- **What it is:** The vehicle's home location.
- **Type and options:** Dropdown of your Locations.
- **Required?** No
- **What to enter:** Its base site.
- **How it's used in the system:** Shown in the Vehicle Location list column.
- **Example:** Downtown Office
- **Tips / common mistakes:** Create Locations first.

### 3.9 Vehicle Type
- **What it is:** The vehicle category.
- **Type and options:** Dropdown. Options seen: Bus, Car-ICE-Automatic. **This list may be incomplete.** The Staff form lists CAR-EV, CAR-HYBRID, CAR-ICE-MANUAL, Motorcycle, School Bus, Tanker, Tractor Trailer, Truck.
- **Required?** No
- **What to enter:** The matching category.
- **How it's used in the system:** Probably matched against instructors' Vehicle Type qualifications *(general guidance)*.
- **Example:** Car-ICE-Automatic
- **Tips / common mistakes:** Use the same type naming you use on staff.

### 3.10 Vehicle No
- **What it is:** Internal fleet number.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** A fleet number.
- **How it's used in the system:** Shown in the Vehicle Number list column.
- **Example:** 001
- **Tips / common mistakes:** —

### 3.11 Vehicle Make
- **What it is:** Manufacturer.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** The make.
- **How it's used in the system:** Shown in the Vehicle Make list column.
- **Example:** Toyota
- **Tips / common mistakes:** —

### 3.12 License Plate
- **What it is:** Plate number.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** The plate.
- **How it's used in the system:** Reference. Not a list column *(general guidance)*.
- **Example:** ABC1234
- **Tips / common mistakes:** —

### 3.13 VIN#
- **What it is:** Vehicle identification number.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** The 17-character VIN.
- **How it's used in the system:** Reference.
- **Example:** (vehicle VIN)
- **Tips / common mistakes:** Double-check it for typos.

### 3.14 Vehicle Model
- **What it is:** Model.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** The model.
- **How it's used in the system:** Shown in the Vehicle Model list column.
- **Example:** Corolla
- **Tips / common mistakes:** —

### 3.15 Vehicle Year
- **What it is:** Model year.
- **Type and options:** Dropdown of years (default "Please Select").
- **Required?** No
- **What to enter:** The year.
- **How it's used in the system:** Shown in the Vehicle Year list column. If none is chosen, the list may show -1.
- **Example:** 2024
- **Tips / common mistakes:** Choose a year so the list doesn't show -1.

## 4. Field-by-field reference — Add Vehicle, right column

### 4.1 Appointment Color
- **What it is:** The vehicle's calendar color.
- **Type and options:** Color picker with hex box (default #FFFFFF) and an × to clear it.
- **Required?** No
- **What to enter:** A hex color.
- **How it's used in the system:** Shown as a swatch in the AppointmentColor list column.
- **Example:** #E53935
- **Tips / common mistakes:** Choose a distinct color.

### 4.2 Enable Appointment Color
- **What it is:** Whether to use that color.
- **Type and options:** Radio: Yes / No.
- **Required?** No
- **What to enter:** Yes to use the color.
- **How it's used in the system:** Shown in the IsAppointmentColor list column (True/False).
- **Example:** Yes
- **Tips / common mistakes:** If you leave it at No, the color probably won't apply *(general guidance)*.

### 4.3 Vehicle Note
- **What it is:** Free-text notes.
- **Type and options:** Textarea with a 500-character limit (shows "500 characters left.").
- **Required?** No
- **What to enter:** Notes.
- **How it's used in the system:** Reference.
- **Example:** "Spare key in office"
- **Tips / common mistakes:** Keep it under 500 characters.

### 4.4 GPS Tracker
- **What it is:** Telematics provider.
- **Type and options:** Dropdown (default "Please Select"): CalAmp, Samsara, Zubie.
- **Required?** No
- **What to enter:** Your provider.
- **How it's used in the system:** Links the vehicle to a GPS service. These match the Marketplace tiles *(general guidance)*.
- **Example:** Samsara
- **Tips / common mistakes:** Connect the provider in Company Info > Marketplace first.

### 4.5 GPS Device Ids
- **What it is:** The tracker device in this vehicle.
- **Type and options:** Dropdown of device IDs (options not captured).
- **Required?** No
- **What to enter:** The device ID.
- **How it's used in the system:** Shown in the Vehicle DeviceID list column. Drives "GPS Tracker Last Synced Data On". Can be refreshed with SYNC GPS TRACKER IDs *(general guidance)*.
- **Example:** (device ID)
- **Tips / common mistakes:** Run SYNC GPS TRACKER IDs if your device isn't listed *(general guidance)*.

### 4.6 Odometer Value
- **What it is:** Current odometer reading.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Miles.
- **How it's used in the system:** Mileage tracking, possibly for Maintenance *(general guidance)*.
- **Example:** 24500
- **Tips / common mistakes:** —

### 4.7 Vehicle Initial Mileage
- **What it is:** Mileage when the vehicle was added.
- **Type and options:** Text box.
- **Required?** No
- **What to enter:** Miles.
- **How it's used in the system:** Baseline for mileage tracking *(general guidance)*.
- **Example:** 24500
- **Tips / common mistakes:** For a new entry it usually matches the Odometer Value *(general guidance)*.

### 4.8 Vehicle Image
- **What it is:** Photo of the vehicle.
- **Type and options:** Image preview plus a SELECT IMAGE button.
- **Required?** No
- **What to enter:** Upload a photo.
- **How it's used in the system:** Reference.
- **Example:** car1.jpg
- **Tips / common mistakes:** —

### 4.9 Assign Staff To Vehicle
- **What it is:** Staff who use this vehicle.
- **Type and options:** Dual listbox with staff shown as "Last,First" (⇄ to move).
- **Required?** No
- **What to enter:** Move the instructors to the right-hand box.
- **How it's used in the system:** Links staff to the vehicle. Related to Staff > Vehicle Assigned.
- **Example:** (selected instructors)
- **Tips / common mistakes:** Only the names in the right-hand box count. Add staff first.

## 5. List columns reference

### 5.1 Columns (on-screen order)

#### 5.1.1 Vehicle Name
From Vehicle Name.

#### 5.1.2 Vehicle Number
From Vehicle No.

#### 5.1.3 Vehicle DeviceID
From GPS Device Ids.

#### 5.1.4 Vehicle Make
From Vehicle Make.

#### 5.1.5 Vehicle Status
From Vehicle Status (badge).

#### 5.1.6 Vehicle Year
From Vehicle Year (-1 if not set).

#### 5.1.7 Vehicle Location
From At Location.

#### 5.1.8 GPS Tracker Last Synced Data On
Last GPS sync time, probably filled in by the tracker integration *(general guidance)*.

#### 5.1.9 AppointmentColor
Color swatch from Appointment Color.

#### 5.1.10 Vehicle Model
From Vehicle Model.

#### 5.1.11 IsAppointmentColor
True/False from Enable Appointment Color.

#### 5.1.12 Action
Three icons: edit (pencil), clock, and activity/pulse. **The clock and activity purposes are not documented.**

**Form buttons:** SAVE, CLOSE. **List toolbar:** STATUS filter, + ADD NEW, SYNC GPS TRACKER IDs, Search, Show (25), pagination (3 pages).

## 6. Dependencies and common mistakes
- Locations come before At Location, Staff before Assign Staff To Vehicle, and the Marketplace GPS connection before GPS Tracker.
- Set Enable Appointment Color to Yes if you want the color used. Choose a Vehicle Year so the list doesn't show -1.
- Use the Repair, Out Of Service, or Sold statuses instead of deleting vehicles. Keep the compliance dates current.

## 7. Sample customer questions (spoken-style answers)
- **"How do I add a car?"** — "Go to Account Management, then Vehicles, then Vehicle List, and click Add New. Enter a name and status, then press Save."
- **"Which GPS trackers work?"** — "CalAmp, Samsara, and Zubie. Connect them in the Marketplace first."
- **"A car is in the shop."** — "Set its status to Repair, or Out Of Service."
- **"How do I link instructors to a car?"** — "Use Assign Staff To Vehicle in the vehicle form, or set Vehicle Assigned on the staff member's own form."
- **"My GPS device isn't in the list."** — "Try the Sync GPS Tracker IDs button on the vehicle list, and check that the tracker is connected in the Marketplace."
- **"Is there a motorcycle type?"** — "The staff form lists Motorcycle. Please check the full vehicle type list in your portal."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** show or hide fields, make them read-only or required, and choose list columns.
- **User Rights:** User Rights controls which staff types can Add/Delete/Edit/View on this page.

Full details, option by option: **S04-vehicle-list-settings**.

## 8. Screenshots
- List: `04-vehicle-list.png`
- Add Vehicle form: `04-vehicle-add-modal.png`
