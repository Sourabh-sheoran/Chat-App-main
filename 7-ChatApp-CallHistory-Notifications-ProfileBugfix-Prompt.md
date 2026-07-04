# ChatApp — Feature: Call History, Notification Sounds, Notification Bell & Profile Picture Fix

## Role
Act as a senior full-stack engineer working on an existing MERN + Socket.IO chat app. This brief covers **four related but separate items** — implement and test them one at a time, in this order, not all at once.

## Project Context
- **Stack:** Express + MongoDB (Mongoose) + Socket.IO backend, React (Vite) + Tailwind + DaisyUI + Zustand frontend, Cloudinary for media.
- Relevant existing files: `backend/src/lib/socket.js`, `backend/src/controllers/auth.controller.js` (`updateProfile`), `frontend/src/pages/ProfilePage.jsx`, `frontend/src/components/Navbar.jsx`, `frontend/src/store/useAuthStore.js`, `frontend/src/store/useChatStore.js`.
- Assumes the calling feature (voice/video via WebRTC + Socket.IO signaling) already exists — this brief adds history + sound on top of it. If calling isn't built yet, build the calling feature first (see the separate calling brief) before this one.

---

## Item 1: Call History

### Backend
- Create `backend/src/models/call.model.js` if it doesn't already exist:
  ```
  callerId: ObjectId ref User, required
  receiverId: ObjectId ref User, required
  type: enum ["voice", "video"], required
  status: enum ["missed", "answered", "declined"], required
  startedAt: Date
  endedAt: Date, optional (set when call actually connects/ends)
  duration: Number (seconds, computed from startedAt/endedAt when both exist)
  ```
- In `lib/socket.js`, log a `Call` document at the right moments:
  - When a call is answered → status `"answered"`, `startedAt` set.
  - When the callee never answers within a timeout, or explicitly rejects → status `"missed"` or `"declined"`.
  - When either side ends an active call → set `endedAt`, compute `duration`.
- Add `backend/src/controllers/call.controller.js` + `backend/src/routes/call.route.js`, mounted at `/api/calls`, behind `protectRoute`:
  - `GET /api/calls/history` — return the logged-in user's calls (as caller or receiver), most recent first, populated with the other user's name/avatar, paginated (e.g. 20 per page).
  - `DELETE /api/calls/:id` — remove a single entry from the user's own call history view (soft: doesn't need to delete for the other party too — your call, but state the decision).

### Frontend
- Add a "Calls" tab/section (in `Sidebar.jsx` or a new page, whichever fits the existing navigation pattern) listing call history: avatar, name, call type icon (voice/video), missed calls shown in red/highlighted, timestamp, duration for answered calls, and a call-back button.
- When viewing a specific conversation, optionally show inline call-event entries in the message timeline too (e.g. "Missed video call" as a system-style line) if that fits the existing `ChatContainer.jsx` message rendering — otherwise keep it to the dedicated Calls tab only, your call, but state the decision.

---

## Item 2: Call Ringtone Sound
- Add a ringtone audio file (royalty-free) to `frontend/public/sounds/ringtone.mp3` (or similar).
- Play it on loop on the **callee's** side the moment an incoming call (`call:offer`) arrives, stop it the moment the call is answered, rejected, or the caller cancels.
- Play a shorter "outgoing ring" tone on the **caller's** side while waiting for the callee to answer (optional but matches real call apps), stop it once answered/rejected/timed out.
- Respect the browser's autoplay policies — audio may need to be triggered by a user gesture on first load; handle the case where autoplay is blocked gracefully (don't throw an unhandled error).
- Add a mute/vibrate-only fallback: if the user has previously muted call sounds in this session, don't play the ringtone (store this preference in memory/localStorage, not a big feature, just a toggle in `CallModal.jsx` or settings).

---

## Item 3: Message Notification Sound + Notification Bell Badge

