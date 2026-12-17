# DESIGN.md — DSS Voice admin UI

These rules apply to every screen and component of the React admin app
(`admin-app/`). The reference screenshots are in `docs/design-refs/`
(Retell AI console). Match their density, border style and restraint.

## Aesthetic

Enterprise developer console, light mode by default. High density,
utilitarian and trustworthy: built for driving school offices and super
admins who work in it all day. No marketing tone anywhere.

## Stack

- React + Vite + Tailwind CSS + shadcn/ui (`new-york` style, `zinc` base).
- Icons: `lucide-react` only, `h-4 w-4 text-zinc-500` by default.
- Primitives: shadcn/ui `Table`, `Sheet` (slide-over details and forms),
  `Tabs`, `Accordion`, `Dialog`, `AlertDialog`, `Switch`, `Select`, `Input`,
  `Button`, `Badge`. Never nest cards inside cards.

## Colors (each has one job)

| Token | Value | Job |
| --- | --- | --- |
| Page background | `#FFFFFF` | Main content area |
| Surface | `#F9FAFB` (`bg-zinc-50`) | Sidebar, table header row, subtle panels |
| Border | `1px solid #E4E4E7` (`border-zinc-200`) | All panels, tables, inputs. No drop shadows on cards or panels |
| Brand (primary) | `#005696` DSS blue from the DrivingSchoolSoftware.com logo (`brand-600`, tints `brand-50`…`brand-900`). The brand mark is the client's own logo file (`admin-app/src/assets/dss-logo.png`) beside "Voice" in `brand-600`; never redraw or recolour it | Brand mark, one primary button per screen, active navigation item, active tab underline, focus rings, switches, selected step/edge on the flow canvas, chart bars |
| Text | `zinc-900` / `zinc-600` / `zinc-500` | Heading / body / secondary |
| Success | `#16A34A` | Status pills only: active, live, success |
| Danger | `#DC2626` | Status pills only: failed, needs attention, error; destructive confirm |
| Warning | `#D97706` | Status pills for warnings, and the "Viewing as" impersonation bar |

Semantic colors appear in status pills (soft tinted pill with a dot and a
label, never colour alone), the impersonation bar and destructive
confirmations. Blue (`sky`) pills mean information or "in progress".

Category tints (soft `-50` background, `-700` foreground, small icon tiles
and tags only, never large areas):
- Agent mode: Single prompt = blue, Conversational flow = violet.
- Flow step types: Conversation blue, Subagent violet, Function amber, Call
  transfer emerald, Press digit slate, Logic split orange, Agent transfer
  teal, In-call SMS sky, Extract variable pink, Code zinc, Ending red, Note yellow.
- Voice avatars: a soft tint picked from the voice name, initial always shown.
- Language flags are the only full-colour graphics.

No gradients, no drop shadows on panels, no colour on body text.

## Typography and density

- UI font: Inter (fallback system-ui). 14px base (`text-sm`), page titles
  `text-xl font-semibold`, section titles `text-sm font-medium`.
- `font-mono tabular-nums` for phone numbers (E.164), call IDs, durations,
  latency, costs (`cost_cents`), API keys, IDs and timestamps.
- Tables: header row `bg-zinc-50 text-zinc-500 font-normal`, cells
  `py-2 px-3`, row divider `border-zinc-200`, hover `bg-zinc-50`.
- Border radius: `rounded-md` (6px) max. Pills `rounded` (4px).
- Sentence case everywhere. No all-caps labels except the sidebar group
  labels, which follow the reference (small, `text-zinc-500`).

## Layout

- Fixed 220px left sidebar on `bg-zinc-50` with a right border; groups:
  Build (Agents, Knowledge Base), Deploy (Phone Numbers, Campaigns),
  Data (Calls), Monitor (Live Now, Analytics), System (CRM & API, Settings).
  Super admins also get Platform (Schools, Audit Log, Team).
- Main area: page title row (title left, search and one primary action
  right), then the content. Max content width is the full window.
- Impersonation: a slim 36px amber bar across the top:
  `Viewing as: <School name>` with an "Exit view" button.
- Details and forms open in a right-side `Sheet`, not a new page.
- Empty states: one line saying what's missing and the one action to fix it.

## Zero-slop rules

- No purple, blue or neon gradients. No glowing borders. No glassmorphism.
- No heavy or soft drop shadows on cards or panels (popovers and sheets may
  use the shadcn default overlay shadow).
- No emojis anywhere in the UI.
- No bounce or decorative animations. Motion only to show what changed
  (sheet slides in, row appears).
- No marketing copy. Buttons say exactly what they do ("Create school",
  "Save changes", "Pause school").
- Errors say what went wrong and how to fix it. No apologies.
