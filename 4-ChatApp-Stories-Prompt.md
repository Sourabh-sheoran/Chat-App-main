# ChatApp — Feature: Stories (24-Hour Disappearing Posts)

## Role
Act as a senior full-stack engineer working on an existing MERN + Socket.IO chat app. Implement **only this one feature**: Instagram/WhatsApp-style "Stories" that disappear after 24 hours.

## Project Context
- **Stack:** Express + MongoDB (Mongoose) backend, React (Vite) + Tailwind + DaisyUI + Zustand frontend, **Cloudinary** for media storage.
- Relevant existing files: `backend/src/models/`, `backend/src/lib/cloudinary.js`, `frontend/src/components/Sidebar.jsx`, `frontend/src/pages/HomePage.jsx`.
- Assumes the **username + friend-request connection system** already exists — a user's stories should only be visible to their accepted connections.

## What to build

### Backend
1. Create `backend/src/models/story.model.js`:
   ```
   userId: ObjectId ref User, required
   mediaUrl: String, required
   mediaType: enum ["image", "video"], required
   caption: String, optional
   viewers: [ObjectId ref User], default []
   createdAt: Date, default Date.now
   expiresAt: Date, required (set to createdAt + 24 hours)
   ```
   Add a MongoDB **TTL index** on `expiresAt` with `expireAfterSeconds: 0` so MongoDB automatically deletes expired stories — don't rely on manual cleanup logic.

2. Create `backend/src/controllers/story.controller.js` + `backend/src/routes/story.route.js`, mounted at `/api/stories`, all behind the existing `protectRoute` middleware:
   - `POST /api/stories` — upload media to Cloudinary (image or short video), create the story document.
   - `GET /api/stories/feed` — return stories from the logged-in user's **accepted connections only** (plus their own), grouped by user, most recent first. Include an `isViewed: boolean` per story based on whether the logged-in user's id is in `viewers`.
   - `POST /api/stories/:id/view` — add the logged-in user's id to `viewers` if not already present (no-op if already viewed).
   - `DELETE /api/stories/:id` — only the story's owner can delete it early.
   - `GET /api/stories/:id/viewers` — owner-only endpoint, returns the list of users who viewed it (name + avatar + view timestamp if easy to add).

3. Enforce the connection check server-side in `GET /feed` — never return a story belonging to a user who isn't an accepted connection (or the requester themself).

### Frontend
- Add a horizontal scrollable row of story avatars at the top of `Sidebar.jsx` (or `HomePage.jsx`, whichever fits the existing layout better): each avatar has a colored ring if it has unviewed stories, a grey/muted ring if all viewed, and a "+" button on the current user's own avatar to add a new story.
- Build a full-screen story viewer component: tap right side to advance, tap left side to go back, auto-advances after a few seconds per story, progress bars at the top (like Instagram), swipe-down or X button to close.
- "Add story" flow: pick an image or short video (or reuse the camera if the app has camera access elsewhere), optional caption text, upload, then it appears in the story row.
- Owner viewing their own story should see a "Viewed by X people" indicator, tappable to see the viewer list.
- Call `POST /api/stories/:id/view` automatically when a story is opened/displayed in the viewer (not on hover, only when actually viewed).

## Technical constraints
- Reuse the existing Zustand pattern — add a new `useStoryStore.js` rather than overloading `useChatStore.js`.
- Stories are visible **only** between accepted connections — this must be enforced in the backend query, not just hidden in the UI.
- Tailwind + DaisyUI styling, consistent with the rest of the app.
- Mobile-first: the story viewer especially needs to feel native/full-screen on mobile, since this is how most users will consume stories.
- Handle both image and short video uploads; if video, keep a reasonable duration/size limit (e.g. 30 seconds, mention the limit you chose).

## Deliverable format
1. Backend: new model, controller, routes, TTL index confirmation.
2. Frontend: story row component, story viewer component, add-story flow, new Zustand store.
3. Manual test steps (post a story from account A, confirm account B — an accepted connection — sees it and can view it, confirm a non-connected account C cannot see it, confirm it disappears after the TTL in a shortened test window if you temporarily reduce `expiresAt` for testing).
4. Any new dependencies added, if any.