### Notification sound
- Add a short notification sound file to `frontend/public/sounds/notification.mp3`.
- Play it when a new message arrives via Socket.IO **and** the conversation with that sender is not currently the open/active chat (don't play a sound for messages in the chat window you're already looking at — that's redundant and annoying).
- Respect the same autoplay-policy handling as the ringtone.
- Add a mute-notifications toggle (e.g. in `SettingsPage.jsx`) that disables this sound, persisted so it survives a refresh (localStorage is fine here — it's a preference, not sensitive data).

### Notification bell with unseen indicator
- Add a bell icon in `Navbar.jsx` (if not already present) showing a **badge with the count of unseen messages** (sum across all conversations with unread messages), updating live via Socket.IO as new messages arrive — no page refresh needed.
- Clicking the bell opens a dropdown/panel listing conversations with unseen messages: avatar, name, last message preview, time, all ordered by most recent.
- **Sidebar conversation list** (`Sidebar.jsx`): each contact row with unseen messages should visually stand out — e.g. bold name/last-message text, a small unread-count badge or dot next to that contact, similar to how WhatsApp/Instagram DM lists show unread conversations. Currently (per your description) the sidebar doesn't visually distinguish unseen messages — this needs to be added.
- Mark messages as "seen" (clear the unread indicator for that conversation) when the user actually opens/views that conversation, not just when they receive it — emit a `message:seen` Socket.IO event so the sender's UI can also reflect a "seen" status if that's already part of the app (only add seen-receipts for the sender if this doesn't already exist and is in scope — otherwise just handle the receiver-side unread-count clearing).
- Backend: you'll likely need an `isRead`/`seenAt` field on `message.model.js` if it doesn't already exist, plus a lightweight `GET /api/messages/unread-count` endpoint (or compute it from existing message queries) to support the badge count on initial page load (before any new Socket.IO events arrive).

---

## Item 4: Fix — Profile Pictures Not Being Added

This is a **bug fix**, not a new feature. Investigate before changing code — don't guess-fix blindly. Suggested places to check, in order:

1. **Frontend (`frontend/src/pages/ProfilePage.jsx`):** confirm the selected file is actually being read and converted (commonly via `FileReader.readAsDataURL`) into a base64 string before being sent to the backend — log/inspect what's actually being sent in the network request payload.
2. **API call:** confirm the update-profile request is hitting the correct endpoint with the image data in the request body, and that the request isn't silently failing (check the browser Network tab for the actual response — is it a 200, or an error being swallowed somewhere?).
3. **Backend (`backend/src/controllers/auth.controller.js`, `updateProfile`):** confirm it's correctly receiving `profilePic` from `req.body`, correctly calling Cloudinary's upload function, correctly awaiting the upload result, and correctly saving the returned `secure_url` to the user document (a common bug here is not awaiting the Cloudinary promise, or saving the wrong field from the response).
4. **Cloudinary config (`backend/src/lib/cloudinary.js`):** confirm the environment variables (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) are actually being loaded correctly at runtime in the deployed environment (this is a common cause — works locally with a `.env` file but fails in production if the hosting platform's environment variables weren't set correctly).
5. **Frontend refresh after update:** confirm that after a successful upload, the frontend actually updates its local user state (Zustand `useAuthStore`) with the new `profilePic` URL, rather than the UI just not re-rendering with the new image even though the backend saved it correctly.

Report back which of these was the actual root cause once found, then fix only that, rather than rewriting the whole upload flow speculatively.

---

## Deliverable format (per item, one at a time)
1. Backend changes (models, controllers, routes, socket events).
2. Frontend changes (components, store updates).
3. Manual test steps to verify before moving to the next item.
4. For Item 4 specifically: state the actual root cause found, not just "fixed it."
5. Any new dependencies/assets added (sound files, etc.) and their source/license if using free sound assets.

## Explicitly avoid
- Playing notification/ringtone sounds for the user's own actions (e.g. don't play a "new message" sound when the user sends a message themselves).
- Counting messages in the currently-open conversation as "unseen."
- Rewriting the entire profile-upload flow for Item 4 before confirming the actual root cause.
