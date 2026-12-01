# School guide

For driving school owners and office staff. Sign in at the address your
platform admin sent you. **Admins** can change things; **staff** can see
everything but not change it.

## 1. Set up your school

**Settings**

- **General**: school name (agents say it when they answer) and time zone.
- **Working hours**: when the office is open. Outside these hours agents use
  their after-hours message and take messages.
- **Team members**: invite people by email as admin or staff.
- **Notifications**: who gets an email when a caller asks for a call back or
  a call needs someone (see section 6).

## 2. Agents

**Agents** lists your voice agents. Start from a template:

- **Sales**: new students, courses and prices, books a first lesson.
- **Customer Service**: current students, rescheduling, policies.
- **Reminders**: outbound calls about lessons and road tests.
- **All in one**: one agent that does everything.

Open an agent to change its greeting, instructions, voice, working hours,
tools (look up students, book, transfer, take a message), and the phone
transfer number. **Test agent** lets you talk to it in the browser before
any caller does. Every save keeps a version you can go back to.

**Knowledge Base**: your prices, locations and policies. Agents answer from
here and never make prices up. Keep it current.

## 3. Phone numbers

**Phone Numbers > Add number** has three ways:

1. **Buy / Assign**: a new number from the platform.
2. **Forward existing**: keep your current number and forward it to a
   platform number. You can also verify your number so outbound calls show it.
3. **Import own**: your own Twilio account or SIP trunk.

Each number answers with one agent.

## 4. Calls

**Calls > All calls** is every call and web chat: who, which agent, how long,
how it ended, the outcome, the caller's mood and the cost. Click a call for
the transcript, the AI summary and every action the agent took (bookings,
lookups, messages).

**Test call** rings your own phone with an agent.

## 5. Live Now

Calls and Nicky chats happening right now, with a running timer and the
caller's mood. A red flag means the caller sounds upset or asked for a
person.

Click a row to read the live transcript. **Take over** rings a phone you
choose and hands the caller over after the agent says a colleague is joining.

## 6. Follow-ups

**Calls > Follow-ups** is your to-do list: callers who asked for a call back,
messages left for the team, and calls that went wrong (frustrated caller,
failed transfer). Each row shows the caller's name and number, their message
and the best time to call.

When you've dealt with it, click **Mark as handled**. It leaves the list and
the log records who handled it and when. **Show: Handled** lists the last 30
days, with **Reopen** if it was marked by mistake.

Email alerts: in **Settings > Notifications**, add the addresses that should
hear about new follow-ups and choose which kinds. **Send test email** checks
it works. The **Recent alerts** table shows every alert and whether it was
sent.

## 7. Analytics

**Analytics > Overview**

- Total calls, total minutes, success rate (booked or questions answered) and
  missed or transferred rate, compared with the period before.
- Calls or minutes per day, week or month.
- Why calls ended, and how callers felt.
- A table per agent: which agent books the most, which one misses or
  transfers too much.

Filter by date (7 days, 30 days, or your own dates), agent and channel
(phone or web chat). Test calls are not counted.

**Analytics > Usage & Cost**: AI and phone minutes and what they cost, per
day or per agent. **Export CSV** gives your accountant a spreadsheet.

## 8. Campaigns

**Campaigns** calls a list of people for you (road test reminders, lapsed
students). Upload a CSV or Excel file, choose the agent, number, days and
calling hours. You can pause it at any time.

## 9. CRM & API

For your developer or the Driving School Software team: the CRM connection,
API keys and webhooks. See `docs/API-GUIDE.md`.
