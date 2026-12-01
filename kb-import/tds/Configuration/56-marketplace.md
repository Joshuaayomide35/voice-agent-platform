pages: marketplace, /CompanyInfo
# Marketplace

**People ask this as:** marketplace, add-ons, integrations, apps

**Page location:** Configuration > Marketplace
**Page URL:** https://www.tds.ms/CentralizeAdmin/CompanyInfo

**How to get here:** Left menu: Configuration > Marketplace.

![How to get here: Configuration > Marketplace](/kb-media/NAV-56-marketplace.png)

> *Note: This link carries a session-specific encID token, so it will not work for another login or after the session ends. Tell the user to open the page from the menu path above.*

**Menu path:** Configuration > Marketplace (Company Info tab MARKETPLACE)
**URL pattern:** `/CompanyInfo?tab=MP`
**Page heading:** MARKETPLACE
**Screenshots:** `130-marketplace.png`

> **Known gaps:** The tile click-through and connect dialogs weren't opened, so the connection steps aren't documented. Some Company Info form elements are hidden on this page.

## 1. Purpose and when to use it in onboarding
Connects TDS to third-party services. The banner reads: "Marketplace is the page where owners can connect DrivingSchoolSoftware to various 3rd Party services." A green check means the service is connected. It's also covered in doc 01.

**Onboarding order:** Connect Zoom before you set up remote classes (02, 03), and connect GPS before vehicle trackers (04). The owner or registered-phone holder must be present.

## 2. Step-by-step walkthrough
1. Open Configuration > Marketplace.
2. Check the Registered Authentication Cell Phone.
3. Click a tile to connect it (not captured).

## 3. Page elements

### 3.1 Registered Authentication Cell Phone
- **What it is:** The phone used to authorise connections *(general guidance)*.
- **Type and options:** Display (masked, e.g. (XXX) XXX-0305).
- **Required?** —
- **What to enter:** Pick or type a value. It's required.
- **How it's used in the system:** Saved with this record or setting when you press the page's save button *(general guidance)*.
- **Example:** —
- **Tips / common mistakes:** —

### 3.2 Partner tiles
- **What it is:** Third-party integrations.
- **Type and options:** Tile grid. Seen: Zoom ✓, Training Provider Registry ✓, SADD ✓, Coaching New Horizons ✓, TrypScore, Drug-Free World, Traffic Safety Education Foundation, Spider (Improv Learning), Cal/Amp, Samsara ✓, Zobie ✓, Okta ✓ (✓ = connected).
- **Required?** No
- **What to enter:** Optional. Set it to suit your school.
- **How it's used in the system:** A connected Zoom shows the tooltip "Connected to Zoom".
- **Example:** —
- **Tips / common mistakes:** —

## Dependencies and common mistakes
No special dependencies were recorded in the notes.

## Sample customer questions (spoken-style answers)
- **"Which GPS trackers can I connect?"** — "In Marketplace you'll see CalAmp, Samsara, and Zubie tiles. Click one to connect it."




## Page settings (gear)

Click the gear icon at the top right, next to LEARN MORE. Menu: Page Settings, User Rights.

- **Page Settings:** nothing page-specific. Page Settings opens the generic enrollment settings screen (S00-generic-page-settings).
- **User Rights:** User Rights controls which staff types can Edit on this page.

Full details, option by option: **S56-marketplace-settings**.

## Screenshots
- `130-marketplace.png`: Marketplace tiles
