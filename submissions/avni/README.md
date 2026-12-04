# SyncPulse P2P — Decentralised Collaborative Study Room & Flashcard Deck

- **Submitted by:** Avni (Individual Submission)
- **SAP ID:** `590027871`
- **Live Application:** [https://avnimehtaaaaaaa.github.io/P2P_App/submissions/avni/](https://avnimehtaaaaaaa.github.io/P2P_App/submissions/avni/)

---

## What the App Does & How to Use It
**SyncPulse P2P** is a serverless, peer-to-peer collaborative study workspace built on WebRTC. Students in the same study room can co-create interactive revision flashcards and discuss concepts in real time without any central server or database storing their data.

### How to Use
1. Open the live link on two devices (or two browser windows).
2. Enter your **Display Name**, type or generate a **Secret Room Code**, and optionally set a **Room Encryption Password**.
3. Click **Connect Peer-to-Peer**, then click **Copy Invite Link** and open it on the second device.
4. Add flashcards on the left panel (click any card to flip between Question and Answer) and chat on the right panel—all updates travel directly between browsers and persist offline across refreshes.

<!-- Replace with your uploaded screenshots after testing on two devices:
![SyncPulse P2P Room Connection](screenshot-1.png)
![SyncPulse P2P Flashcards and Chat Sync](screenshot-2.png)
-->

---

## Libraries & Services Used
- **[Trystero (`v0.26.0`)](https://github.com/dmotz/trystero):** Used for serverless WebRTC peer discovery and encrypted signaling over public Nostr relays.
- **Google Public STUN Servers (`stun:stun.l.google.com:19302`):** Used for NAT traversal so devices behind routers can discover their public IP/port pairs.
- **Browser Native Web APIs:** WebRTC DataChannels, IndexedDB (`navigator.storage.persist()`), Web Crypto API (`crypto.getRandomValues`), and `localStorage`.

---

## Decentralised Problems Solved (Section 3)
1. **Late joiners see no history (#1):** Whenever `room.onPeerJoin` fires, existing peers transmit their stored flashcards and messages over a dedicated `sync` action channel so late joiners immediately catch up.
2. **Data lost on refresh (#2):** All messages and flashcards are persisted locally per room in **IndexedDB** alongside `navigator.storage.persist()`, and user preferences are cached in `localStorage`.
3. **Messages in the wrong order (#3):** Because device system clocks drift, every message and flashcard carries a **Lamport Logical Clock** counter. All peers sort items deterministically by `(clock, senderId)`.
4. **Duplicate messages (#4):** Every item is assigned a globally unique deterministic ID (`${selfId}-${clock}`). Incoming items during live broadcasts or history syncs are checked against a `Map` before insertion or storage.
5. **Malicious input (#9):** All peer-supplied strings are length-bounded, validated for type, and rendered exclusively with `element.textContent` (never `innerHTML`) to prevent Cross-Site Scripting (XSS) and payload flooding.
6. **Strangers in your room (#11):** Uses a unique application namespace (`appId`), a `crypto.getRandomValues` room code generator, shareable `?room=` URL parameters, and optional password-encrypted WebRTC signaling.

---

## Five Engineering Problems Faced While Building & How They Were Solved

1. **Duplicate state when multiple peers sync a late joiner simultaneously**
  - **Why it happened:** When a third peer joined a room with two active peers, both existing peers triggered `onPeerJoin` and sent their full message/card history at the same time.
  - **What was tried:** Initially pushed incoming arrays directly into the UI list, which caused every historical message and flashcard to appear twice.
  - **Final solution:** Assigned each item a deterministic ID (`${senderId}-${lamportClock}`) and stored state in JavaScript `Map` objects keyed by ID before saving to IndexedDB, making sync merges idempotent.

2. **Messages appearing out of order across mobile and laptop devices**
  - **Why it happened:** Using `Date.now()` caused messages sent milliseconds apart to display in different orders when one device's system clock was slightly ahead of the other.
  - **What was tried:** Tried sorting by arrival order, which broke consistency whenever a peer reconnected and received synced history.
  - **Final solution:** Implemented a **Lamport Logical Clock** (`lamportClock = Math.max(localClock, remoteClock) + 1`) and sorted all items using `(clock, senderId)` so every device renders the exact same timeline.

3. **Room data bleeding across different study sessions on refresh**
  - **Why it happened:** Storing all flashcards and chat messages in a single IndexedDB store caused old cards from one room to appear when joining a different room.
  - **What was tried:** Clearing IndexedDB on page load, which defeated offline persistence across refreshes.
  - **Final solution:** Scoped the IndexedDB database name dynamically per room (`SyncPulseDB_${roomName}`) so each study room maintains isolated persistent storage.

4. **HTML injection risk from untrusted peer messages**
  - **Why it happened:** Rendering chat messages or flashcard text via `innerHTML` allowed a peer to send `<img src=x onerror=...>` or formatting tags that altered the DOM.
  - **What was tried:** Regex-stripping angle brackets (`<` and `>`), which broke legitimate programming flashcards containing `<` or `>` operators.
  - **Final solution:** Constructed every DOM node using `document.createElement` and assigned user text strictly via `.textContent`, keeping code snippets intact while neutralizing HTML execution.

5. **WebRTC connection delays behind strict NAT routers**
  - **Why it happened:** Testing between a laptop on Wi-Fi and a phone on cellular data initially stalled during ICE candidate gathering without explicit STUN configuration.
  - **What was tried:** Relying solely on default browser ICE settings, which inconsistently resolved external addresses.
  - **Final solution:** Passed explicit Google public STUN servers (`stun:stun.l.google.com:19302` and `stun1.l.google.com:19302`) into Trystero's `rtcConfig` and added a live peer-count indicator in the header.
