# Product Requirements Document: Family Event Planner

| | |
|---|---|
| **Status** | Draft v0.4 |
| **Phase** | Discovery (PRD) |
| **Source** | `features.json` plus stakeholder clarifications of 2026-12-10 |
| **Last updated** | 2026-12-10 |

### What changed in v0.4
- **Brand and design system recorded.** Material UI with a custom, CVS-inspired (not CVS-branded) theme: big colored blocks, large rounded corners, Open Sans. Added NFR-007. Details are in `DESIGN_SYSTEM.md`.

### What changed in v0.3
- **Technical constraints recorded** (section 7): Next.js static SPA on Firebase (Anonymous Auth, Realtime Database, Cloud Storage). Detailed design is deferred to the architecture phase.
- **One organizer for all events**, added to the database by hand. No organizer-management UI.
- **"Maybe" RSVP removed.** RSVP is Attending or Not Attending.
- **Polls:** no one-vote limit. Anyone with the link can vote.
- **New FR-006:** share the event link via copy and QR code.
- **Event time is Mountain Time (America/Denver)** only.
- **Input limits** are generous (section 9).
- **Mobile-first and WCAG AA** are now requirements (NFR-005, NFR-006).
- **IDs renumbered** to be clean and sequential (old-to-new map in Appendix A). `features.json` is now out of date.
- Event deletion is permanent but expected to be rare. Edited-content indicators are not wanted. Jira keys, user stories and success metrics are dropped: work will be tracked in a markdown task list.

---

## 1. Overview

Family Event Planner is a lightweight, purpose-built web app that helps a family coordinate holiday get-togethers. The organizer creates an event and shares a direct link (or QR code). Anyone with the link can RSVP, sign up to bring potluck dishes, vote in polls, and share messages and photos. The event page shows running totals (headcount, potluck coverage) so everyone can see how much food and how many people to plan for.

There are no user accounts, passwords or invitation lists. The link is the invitation, and the app is deliberately not restrictive.

## 2. Problem Statement

Coordinating a family gathering usually happens across text threads, email chains and shared documents:

- Nobody is sure who is actually coming, or how many people.
- Potluck dishes get duplicated or missed (five desserts, no main dish).
- Details get buried in long message threads.
- Photos and memories end up scattered across individual phones.

The product gives each event a single private home for details, headcount, food planning and sharing.

## 3. Goals and Non-Goals

### Goals
1. Make it easy for the organizer to create an event and share it with a single link or QR code.
2. Make it effortless for relatives to participate: no sign-up, no password, no app install.
3. Give everyone a live picture of headcount and potluck coverage so they know how much to bring.
4. Give attendees a shared space for messages and photos before, during and after the event.
5. Be usable on a phone by people who are not tech-savvy.

### Non-Goals
- Public event listings or discovery
- Ticketing or payment integration
- Calendar (.ics) integration
- Notification service (email, SMS, push). The event stats substitute for it.
- User accounts, passwords or profile management
- Invitation or guest-list management. Access is by link only.
- Multiple organizers, or an organizer-management UI
- Multiple time zones. All events are in Mountain Time.
- "Maybe" RSVPs
- "Edited" indicators on content
- Recipe sharing
- Allergy and dietary restriction tracking
- Video sharing
- Real-time chat or direct messaging between users
- Message reactions (likes, emojis)
- Anonymous polling (votes are attributed to the voter)
- Poll deadlines or closing dates

## 4. Product Principles

1. **The link is the invitation.** Possessing the event URL is what grants access.
2. **Permissive by default.** The app guides but doesn't block. Users can claim multiple items, enter any quantity, vote freely, and change their mind. Restrictions exist only to protect other people's data.
3. **Show, don't notify.** With no notification service, the event page surfaces the stats people need to decide what to bring.
4. **Zero-friction identity.** Users are signed in anonymously and just give a name.

## 5. Users and Roles

| Role | Description | How identified |
|---|---|---|
| **Organizer** | The single person who creates and runs all events. | Their anonymous user ID is entered by hand into the admin list in the database. |
| **Attendee** | Anyone who opens an event link. | Silent anonymous authentication. A display name is entered by the user. |

