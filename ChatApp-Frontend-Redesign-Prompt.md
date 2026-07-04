# ChatApp — Premium Frontend Redesign Brief

## Role
Act as a senior frontend/UI designer-developer at a boutique product studio. You are redesigning a real-time chat application's frontend to feel premium, distinctive, and production-grade — not like a generic AI-generated chat template.

## Project Context
- **Stack:** React (Vite), Tailwind CSS, DaisyUI, Zustand (state), Socket.IO-client (real-time), Axios
- **Location:** `frontend/src`
- **Existing components to redesign (keep filenames, rewrite internals/styles):**
  - `components/Navbar.jsx`
  - `components/Sidebar.jsx`
  - `components/ChatHeader.jsx`
  - `components/ChatContainer.jsx`
  - `components/MessageInput.jsx`
  - `components/NoChatSelected.jsx`
  - `components/AuthImagePattern.jsx`
  - `components/skeletons/MessageSkeleton.jsx`, `SidebarSkeleton.jsx`
  - `pages/LoginPage.jsx`, `SignUpPage.jsx`, `HomePage.jsx`, `ProfilePage.jsx`, `SettingsPage.jsx`
- **Do not change:** API calls, Zustand store logic (`store/useAuthStore.js`, `useChatStore.js`, `useThemeStore.js`), socket connection logic, routing in `App.jsx`, backend code. This is a **visual/UX redesign only** — all existing props, state, and data flow must keep working.

## Design Direction

Before writing any code, produce a short design plan (in your own working notes, then summarize back to me) covering:

1. **Palette** — 4-6 named hex values. Avoid the generic AI-design defaults: no warm cream + terracotta (#D97757-style) combo, no plain near-black + single neon-green/vermilion accent, no default DaisyUI theme colors unchanged. Pick a palette that feels intentional for a *real-time conversation product* — consider what "presence," "liveness," and "trust" look like visually.
2. **Typography** — a display/heading face used with restraint (for names, headers, empty states) + a highly legible body/UI face (for message text, timestamps, inputs). Define a type scale (sizes/weights) for: app title, contact names, message text, timestamps, form labels, buttons.
3. **Layout concept** — describe the three-pane chat shell (sidebar / conversation / header+input) as a layout decision, not a Bootstrap-default. Consider: sidebar width and density, how online/offline status reads at a glance, how the message bubbles differentiate sent vs. received without relying on the obvious "blue right bubble, grey left bubble" cliché, how the composer (MessageInput) feels distinct rather than a bare text box + send icon.
4. **Signature element** — one memorable, deliberate visual detail this app will be recognized by (e.g. a distinctive online-status treatment, a distinctive message-bubble shape/tail, a distinctive empty-state illustration approach, a distinctive way active conversations are highlighted in the sidebar). Keep everything else quiet and disciplined around it.

Then critique your own plan: would this look identical if you designed it for any other generic chat app brief? If yes, revise until it's specific to this product.

## Screens/states to cover
- **Auth screens** (Login, Sign up) — currently split-panel with `AuthImagePattern`; feel free to redesign the pattern/illustration side entirely.
- **Empty state** (`NoChatSelected`) — should feel intentional, not a placeholder.
- **Sidebar** — contact list with online/offline indicators, search/filter if reasonable, active-conversation highlight.
- **Chat header** — contact name, status, avatar.
- **Message thread** (`ChatContainer`) — sent vs. received bubbles, timestamps, image messages, day dividers if you add them.
- **Message composer** (`MessageInput`) — text input + image attach + send.
- **Loading states** — restyle the two skeleton components to match the new visual language.
- **Settings / Profile pages** — theme picker and profile editor, restyled to match.

## Technical constraints
- Tailwind utility classes only (already configured); it's fine to extend `tailwind.config.js` with custom colors/fonts/keyframes if needed.
- Keep DaisyUI as the base if convenient, but override/theme it rather than leaving default DaisyUI look untouched — or drop DaisyUI classes in favor of custom Tailwind where it serves the design better. Your call, but justify it.
- Fully responsive down to mobile (this is a chat app — mobile usage is primary, not an afterthought). On small screens, sidebar and conversation should not both try to show at once.
- Respect `prefers-reduced-motion` for any transitions/animations.
- Visible keyboard focus states on all interactive elements (inputs, buttons, contact list items).
- Real-time UI details matter: make the online/offline indicator, "typing," and message-sent states feel alive without being gimmicky.
- Any animation should be purposeful (message arrival, sidebar active-state change, send button feedback) — not decorative motion for its own sake.

## Deliverable format
1. Design plan summary (palette, type, layout, signature element) — short, in prose.
2. Updated `tailwind.config.js` (if extended).
3. Rewritten component/page files listed above, production-ready.
4. A short list of any new dependencies added (icon libraries, fonts via Google Fonts/local, etc.), if any.

## Explicitly avoid
- Generic AI-chat-template look (default DaisyUI "chat bubble" component untouched, default Tailwind blue-500 primary, Inter font with no pairing, unstyled default browser scrollbars).
- Overdesigning: this is still a chat app people use daily — legibility and information density in the message thread and sidebar come first. Spend the "boldness budget" on the signature element only.
- Changing any business logic, API contracts, or state management.
