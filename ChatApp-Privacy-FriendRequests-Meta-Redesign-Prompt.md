# ChatApp — Friend Request Privacy System + Meta-Style Frontend

## Role
Act as a senior full-stack engineer + product designer. You're adding a **privacy/connection layer** to an existing MERN + Socket.IO chat app (like Instagram's follow-request model: no one can message a stranger — they must send a connect request, the other person accepts, only then can they chat), and redesigning the frontend with a **Meta/Facebook-style visual language**.

## Project Context
- **Stack:** Express + MongoDB (Mongoose) + Socket.IO backend, React (Vite) + Tailwind + DaisyUI + Zustand frontend.
- **Backend location:** `backend/src` — models in `models/`, controllers in `controllers/`, routes in `routes/`, sockets in `lib/socket.js`.
- **Frontend location:** `frontend/src` — pages in `pages/`, components in `components/`, state in `store/`.
- **Current relevant files (read these before changing anything):**
  - `backend/src/models/user.model.js` — currently only `email`, `fullName`, `password`, `profilePic`. **No username field exists yet.**
  - `backend/src/models/message.model.js`
  - `backend/src/controllers/auth.controller.js` (signup/login/updateProfile/checkAuth)
  - `backend/src/controllers/message.controller.js` — `getUsersForSidebar` currently returns **every user in the database** except yourself, and `sendMessage`/`getMessages` have **no connection check** — this is exactly the gap we're closing.
  - `backend/src/routes/auth.route.js`, `backend/src/routes/message.route.js`
  - `backend/src/lib/socket.js` — tracks online users via `userSocketMap`.
  - `frontend/src/store/useAuthStore.js`, `useChatStore.js`
  - `frontend/src/components/Sidebar.jsx`, `ChatContainer.jsx`, `ChatHeader.jsx`, `Navbar.jsx`

## Part 1 — Backend: Username + Friend Request System

### 1. Add unique usernames
- Add a `username` field to `user.model.js`: `type: String, required: true, unique: true, lowercase: true, trim: true, minlength: 3, maxlength: 20, match: /^[a-z0-9_.]+$/`.
- Update `signup` in `auth.controller.js` to accept and validate `username` (check uniqueness, return a clear "username already taken" error), and update `SignUpPage.jsx` to collect it.
- Add a `GET /api/auth/check-username/:username` route + controller for live availability checking on the frontend (debounced) — return `{ available: true/false }`.

### 2. New `Connection` model (friend request system)
Create `backend/src/models/connection.model.js`:
```
requesterId: ObjectId ref User, required
recipientId: ObjectId ref User, required
status: enum ["pending", "accepted", "rejected"], default "pending"
timestamps: true
```
Add a compound unique index on `(requesterId, recipientId)` to prevent duplicate requests. Consider also blocking a reverse duplicate (A→B pending while B→A pending) — resolve that case as auto-accept, your call, but state the decision.

### 3. New connection routes/controller
Create `backend/src/controllers/connection.controller.js` + `backend/src/routes/connection.route.js`, mounted at `/api/connections`, all behind `protectRoute`:
- `POST /request/:username` — send a connect request by **username** (not id) so users search/add by unique handle, like Instagram.
- `GET /pending` — incoming requests awaiting my response.
- `GET /sent` — outgoing requests I've sent, still pending.
- `PUT /accept/:requestId`
- `PUT /reject/:requestId`
- `DELETE /remove/:connectionId` — unfriend/disconnect an accepted connection.
- `GET /search?username=xyz` — search users by partial username match, **excluding** existing connections/pending requests/self from needing to know status client-side (return each result with a `relationshipStatus` field: `none | pending_sent | pending_received | connected`).

### 4. Lock down existing messaging endpoints
This is the core privacy requirement — **enforce it server-side, not just in the UI**:
- `getUsersForSidebar` in `message.controller.js` must be rewritten to return **only users with an `accepted` Connection** to the logged-in user (not all users in the DB).
- `sendMessage` and `getMessages` must check that an `accepted` Connection exists between `req.user._id` and the target `id` before proceeding — return `403 Forbidden` with a clear message like `"You must be connected to message this user"` if not.
- Add this check as a small reusable helper, e.g. `isConnected(userIdA, userIdB)` in a shared lib file, so it's not duplicated.

### 5. Socket.IO updates
- Emit a `connectionRequest` event to the recipient's socket (if online) when a request is sent, so their UI can show it live without a refresh.
- Emit a `connectionAccepted` event to the requester's socket when accepted, so their sidebar updates live.
- Keep the existing `getOnlineUsers` presence behavior intact.

## Part 2 — Frontend: Add/Requests UI + Meta-Style Redesign

### New UI flows to build
1. **Find people / Add connection** — a search screen/modal (by username) with an "Add" / "Request Sent" / "Accept" / "Message" button per result, reflecting `relationshipStatus` from the search endpoint.
2. **Requests inbox** — a bell/notifications-style entry point (in `Navbar.jsx`) showing pending incoming requests with Accept/Reject actions, and a separate view or tab for outgoing pending requests.
3. **Sidebar** (`Sidebar.jsx`) — now only ever lists accepted connections (backend already enforces this) — update the UI copy/empty-state accordingly ("No connections yet — find people to start chatting").
4. **Profile** — display the user's own `@username` prominently (profile page, navbar, chat header).

### Visual direction: Meta/Facebook-style
Design language cues to follow (adapt tastefully, don't just clone):
- **Palette:** Meta's signature blue as a primary action color (buttons, links, active states), paired with clean white/very-light-grey surfaces and near-black text — high contrast, high legibility, minimal decoration. Pick your own exact hex values in this spirit rather than copying Meta's brand blue exactly (name 4-6 hex values and justify them).
- **Typography:** a clean, rounded-ish humanist sans-serif for UI text (system-ui/Segoe/Helvetica-adjacent stack is fine), tight and confident type scale, no display/serif flourishes — this style is about clarity and speed, not personality-driven typography.
- **Layout:** rounded cards, soft shadows, pill-shaped buttons, circular avatars with a clean online-status dot, dense-but-breathable spacing typical of Meta products (Messenger/Facebook), left rail navigation feel.
- **Components to specifically nail:** the connect-request button states (Add → Pending → Message), notification bell with unread badge count, request list rows (avatar + name + username + Accept/Reject as small pill buttons).

### Technical constraints
- Tailwind + DaisyUI stays the base; extend `tailwind.config.js` for the Meta-style palette if needed.
- Fully responsive; requests/search should work well as a modal on desktop and a full-screen view on mobile.
- Keyboard accessible (focus states, Escape closes modals).
- Reuse Zustand pattern already in the codebase — add a `useConnectionStore.js` (or extend `useAuthStore.js`) rather than inventing a new state pattern.
- Don't break existing message-sending UI/flow for already-connected users — it should look and feel the same, just restyled.

## Deliverable format
1. Brief summary of backend schema/route changes made.
2. All new/modified backend files (models, controllers, routes, socket updates).
3. Design plan summary (palette, type, layout, signature element) for the Meta-style direction.
4. All new/modified frontend files (new Search/Requests components, restyled existing components).
5. List any new npm dependencies added on either side, if any.

## Explicitly avoid
- Client-side-only privacy checks (must be enforced in the Express routes/controllers).
- Letting `getUsersForSidebar`, `getMessages`, or `sendMessage` work for non-connected users under any code path.
- A generic AI-chat-template look — this should read as a deliberate Meta-inspired system, not default DaisyUI components left untouched.