### Permissions

| Entity | Organizer | Attendee |
|---|---|---|
| **Create an event** | Yes | No |
| **List or search all events** | Yes | No (must know the event's UUID) |
| **View an event and its content** | Yes | Yes, with the event link |
| **Edit or delete the event** | Yes | No |
| **Potluck list items (suggested)** | Create, edit and delete | Read only |
| **RSVPs** | Edit or delete any | Create, read, edit and delete own |
| **Potluck sign-ups and custom items** | Edit or delete any | Create, read, edit and delete own |
| **Messages and photos** | Edit or delete any | Create, read, edit and delete own |
| **Polls** | Edit or delete any | Create; edit and delete own |
| **Votes** | Modify any | Cast and remove own |

*Rule of thumb:* anyone can fully manage what they entered. Only the organizer can modify the event itself or other people's entries.

## 6. Access and Security Model

Security is provided in two layers:

1. **Anonymous authentication is required to read or write any data.** Every visitor is signed in anonymously and silently on their first visit.
2. **Organizer authorization is a list in the database.** Organizer-only actions are permitted only when the caller's anonymous user ID is on that list. Entries are added manually. This must be enforced server-side by database and storage rules, not just hidden in the UI.

Event privacy comes from the event ID:
- Each event has a UUID, and the shareable link points directly to that event.
- Event IDs can't be queried or enumerated by anyone except the organizer. A visitor can load an event only if they already know its UUID.
- The link is shared out-of-band, or by the QR code feature (FR-006).

**Accepted trade-offs.**
- Anyone who has the link, including someone it is forwarded to, can read and write to the event.
- Anonymous IDs are tied to a browser or device. If the organizer loses theirs (cleared site data, new device), the fix is to edit the admin list by hand. This is acceptable.
- Attendees who lose their identity lose the ability to edit their own entries. The organizer can still modify anything.

## 7. Technical Constraints

These are fixed constraints that shape the requirements, so they are recorded here. How they are applied (data model, rules, routing) is deferred to the **architecture / system design phase** (see below).

| Area | Constraint |
|---|---|
| **Front end** | Next.js, built as a **static SPA** (static export). No server-side rendering, API routes or other server runtime. |
| **Authentication** | Firebase Authentication, **anonymous sign-in only**. |
| **Data** | Firebase **Realtime Database**. Live updates for stats, poll results and similar come with it. Access is controlled by security rules. |
| **File storage** | Firebase **Cloud Storage** for the cover photo and shared photos. |
| **UI** | **Material UI (MUI)** with a custom brand theme. Visual language and palette are in `DESIGN_SYSTEM.md`. |
| **Delivery** | One-shot build. Work is tracked as a task list in a markdown file. |

### Deferred to the architecture phase
These are consequences of the constraints above, not decisions made here:
- **Event URL shape.** A static export can't pre-build a page for every event UUID, so the link needs a client-side route (e.g. a query parameter or hash) that works with the hosting setup.
- **Hosting.** Not yet specified. Firebase Hosting is the natural fit.
- **Database rules.** Express the organizer admin list, ownership checks, and "no listing of events" in Realtime Database rules, and equivalent access rules for Cloud Storage. Storage objects must not be listable or publicly guessable.
- **Data model** for the Realtime Database (events, RSVPs, potluck, posts, polls, votes) and how stats are computed client-side from it.
- **Client-side image handling.** With no server, photos must be resized and compressed on the device before upload (NFR-002). This includes common iPhone formats.
- **Organizer ID discovery.** The organizer needs a way to find their own anonymous user ID so it can be entered into the admin list (e.g. a small helper page or the Firebase console).
- **Firebase plan and cost.** Check which plan Cloud Storage requires, and set billing alerts.
- **Public client config.** The Firebase config in a static app is public, so the security rules are the only real protection (see RISK-005).

## 8. Assumptions

- This is a purpose-built, low-traffic site for family use, not a commercial multi-tenant product.
- Only the organizer creates events. Anyone with an event's link can participate.
- One cover photo belongs to the event details. Multi-photo sharing belongs to the sharing feed.
- A user can sign up for multiple potluck items, in any quantity.
- The organizer creates the initial potluck list. Attendees can add to it.
- Users have the rights to the photos they upload.
- Modern mobile and desktop browsers are supported.
- Data isn't automatically expired. Event deletion is manual and permanent.

## 9. Input Limits (proposed, generous)

The app is permissive, but sanity limits protect against accidents and abuse. These are proposed starting values, to be tuned during design:

| Input | Limit |
|---|---|
| Photo file (cover or shared) | 25 MB as selected, resized and compressed on the device before upload |
| Event title | 200 characters |
| Event location | 500 characters |
| Event description | 5,000 characters |
| Message | 5,000 characters |
| Display name | 60 characters |
| Potluck item name | 100 characters |
| Poll question / option | 300 / 200 characters |
| Options per poll | 20 |
| Headcount or quantity | Positive integer, up to 999 |
| Number of posts, photos, polls, sign-ups | No limit |

## 10. Features and Requirements

Requirements marked **(new)** come from the clarifications, and their priorities are proposed. Requirements marked *inferred* were inferred during discovery.

### 10.1 FEAT-001: Event Management (High)

Create, view and manage the details of a family get-together.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-001 | **Create Event.** The organizer creates an event with a title, date, time, location, brief description and optional cover photo. | High | inferred |
| FR-002 | **View Event Details.** Anyone with the event link can view the event details, including the cover photo. | High | user_input |
| FR-003 | **RSVP to Event.** Attendees respond Attending or Not Attending, and give a headcount if attending. | High | inferred |
| FR-004 | **Edit and Delete Event (new).** The organizer can edit or delete an event. | High | clarification |
| FR-005 | **Event Stats (new).** The event page shows live totals for headcount and potluck coverage. | High | clarification |
| FR-006 | **Share Event Link (new).** The event page offers a copy-link button and a QR code, so members can easily pass the link to each other. | Medium | clarification |

**Acceptance criteria**

*FR-001 Create Event*
- Only the organizer can create an event.
- Organizer can enter an event title.
- Organizer can select a date and time, which are interpreted and shown as Mountain Time (America/Denver). The time zone is labeled on the event.
- Organizer can enter a physical address or a virtual link as the location.
- Organizer can add a multi-line description.
- Organizer can optionally upload a cover photo.
- On creation, the event gets a UUID and a direct shareable link the organizer can copy.

*FR-002 View Event Details*
- The cover photo, title, date, time, location and description are clearly displayed.
- Users can see who has RSVP'd, with their status and headcount.

*FR-003 RSVP*
- User can select Attending or Not Attending.
- User provides a display name (see FR-023).
- If "Attending" is selected, user can specify a headcount (a positive integer, defaulting to 1).
- User can change or remove their own RSVP at any time. The organizer can change or remove anyone's.
- The organizer and other guests can see each RSVP's status and, if attending, headcount.

*FR-004 Edit and Delete Event*
- The organizer can edit any event field, including replacing or removing the cover photo.
- The organizer can delete an event after a confirmation prompt. Deletion is **permanent** and removes the event's entries (RSVPs, potluck, posts, polls, votes) and uploaded images.
- Non-organizers have no edit or delete controls, and the backend rejects such requests.

*FR-005 Event Stats*
- **Headcount:** the total attending headcount (the sum of headcounts on "Attending" RSVPs), the number of attending responses, and the number of "Not Attending" responses.
- **Potluck coverage:** for each item, the quantity needed vs. the quantity signed up for, shown as unclaimed, partially covered, covered or over-covered. Also an overall view of what's still needed.
- Stats update live as people respond.
- Stats are informational and never block an action.

*FR-006 Share Event Link*
- A copy-link control copies the event's direct URL.
- A QR code of the event URL can be displayed large enough to be scanned from another person's phone.
- The QR code is generated in the browser and has a text alternative (the URL).
- Both are available to anyone viewing the event, not just the organizer.

**Non-functional:** NFR-001 (Usability), NFR-005 (Accessibility), NFR-006 (Mobile-first).

### 10.2 FEAT-002: Potluck Coordination (High)

Participants see which food items are needed and sign up to bring something.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-007 | **Create Potluck List.** The organizer creates a list of suggested food and drink items (e.g. Appetizer, Main Dish, Dessert, Drinks) with a suggested quantity. | High | inferred |
| FR-008 | **Sign up for a Potluck Item.** Attendees sign up to bring one or more items from the list, in any quantity. | High | user_input |
| FR-009 | **Add a Custom Potluck Item.** Attendees add an item they plan to bring if it isn't on the suggested list. | Medium | inferred |
| FR-010 | **Manage Potluck Entries (new).** Users edit and remove their own sign-ups and custom items. The organizer can edit or remove any entry or list item. | High | clarification |

**Acceptance criteria**

*FR-007 Create Potluck List*
- Organizer can add items to a list for the event.
- Organizer can specify the suggested quantity needed for each item (e.g. "2" desserts).
- The list is visible to everyone with the event link.

*FR-008 Sign up*
- User can select an item and assign their name to it, specifying the quantity they will bring (default 1).
- Once signed up, the user's name and quantity are visible next to the item.
- **Sign-ups are never blocked.** The suggested quantity is guidance, not a limit. Multiple users can sign up for the same item, and one user can sign up for several items.
- The item shows how its sign-ups compare to the suggested quantity (see FR-005).

*FR-009 Custom item*
- User can enter the name of a dish they are bringing, and a quantity.
- The custom item appears on the potluck list with the user's name next to it.
- Other users can see it and sign up for the same item.

*FR-010 Manage entries*
- A user can edit the quantity of, or remove, their own sign-ups and custom items.
- The organizer can edit or remove any sign-up, custom item or suggested item.

### 10.3 FEAT-003: Photo and Message Sharing (Medium)

A space for attendees to share messages and photos before, during and after the event.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-011 | **Post a Message.** A user posts a text message to the event's message board. | High | user_input |
| FR-012 | **Post a Photo.** A user uploads and posts a photo to the message board. | High | user_input |
| FR-013 | **View Shared Content.** Users view all messages and photos in a single feed. | High | inferred |
| FR-014 | **Manage Own Posts (new).** Users edit and delete their own messages and photos. The organizer can edit or delete any. | Medium | clarification |

**Acceptance criteria**

*FR-011 Post a Message*
- User can type and post a message.
- The message appears in the event feed with the user's name and a timestamp.

*FR-012 Post a Photo*
- User can select a photo from their device's library (or camera, on a phone).
- The photo is uploaded and shown in the feed with the user's name and a timestamp.

*FR-013 View Shared Content*
- The feed displays both text messages and photos.
- Content is displayed **newest first**.

*FR-014 Manage own posts*
- A user can edit the text of their own messages and delete their own messages and photos. Edited posts are not specially marked.
- The organizer can edit or delete any post.

**Non-functional:** NFR-002 (Performance), NFR-003 (Security).

### 10.4 FEAT-004: Event Polling (Medium)

Attendees create simple polls to vote on activities, food choices or other topics.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-015 | **Create Poll.** Any attendee creates a poll with one question and two or more options. | High | inferred |
| FR-016 | **Vote on Poll.** Anyone with the link can vote on any poll. There is no limit on votes. | High | clarification |
| FR-017 | **View Poll Results.** All attendees see current results as percentages or vote counts. | High | inferred |
| FR-018 | **Manage Polls and Votes (new).** Users edit or delete their own polls and remove their own votes. The organizer can modify any. | Medium | clarification |

**Acceptance criteria**

*FR-015 Create Poll*
- User can enter a question.
- User can define at least two answer options.
- The poll appears on the event page.

*FR-016 Vote*
- User can vote for any option on any poll.
- **No one-vote-per-person limit is enforced.** A user can vote more than once, and for more than one option. Each vote is attributed to its voter so they can remove it.
- Vote counts update live.

*FR-017 Results*
- Results are displayed clearly for each option.
- It is easy to see which option is currently winning.

*FR-018 Manage polls and votes*
- The poll's creator can edit the question or options, or delete the poll. Deleting a poll deletes its votes.
- A user can remove their own votes.
- The organizer can edit or delete any poll or vote.

### 10.5 FEAT-005: Access, Identity and Roles (High)

Anonymous sign-in, link-based access and the organizer role described in section 6.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-019 | **Anonymous Authentication (new).** Visitors are signed in anonymously and automatically. Reading or writing any data requires this session. | High | clarification |
| FR-020 | **Link-Based Event Access (new).** An event is reached through a direct URL containing its UUID. Event IDs can't be queried or listed by anyone except the organizer. | High | clarification |
| FR-021 | **Organizer Role (new).** Organizer status is granted to anonymous user IDs on an admin list in the database, entered manually. Organizer-only actions are enforced server-side. | High | clarification |
| FR-022 | **Organizer Event List (new).** The organizer can see and open all events without needing to keep each link. | Medium | inferred |
| FR-023 | **Display Name (new).** Users enter a display name, remembered on their device, shown with their RSVPs, sign-ups, posts, polls and votes. | Medium | inferred |
| FR-024 | **Ownership-Based Permissions (new).** Every user-entered item records its creator. Users can create, read, update and delete their own entries. Only the organizer can modify the event or other people's entries. | High | clarification |

**Acceptance criteria**

*FR-019*
- Opening any event link signs the user in anonymously with no prompt or form.
- Requests without an authenticated session can't read or write data.

*FR-020*
- Loading an event by its UUID works for any authenticated visitor.
- Listing, searching or enumerating events is rejected for everyone except the organizer.
- The event ID is a UUID that can't be guessed.

*FR-021*
- A user whose ID is on the admin list sees organizer controls (create event, edit or delete event, moderate entries).
- A user not on the list doesn't see those controls, and the backend rejects those actions even if called directly.
- There is no UI for adding or removing organizers.

*FR-022*
- The organizer can view a list of all events and open any of them.

*FR-023*
- On first participation (RSVP, sign-up, post, poll), the user is asked for a name. The name is stored locally and prefilled afterward, and the user can change it.
- Names aren't verified or unique.

*FR-024*
- A user can edit and delete only entries they created, enforced by the backend.
- The organizer can edit and delete any entry.

## 11. Non-Functional Requirements

| ID | Category | Requirement | Acceptance criterion |
|---|---|---|---|
| NFR-001 | Usability | Intuitive for a wide range of users, including those who are not tech-savvy. | A user can create or RSVP to an event in under 1 minute with no training. The user is never asked to create an account or password. |
| NFR-002 | Performance | Images are optimized and load quickly. | p95 image load time under 2 seconds on a standard mobile connection. |
| NFR-003 | Security | Event content is accessible only to authenticated sessions that know the event link. | No data can be read or written without an anonymous authenticated session. Only the organizer can enumerate events. Organizer and ownership rules are enforced by backend rules, not UI alone. Stored images are not publicly listable. |
| NFR-004 | Privacy | The event UUID acts as the access secret. | UUIDs are not guessable, and event URLs aren't exposed through listings or search. |
| NFR-005 | Accessibility | The app meets WCAG AA. | All pages conform to WCAG 2.1 Level AA, including keyboard operation, color contrast, text alternatives for images and the QR code, and touch-friendly targets. |
| NFR-006 | Mobile-first | Designed for phone screens first, then scaled up to larger screens. | All features are fully usable at phone width. Desktop is supported but secondary. |
| NFR-007 | Brand and design | The app has a bold, friendly visual identity built on MUI: large colored blocks, large rounded corners, Open Sans type. The style is CVS-like, with no CVS branding. | Every text and background pairing meets WCAG AA (per `DESIGN_SYSTEM.md` section 2.2). No third-party logos, names or marks appear in the app. Contrast is checked by an automated test. |

## 12. Priority Summary

| Priority | Requirements |
|---|---|
| **High** | FR-001, FR-002, FR-003, FR-004, FR-005, FR-007, FR-008, FR-010, FR-011, FR-012, FR-013, FR-015, FR-016, FR-017, FR-019, FR-020, FR-021, FR-024 |
| **Medium** | FR-006, FR-009, FR-014, FR-018, FR-022, FR-023 |

## 13. Risks

| ID | Risk | Severity | Mitigation |
|---|---|---|---|
| RISK-002 | **Anonymous IDs are tied to a browser or device.** If the organizer clears site data or switches device, they lose organizer status. Attendees lose the ability to edit their own entries. | Low | Accepted. The admin list is edited by hand to restore the organizer. The organizer can modify any entry. |
| RISK-003 | **A leaked or forwarded link gives access to anyone**, including reading everything and posting spam or inappropriate content. | Medium | Unguessable UUIDs, organizer deletion of any content, and deletion of the whole event. Accepted by design. |
| RISK-004 | **Open uploads.** Anyone with the link can upload photos, creating a storage cost and abuse risk. | Low to medium | Generous but real file-size and type limits (section 9), client-side compression, organizer moderation. |
| RISK-005 | **Security rules are the only real protection.** The app is a static SPA with public Firebase config, so a mistake in the database or storage rules (admin check, ownership, event enumeration, storage listing) exposes data. | Medium | Treat the rules as a first-class deliverable. Test them directly as unauthenticated, attendee and organizer identities. |
| RISK-006 | **Unlimited voting skews polls.** Because voting is unrestricted, results can be inflated by repeated votes. | Low | Accepted by design for a family audience. Users and the organizer can remove votes. |

*Risk IDs follow the original numbering. RISK-001 (race condition on the last potluck slot) was retired in v0.2 when sign-up caps were removed.*

## 14. Items to Confirm

1. **Voting interpretation (FR-016).** I read "let anyone with the link vote" as no limit on how many times or for how many options a person can vote. If you want one vote per person that can still be changed, say so and I'll adjust.
2. **QR code placement (FR-006).** You asked for QR code capability "for polls" so members can share the link. Polls don't have their own link, so I attached the QR code and copy-link to the event page, which shares the link members need. If you want a link straight to a specific poll, that's a small addition.
3. **WCAG version.** I assumed WCAG 2.1 AA. Change it to 2.2 AA if you prefer.
4. **Hosting.** Not specified. I assumed Firebase Hosting for the architecture phase.

## 15. Next Steps

1. **Confirm the items in section 14.**
2. **Architecture / system design.** Cover the items under "Deferred to the architecture phase" in section 7: event URL shape, data model, security rules, image handling, hosting, organizer ID discovery.
3. **Task list.** Break the work into a markdown task list, ordered for a one-shot build.
4. **Build**, working through the task list.

---

## Appendix A: ID Map (v0.2 to v0.3)

IDs were renumbered to remove gaps left by earlier removed features.

| Feature | Old | New |
|---|---|---|
| Event Management | FEAT-001 | FEAT-001 |
| Potluck Coordination | FEAT-002 | FEAT-002 |
| Photo and Message Sharing | FEAT-003 | FEAT-003 |
| Event Polling | FEAT-006 | FEAT-004 |
| Access, Identity and Roles | FEAT-007 | FEAT-005 |

| Requirement | Old | New |
|---|---|---|
| Create Event / View Event Details / RSVP | FR-001 / 002 / 003 | FR-001 / 002 / 003 |
| Edit and Delete Event | FR-024 | FR-004 |
| Event Stats | FR-025 | FR-005 |
| Share Event Link | n/a | FR-006 |
| Create Potluck List / Sign up / Custom Item | FR-004 / 005 / 006 | FR-007 / 008 / 009 |
| Manage Potluck Entries | FR-026 | FR-010 |
| Post Message / Post Photo / View Shared Content | FR-007 / 008 / 009 | FR-011 / 012 / 013 |
| Manage Own Posts | FR-027 | FR-014 |
| Create Poll / Vote / View Results | FR-015 / 016 / 017 | FR-015 / 016 / 017 |
| Manage Polls and Votes | FR-028 | FR-018 |
| Anonymous Auth / Link Access / Organizer Role | FR-018 / 019 / 020 | FR-019 / 020 / 021 |
| Organizer Event List / Display Name / Ownership Permissions | FR-021 / 022 / 023 | FR-022 / 023 / 024 |
