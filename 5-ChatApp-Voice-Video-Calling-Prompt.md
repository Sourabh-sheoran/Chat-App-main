# ChatApp — Feature: Voice & Video Calling

## Role
Act as a senior full-stack engineer working on an existing MERN + Socket.IO chat app. Implement **only this one feature**: 1:1 voice and video calling using WebRTC, with Socket.IO used purely for signaling.

## Project Context
- **Stack:** Express + MongoDB (Mongoose) + Socket.IO backend, React (Vite) + Tailwind + DaisyUI + Zustand frontend.
- Relevant existing files: `backend/src/lib/socket.js` (already tracks online users via a `userSocketMap`), `frontend/src/store/useAuthStore.js` (holds the socket connection).
- Assumes the **connection/privacy system** already exists — calling should only work between accepted connections.

## How WebRTC calling works here (read before building)
Socket.IO is **only used to exchange setup information** (who's calling whom, connection details) between the two browsers — the actual audio/video stream flows **directly between the two users' devices** (peer-to-peer), not through your server. This keeps your server load low regardless of call volume, but it does mean:
- A **STUN server** is needed to help each device discover its public network address — a free public one (`stun:stun.l.google.com:19302`) works for initial testing.
- Some networks (strict corporate firewalls, certain mobile carriers, some routers) block direct peer-to-peer connections entirely — for those cases a **TURN server** is needed to relay the media instead. This is a known limitation to flag, not something to silently skip: mention in your summary that calls may fail to connect for some users behind restrictive NATs until a TURN server is added, and that free public TURN servers are unreliable — a self-hosted `coturn` server or a paid service (e.g. Twilio, Cloudflare) would be needed for production reliability.

## What to build

### Backend (signaling only)
In `backend/src/lib/socket.js`, add these Socket.IO events, relayed by looking up the target user's socket id in the existing `userSocketMap`:
- `call:offer` — caller sends their WebRTC offer + call type (`voice`/`video`) to the target user.
- `call:answer` — callee sends their WebRTC answer back to the caller.
- `call:ice-candidate` — both sides exchange ICE candidates as they're discovered.
- `call:reject` — callee declines.
- `call:end` — either side hangs up.
- If the target user isn't in `userSocketMap` (offline), immediately emit a `call:unavailable` event back to the caller instead of waiting for a timeout.

Optional: create `backend/src/models/call.model.js` to log call history:
```
callerId: ObjectId ref User
receiverId: ObjectId ref User
type: enum ["voice", "video"]
status: enum ["missed", "answered", "declined"]
startedAt: Date
endedAt: Date
```
Log an entry when a call ends or is missed/declined, and add a simple `GET /api/calls/history` endpoint if you want a call log UI (optional — confirm with the user before adding UI for this, keep scope to calling itself first).

### Frontend
- Create `frontend/src/store/useCallStore.js` (Zustand) managing call state: `idle | ringing-outgoing | ringing-incoming | connected`, the active `RTCPeerConnection`, local/remote media streams, and mute/camera-toggle state.
- Create `frontend/src/components/CallModal.jsx`:
  - **Outgoing call:** shown right after the user taps a call/video-call button in `ChatHeader.jsx` — shows the callee's name/avatar and a ringing state, with a cancel button.
  - **Incoming call:** shown to the callee when a `call:offer` arrives — accept/reject buttons, ringtone/vibration if easy to add.
  - **In-call UI:** local video (small, draggable/corner) + remote video (full), mute toggle, camera on/off toggle, end-call button, and a "minimize" option to shrink the call to a small floating widget so the user can keep browsing the app while on a call.
- Use `navigator.mediaDevices.getUserMedia({ audio: true, video: type === "video" })` to get local media, and standard `RTCPeerConnection` setup with the STUN server config for the peer connection.
- Add call buttons (phone icon, video icon) to `ChatHeader.jsx`, only enabled/visible for accepted connections.

## Technical constraints
- No calling between non-connected users — check this server-side before relaying any `call:offer`.
- Reuse the existing Socket.IO connection already established in the app (don't open a second socket connection just for calls).
- Tailwind + DaisyUI for UI chrome around the call (buttons, modal frame) — the video elements themselves just need correct sizing/aspect-ratio handling.
- Test with two browser tabs (or two devices on the same WiFi) first. Cross-network calling (different WiFi/mobile data on each end) may fail without a TURN server — this is expected at this stage, not a bug to chase down yet.
- Always release the camera/microphone (`stream.getTracks().forEach(track => track.stop())`) when a call ends or the modal closes, to avoid the browser tab holding the camera/mic indefinitely.

## Deliverable format
1. Backend: new/modified socket event handlers, optional call model + history route.
2. Frontend: `useCallStore.js`, `CallModal.jsx`, updated `ChatHeader.jsx`.
3. Manual test steps (place a voice call and a video call between two connected accounts in two browser tabs on the same network, confirm mute/camera-toggle/end-call work, confirm camera/mic are released after hanging up).
4. Explicit note in the summary about the STUN/TURN limitation described above.
