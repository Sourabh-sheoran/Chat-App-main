# ChatApp — Feature: Search Suggestions (Autocomplete)

## Role
Act as a senior full-stack engineer working on an existing MERN + Socket.IO chat app. Implement **only this one feature**: live search suggestions when finding people to connect with.

## Project Context
- **Stack:** Express + MongoDB (Mongoose) + Socket.IO backend, React (Vite) + Tailwind + DaisyUI + Zustand frontend.
- **Backend:** `backend/src/models`, `controllers`, `routes`.
- **Frontend:** `frontend/src/pages`, `components`, `store`.
- Assumes the **username + friend-request connection system** already exists, with a search endpoint like `GET /api/connections/search?username=xyz` that returns matching users with a `relationshipStatus` field (`none | pending_sent | pending_received | connected`).

## What to build

### Backend
- Improve the existing search endpoint (or create it if missing) so results are ranked by relevance, not just any partial match:
  1. Exact username match first
  2. Prefix matches next (username starts with query)
  3. Contains matches last (query appears anywhere in username)
- Limit to 10 results per request.
- Case-insensitive matching.
- Exclude the logged-in user from their own search results.

### Frontend
- In the "Find people" search UI, make the input **debounced** (300ms) so it doesn't fire a request on every keystroke.
- Show a live dropdown of suggestions below the input as the user types, each row showing: avatar, username, full name, and the correct action button based on `relationshipStatus` (Add / Pending / Accept / Message).
- Support keyboard navigation: Arrow Up/Down to move through suggestions, Enter to select, Escape to close.
- If the query matches an existing accepted connection (someone already in the user's chat list), show that result first, before hitting the network search — feels instant for people the user already talks to.
- Show a small loading spinner in the input while a search request is in flight, and a "No users found" state when there are zero results.

## Technical constraints
- Reuse the existing Zustand store pattern (extend `useConnectionStore.js` if it exists, or `useAuthStore.js`) — don't invent a new state pattern.
- Tailwind + DaisyUI for styling, consistent with the rest of the app.
- Mobile-responsive: the suggestion dropdown should work well on small screens (full-width, touch-friendly row height).

## Deliverable format
1. Any backend route/controller changes.
2. Frontend component/store changes.
3. Manual test steps to verify it works (e.g. "type 2 characters of a friend's username, confirm they appear first").
4. Any new dependencies added, if any (should be minimal/none for this feature).
