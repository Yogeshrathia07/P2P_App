# PeerStudy — Decentralised Peer-to-Peer Collaborative Study Platform

> **University Group Assignment — Distributed Systems & WebRTC Engineering**  
> Direct Browser-to-Browser Collaboration with Zero Central Storage

---

## 1. Project Name
**PeerStudy** (`submissions/peerstudy/`)

---

## 2. Project Overview
**PeerStudy** is a production-quality, serverless, peer-to-peer (P2P) web application engineered for student collaboration. Unlike standard collaboration applications (e.g., Slack, Discord, Microsoft Teams) that route and persist all conversations, files, and drawings on centralized cloud servers or managed database backends (Firebase, Supabase, MongoDB, Socket.IO), **PeerStudy exchanges application data directly between students' browsers using WebRTC `RTCPeerConnection` and `RTCDataChannel`**.

The static application bundle is hosted entirely on **GitHub Pages**. All chat history, room metadata, and shared files reside in local browser **IndexedDB** databases. Even if the hosting server goes offline, active peer connections continue functioning unabated.

---

## 3. Objectives
1. **Direct Decentralised Collaboration:** Enable students to create study rooms and link devices directly without central servers or message databases.
2. **Deterministic State Synchronization:** Guarantee that all peers observe identical chat ordering regardless of network transmission delay, asynchronous routing, or drifting client system clocks.
3. **Zero-Cloud Storage Privacy:** Eliminate third-party data profiling, corporate logging, and server-side tracking by storing user data exclusively on local machines.
4. **Resilient Offline Recovery:** Ensure session metadata and previous chat history survive browser page reloads without depending on central recovery APIs.
5. **Multi-Peer Mesh Support:** Support multi-user collaboration using a full-mesh WebRTC topology with real-time latency diagnostics.

---

## 4. Features
* **P2P Text Chat:** Instant end-to-end encrypted messaging with Lamport logical clock timestamps, delivery status receipts, and automatic deduplication.
* **Collaborative Vector Whiteboard:** Real-time multi-user drawing canvas featuring Pen, Eraser, Line, Rectangle, Circle, custom brush sizes, color palette, undo/redo, PNG image export, and responsive normalized coordinates $(x/W, y/H)$.
* **Direct Chunked File Sharing:** P2P file transfers supporting documents, slides, code snippets, and archives up to 50 MB, transferred in 16 KB chunks with `bufferedAmountLowThreshold` backpressure throttling.
* **Manual & QR Signalling:** Self-contained invitation tokens encoding SDP offers/answers and public STUN candidates for connection establishment across different networks without a custom signalling backend.
* **Integrated QR Camera Scanner:** Built-in webcam QR scanning and file-based QR image detection for instant mobile and desktop handshakes.
* **Late-Joiner History Synchronization:** Newly joined peers automatically request and receive previous chat history in bounded batches directly from existing peers.
* **Local Persistence (IndexedDB):** All study rooms, peer messages, and received files are preserved across browser refreshes and restarts via `peerstudy_db`.
* **Network & Diagnostic Inspector:** Live visibility into WebRTC connection states, round-trip time (RTT ping), candidate types (`host`, `srflx`, `relay`), and STUN/TURN server configuration controls.

---

## 5. Architecture Diagram

```mermaid
flowchart TD
    subgraph BrowserA["Device A (Creator / Peer A)"]
        UI_A["React 18 + Tailwind UI"]
        IDB_A[("IndexedDB\n(peerstudy_db)")]
        LClock_A["Lamport Clock"]
        CM_A["Connection Manager\n(Mesh Coordinator)"]
        PC_A["RTCPeerConnection\n(DTLS / SCTP)"]
        DC_A["RTCDataChannel"]
    end

    subgraph BrowserB["Device B (Joiner / Peer B)"]
        UI_B["React 18 + Tailwind UI"]
        IDB_B[("IndexedDB\n(peerstudy_db)")]
        LClock_B["Lamport Clock"]
        CM_B["Connection Manager\n(Mesh Coordinator)"]
        PC_B["RTCPeerConnection\n(DTLS / SCTP)"]
        DC_B["RTCDataChannel"]
    end

    subgraph Infrastructure["Zero-Server Signalling & Discovery"]
        STUN["Public STUN Servers\n(Google / Cloudflare / Mozilla)"]
        QR["QR Code / Token Clipboard\n(SDP + ICE Candidates)"]
        TURN["Optional TURN Relay\n(Symmetric NAT Fallback)"]
    end

    %% Storage & UI relationships
    UI_A <--> IDB_A
    UI_A <--> CM_A
    CM_A <--> LClock_A
    CM_A <--> PC_A
    PC_A --- DC_A

    UI_B <--> IDB_B
    UI_B <--> CM_B
    CM_B <--> LClock_B
    CM_B <--> PC_B
    PC_B --- DC_B

    %% Handshake Phase
    PC_A -.->|"1. Discover Public Reflexive IP"| STUN
    PC_B -.->|"1. Discover Public Reflexive IP"| STUN
    PC_A -->|"2. SDP Offer + ICE"| QR
    QR -->|"3. Scan / Paste Offer"| PC_B
    PC_B -->|"4. SDP Answer + ICE"| QR
    QR -->|"5. Scan / Paste Answer"| PC_A

    %% Direct DataChannel
    DC_A <===>|"Encrypted Direct Application Data\n(Chat, Files, Whiteboard, Sync)"| DC_B
    DC_A -.->|"Encrypted Relay (Only if NAT blocked)"| TURN
    TURN -.->|"Encrypted Relay (Only if NAT blocked)"| DC_B
```

---

## 6. WebRTC Communication Flow

```mermaid
sequenceDiagram
    autonumber
    participant Host as Peer A (Room Creator)
    participant STUN as STUN Server
    participant Signalling as QR / Invitation Token
    participant Peer as Peer B (Late Joiner)

    Note over Host,STUN: Step 1: Offer Creation & Candidate Gathering
    Host->>STUN: Binding Request (discover reflexive IP & port)
    STUN-->>Host: Binding Response (srflx candidate)
    Host->>Host: Create SDP Offer + attach gathered ICE candidates
    Host->>Signalling: Encode into QR Code / 'PEER1:...' Token

    Note over Peer,Signalling: Step 2: Answer Creation & Candidate Gathering
    Peer->>Signalling: Scan QR or Paste Offer Token
    Peer->>Peer: Set Remote Description (Offer SDP + Host ICE)
    Peer->>STUN: Binding Request
    STUN-->>Peer: Binding Response (srflx candidate)
    Peer->>Peer: Create SDP Answer + attach gathered ICE candidates
    Peer->>Signalling: Encode into Answer QR / Token

    Note over Host,Peer: Step 3: Connection Finalization
    Host->>Signalling: Paste or Scan Answer Token
    Host->>Host: Set Remote Description (Answer SDP + Peer ICE)
    Host<<->>Peer: ICE Connectivity Checks (STUN Hole Punching)
    Host<<->>Peer: DTLS Handshake & SCTP DataChannel Established

    Note over Host,Peer: Step 4: Late-Joiner History & State Sync
    Peer->>Host: SYNC_REQUEST { roomId, lastKnownLamport: 0 }
    Host->>Host: Query IndexedDB messages (sorted by Lamport time)
    Host->>Peer: SYNC_RESPONSE [Batch 1/1: Messages 1..N]
    Peer->>Peer: Deduplicate, persist to IndexedDB, update Lamport clock
    Peer->>Host: WHITEBOARD_SYNC_REQ
    Host->>Peer: WHITEBOARD_SYNC_RES { strokes: [...] }
```

---

## 7. Technology Stack
* **Frontend Framework:** React 18 (`react`, `react-dom`)
* **Routing:** React Router v6 (`react-router-dom`) with `HashRouter` for zero-configuration GitHub Pages static routing.
* **Build Tool & Bundler:** Vite 6 (`vite`, `@vitejs/plugin-react`)
* **Styling & Design System:** Tailwind CSS 3.4 (`tailwindcss`, `postcss`, `autoprefixer`)
* **Icons:** Lucide React (`lucide-react`)
* **Local Storage Engine:** IndexedDB via `idb` wrapper
* **QR Generation & Scanning:** `qrcode.react` (SVG QR generation), `html5-qrcode` (webcam video frame scanning and image decoding)
* **Networking & Protocols:** Native WebRTC (`RTCPeerConnection`, `RTCDataChannel`), STUN (RFC 5389), DTLS 1.2, SCTP

---

## 8. How to Install and Run Locally

### Prerequisites
* **Node.js:** v18.0.0 or higher (v20+ recommended)
* **npm:** v9.0.0 or higher

### Local Installation Steps
```bash
# 1. Navigate to the submission directory
cd submissions/peerstudy

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev
```

The application will be live at:
```
http://localhost:5173
```

### Running the Test Suite
```bash
# Run automated P2P logic and security tests
npm test
```

---

## 9. How to Create and Join a Room

### Creating a Room (Device A / Host)
1. Open PeerStudy and click **"Create a Study Room"**.
2. Enter your study room topic (e.g. `Computer Networks Lab 4`) and your display name.
3. Click **"Generate Room Invitation"**. The browser creates an `RTCPeerConnection`, packages the SDP offer with STUN candidates, and displays:
   * A scannable **QR code** on screen.
   * A copyable **compact invitation token** (prefixed with `PEER1:`).
4. Share the QR code or token with your classmate.
5. Click **"Proceed to Connect"**.

### Joining a Room (Device B / Peer)
1. Open PeerStudy on Device B and click **"Join via Invitation"**.
2. Enter your display name.
3. Either:
   * Click **"Scan QR Code"** to use Device B's camera to scan the host's screen, OR
   * Paste the `PEER1:...` invitation token into the text area.
4. Click **"Accept Invitation & Generate Answer"**.
5. Device B displays an **Answer QR code** and **Answer Token**.
6. Show or send this Answer token back to Device A.
7. Device A scans or pastes Device B's Answer token and clicks **"Connect & Open Room"**.
8. Both browsers transition into the **Study Room** with direct P2P DataChannels active!

---

## 10. How Manual Signalling Works

WebRTC requires an initial metadata exchange to discover each peer's public IP address, listening UDP ports, and media capabilities before direct communication can begin.

In PeerStudy:
1. **Zero Central Messaging:** No central server, socket, or HTTP database acts as an intermediary.
2. **Atomic Token Packaging:** Instead of trickling individual candidates over dozens of round trips, PeerStudy pauses briefly until initial STUN candidate gathering completes, packaging the SDP description and all discovered ICE candidates into a single JSON payload.
3. **Safe URI Encoding:** The payload is compressed and encoded into Base64 format with a standard `PEER1:` prefix:
   ```
   PEER1:eyJ0eXBlIjoiT0ZGRVIiLCJ2ZXJzaW9uIjoxLCJyb29tSWQiOiI...
   ```
4. **Two-Way Verification:** The host creates an `OFFER`; the joiner creates an `ANSWER`. Once the host applies the answer via `pc.setRemoteDescription()`, the ICE connectivity checks complete and the `RTCDataChannel` opens directly.

---

## 11. How Messages Are Transferred
All chat communication occurs over `RTCDataChannel` configured in ordered, reliable mode (`{ ordered: true }`).

### Message Envelope Structure
```json
{
  "type": "CHAT_MESSAGE",
  "payload": {
    "messageId": "msg-1730590000-a8f3b9c2",
    "roomId": "room-b328109a",
    "senderId": "peer-alice-71",
    "senderName": "Alice",
    "content": "Let us review slide 14 on Lamport clocks.",
    "lamportTimestamp": 14,
    "sequenceNumber": 6,
    "createdAt": "2026-11-02T10:24:30.123Z",
    "status": "delivered"
  }
}
```

1. Sender calls `lamportClock.tick()`, incrementing the logical timestamp.
2. The message is stored in sender's local **IndexedDB** (`messages` store).
3. The JSON envelope is broadcast to all active peer DataChannels in the mesh.
4. Each receiving peer parses the envelope, validates the schema, verifies deduplication, updates its local Lamport clock, persists the message in IndexedDB, and updates the UI state.

---

## 12. How File Transfer Works
Direct P2P file sharing avoids uploading large documents to central servers.

1. **Chunking:** Files are sliced into **16 KB (16,384 bytes)** chunks. This complies with standard WebRTC SCTP packet boundaries and avoids fragmentation.
2. **Metadata Handshake:** Sender transmits a `FILE_START` message with `fileId`, `fileName`, `fileSize`, `fileType`, and `totalChunks`.
3. **Backpressure Management:**
   ```javascript
   // Backpressure check before sending each chunk:
   if (dataChannel.bufferedAmount > 65536) {
     await waitForBufferDrain(); // waits for 'bufferedamountlow' event
   }
   ```
   This prevents buffer overflows in browser network stacks when transmitting multi-megabyte files over varying bandwidth connections.
4. **Reassembly & IndexedDB Storage:** Receiver collects incoming chunks into a typed buffer array. Upon arrival of the final chunk, chunks assemble into a native `Blob`, create a downloadable object URL, and save into IndexedDB's `files` store.
5. **Cancellation & Error Handling:** Senders can cancel transfers at any time, emitting a `FILE_CANCEL` envelope that immediately halts reception on remote peers.

---

## 13. How Whiteboard Synchronisation Works
Rather than broadcasting large bitmap images or canvas screenshots, PeerStudy synchronises lightweight **vector drawing coordinates**:

1. **Normalized Coordinate System:** All point coordinates are translated to percentages $(x \in [0.0, 1.0], y \in [0.0, 1.0])$ relative to the canvas bounding box. When a student on a 27-inch 4K desktop draws a stroke, it renders with proportional accuracy on a peer's 13-inch laptop or tablet.
2. **Real-time Point Streaming:** While drawing, active points stream across the DataChannel via `WHITEBOARD_STREAM_POINT` for sub-second visual feedback.
3. **Completed Stroke Commit:** On mouse/touch release, the full `WHITEBOARD_STROKE` object (with tool, color, brush size, and full point array) is committed to history.
4. **Late-Joiner Canvas Sync:** When a late joiner connects, it transmits `WHITEBOARD_SYNC_REQ`. Existing peers respond with `WHITEBOARD_SYNC_RES` containing all strokes in history, reconstructing the complete canvas state.

---

## 14. The Six Decentralised Problems Solved

### Problem 1: Late Joiners See No History
* **The Challenge:** In serverless architectures, there is no central database to query for previous chat logs when a new student joins late.
* **Our Implementation:**
  1. Immediately upon `dataChannel.onopen`, the joining peer issues a `SYNC_REQUEST` containing its `roomId` and `lastKnownLamport` timestamp.
  2. The existing peer listens for `SYNC_REQUEST`, queries its local IndexedDB for messages in that room, and sorts them deterministically.
  3. Messages are dispatched back to the joiner in **bounded batches (40 messages per batch)** via `SYNC_RESPONSE` to prevent saturating the DataChannel.
  4. The joining peer deduplicates incoming records, advances its Lamport clock, saves the batch to IndexedDB, and updates the conversation viewport.

### Problem 2: Data Lost on Refresh
* **The Challenge:** Browser refreshes destroy JavaScript in-memory state and terminate transient WebRTC connection objects.
* **Our Implementation:**
  1. All chat messages, active room identifiers, user profiles, and downloaded files are persisted to client-side **IndexedDB** (`peerstudy_db`).
  2. Upon page reload, `AppContext` restores previous room metadata and loads chat history.
  3. A clear, non-deceptive banner informs the user: *"Session restored from local IndexedDB. WebRTC peer connections do not survive page reloads; please re-invite your peer to reconnect."*

### Problem 3: Messages in the Wrong Order
* **The Challenge:** Devices have unsynchronized hardware clocks; network latency can cause message $M_2$ (sent after $M_1$) to arrive before $M_1$.
* **Our Implementation:**
  1. Implemented **Lamport Logical Clocks** (`LamportClock` class in `messageOrdering.js`).
  2. On message send: $L_{local} = L_{local} + 1$.
  3. On message receive: $L_{local} = \max(L_{local}, L_{remote}) + 1$.
  4. Messages are ordered using a deterministic 4-tier comparator:
     $$\text{Sort Order} = (L_{timestamp} \uparrow) \rightarrow (\text{createdAt} \uparrow) \rightarrow (\text{senderId} \uparrow) \rightarrow (\text{messageId} \uparrow)$$
  5. Guarantees identical total causal order across all peers in the mesh.

### Problem 4: Duplicate Messages
* **The Challenge:** Reconnection attempts, multi-path mesh forwarding, and history synchronization batches can easily deliver duplicate copies of a message.
* **Our Implementation:**
  1. Every message receives a collision-free UUID (`crypto.randomUUID()`).
  2. `DeduplicationService` maintains an in-memory bounded LRU cache (`Set` + order array) of up to 5,000 seen message IDs.
  3. The `messages` store in IndexedDB enforces unique primary key indexing on `messageId`.
  4. Incoming duplicate messages are dropped before rendering or storage.

### Problem 5: Peers Cannot Connect
* **The Challenge:** Complex network topologies, NAT firewalls, and carrier-grade NATs can prevent direct peer discovery.
* **Our Implementation:**
  1. Configured diverse public STUN servers (Google, Cloudflare, Mozilla).
  2. Gathered candidates are checked for state completion (`waitForIceGatheringComplete`) with a 2.5-second fallback timeout.
  3. Support for custom TURN servers via Settings and build-time environment variables (`VITE_TURN_SERVER`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL`) without exposing private credentials.
  4. Transparent UI indicators classify connections as **Direct Local (LAN)** (`host`), **Direct P2P via STUN** (`srflx`), or **Relayed via TURN** (`relay`).

### Problem 9: Malicious Input & Untrusted Peers
* **The Challenge:** In an open P2P network, any connected peer could attempt script injection, send oversized packets to crash memory, or flood messages.
* **Our Implementation:**
  1. **Strict Payload Validation:** `messageValidation.js` enforces strict schemas and rejects unexpected envelope types.
  2. **Size Constraints:** Maximum text message length is capped at 4,000 characters; maximum file transfer is capped at 50 MB; maximum history sync batch is 100 messages.
  3. **Zero `dangerouslySetInnerHTML`:** Chat messages and user strings render strictly as text nodes in React JSX, eliminating Cross-Site Scripting (XSS).
  4. **Per-Peer Rate Limiting:** Sliding-window rate limiter restricts peers to a maximum of 35 messages per second. Excess traffic is dropped and logged.

---

## 15. Security and Privacy Considerations
* **No Central Chat API or Database:** Eliminates the risk of database leaks, subpoenas of central logs, or server-side eavesdropping.
* **DTLS & SCTP Encryption:** All WebRTC traffic is encrypted end-to-end under DTLS 1.2+ and SRTP protocols.
* **Local Data Control:** Users have complete control over local data. The Settings page includes options to **Clear Current Room Chat** or **Wipe All Local Data** from IndexedDB.
* **Credential Hygiene:** No TURN server passwords, API keys, or private tokens are hardcoded into Git.

---

## 16. GitHub Pages Deployment Instructions

### Automatic Deployment via GitHub Actions
A dedicated deployment workflow is configured at `.github/workflows/deploy.yml`:
1. Push your code to the `main` or `master` branch.
2. In your GitHub repository settings, navigate to **Settings > Pages**.
3. Under **Build and deployment > Source**, select **GitHub Actions**.
4. The workflow will automatically install dependencies, build the project with base path `/P2P_App/submissions/peerstudy/`, and publish the static bundle.

### Manual Build & Static Hosting
```bash
# Build with GitHub Pages repository subpath:
export VITE_BASE_PATH="/P2P_App/submissions/peerstudy/"
npm run build

# The output in dist/ can be deployed to any static host (GitHub Pages, Netlify, Vercel, S3)
```

---

## 17. Libraries and Services Used with Credits
* [React 18](https://react.dev/) — User interface library (MIT License)
* [Vite](https://vitejs.dev/) — Next-generation frontend tooling and bundler (MIT License)
* [Tailwind CSS](https://tailwindcss.com/) — Utility-first styling framework (MIT License)
* [Lucide React](https://lucide.dev/) — Clean, modern interface icons (ISC License)
* [idb](https://github.com/jakearchibald/idb) by Jake Archibald — Lightweight Promise wrapper for IndexedDB (ISC License)
* [qrcode.react](https://github.com/zpao/qrcode.react) — QR code generation component (ISC License)
* [html5-qrcode](https://github.com/mebjas/html5-qrcode) — Cross-platform HTML5 QR code video scanner (Apache-2.0 License)
* [canvas-confetti](https://github.com/catdad/canvas-confetti) — Connection celebratory animation (ISC License)
* [Google STUN](https://webrtc.org/) — Public STUN server infrastructure (`stun.l.google.com:19302`)

---

## 18. Screenshots Section
*(Screenshots can be captured during testing and placed in this directory)*
* `docs/screenshots/landing-page.png` — Hero presentation & feature grid
* `docs/screenshots/dashboard.png` — Recent study rooms & WebRTC node diagnostics
* `docs/screenshots/room-creation-qr.png` — Manual signalling Offer QR code & compact token
* `docs/screenshots/study-room-chat.png` — Active P2P chat with Lamport timestamps and peer cards
* `docs/screenshots/collaborative-whiteboard.png` — Multi-user shared canvas
* `docs/screenshots/chunked-file-transfer.png` — Direct file stream progress bar

---

## 19. Known Limitations
1. **Full-Mesh Scalability ($O(N^2)$ Bandwidth):** In a full-mesh topology, each peer maintains an individual WebRTC connection with every other peer. Bandwidth consumption grows quadratically. While optimal for study groups of 2 to 6 students, larger conferences (15+ participants) require a Selective Forwarding Unit (SFU), which re-introduces a central relay server.
2. **Symmetric NATs Require TURN:** STUN hole punching fails when both devices reside behind strict symmetric NATs (e.g. mobile cellular data to university firewall). A TURN server is required to relay encrypted packets in such environments.
3. **Connection Lifecycle on Refresh:** WebRTC connections are ephemeral browser memory objects and cannot survive a hard page refresh. Reconnection or re-invitation is required if a peer reloads their browser.

---

## Problems Faced During Development

### Challenge 1: ICE Candidate Trickling vs. Manual Signalling Tokens
* **Problem:** In standard WebRTC implementations with a WebSocket server, ICE candidates trickle asynchronously one by one. In a serverless application using manual QR codes, asking students to scan a separate QR code for every single candidate (10 to 20 candidates per peer) made the UX impossible.
* **Why it happened:** WebRTC generates candidates incrementally as STUN servers respond over UDP.
* **What was tried:** Initially tried generating an offer without candidates, but peers failed to connect because reflexive addresses were missing.
* **Final Solution:** Built `waitForIceGatheringComplete()` in `signaling.js`. The application collects candidates until `iceGatheringState === 'complete'` or a 2.5-second safety timer expires, bundling all candidates into a single atomic invitation token.

### Challenge 2: DataChannel Message Sizing & SCTP Packet Dropping
* **Problem:** Attempting to transfer a 10 MB PDF by calling `dataChannel.send(largeArrayBuffer)` caused immediate channel crashes with `RTCError: Message size exceeds maximum allowed SCTP payload`.
* **Why it happened:** WebRTC DataChannels have an SCTP maximum packet boundary (typically 64 KB or 256 KB depending on browser implementation). Oversized buffers cause packet drops or fatal channel errors.
* **What was tried:** Tried splitting into 128 KB chunks, but intermittent packet loss still occurred on mobile browsers.
* **Final Solution:** Standardized on 16 KB (16,384 bytes) chunks in `fileTransfer.js`, and implemented backpressure flow control using `bufferedAmountLowThreshold` (64 KB) and the `bufferedamountlow` event to throttle transfers according to available network bandwidth.

### Challenge 3: Canvas Coordinate Mismatch Across Varying Screen Resolutions
* **Problem:** When Peer A drew a circle on an iPad and Peer B viewed it on a 1080p desktop monitor, drawings appeared skewed, offset, or clipped outside the viewport.
* **Why it happened:** Sending raw screen pixel coordinates $(x, y)$ assumes all connected devices share identical CSS pixel dimensions and aspect ratios.
* **What was tried:** Resizing remote canvases to match the host, but this broke responsive CSS layouts on smaller mobile screens.
* **Final Solution:** Implemented normalized vector coordinate mapping in `WhiteboardEngine`. All points are converted to unit fractions $(x/W, y/H)$ between $0.0$ and $1.0$ before transmission, and scaled back to the local canvas dimensions upon rendering.

### Challenge 4: Concurrent Message Causal Ordering Across Drifting System Clocks
* **Problem:** In simultaneous exchanges where Peer A and Peer B replied to each other at the same moment, messages appeared in different order on Device A versus Device B when relying on standard JavaScript `Date.now()`.
* **Why it happened:** Physical system clocks drift across different hardware and cannot guarantee causal consistency in distributed systems.
* **What was tried:** Clock synchronization algorithms (NTP-style offsets), which introduced latency and required network round-trips.
* **Final Solution:** Implemented Lamport Logical Clocks with a deterministic 4-part tie-breaking comparator (`lamportTimestamp` $\rightarrow$ `createdAt` $\rightarrow$ `senderId` $\rightarrow$ `messageId`), guaranteeing total deterministic ordering across all nodes.

### Challenge 5: Static Hosting Route Refreshes on GitHub Pages (Subpath 404s)
* **Problem:** When navigating to `https://user.github.io/P2P_App/submissions/peerstudy/room/123` and refreshing the page, GitHub Pages returned a `404 Not Found` error.
* **Why it happened:** GitHub Pages is a static file host with no backend server to rewrite arbitrary URLs back to `index.html`.
* **What was tried:** Configuring HTML5 History API `BrowserRouter` with base paths, which still failed on hard page refresh.
* **Final Solution:** Switched to React Router's `HashRouter` (`/#/room/123`), which retains all routing client-side after the single static `index.html` is retrieved, and configured Vite's build `base` to `/P2P_App/submissions/peerstudy/`.

---

## Team Contributions & Work Allocation

| Student Name | SAP ID | Role & Primary Contributions |
| :--- | :--- | :--- |
| *[Member 1 Placeholder]* | *[SAP ID 1]* | WebRTC Core Engine (`peerConnection.js`, `dataChannel.js`, `signaling.js`, STUN/TURN configuration) |
| *[Member 2 Placeholder]* | *[SAP ID 2]* | Distributed Systems Logic (Lamport Logical Clocks, Deduplication, History Sync, IndexedDB) |
| *[Member 3 Placeholder]* | *[SAP ID 3]* | Collaboration Tools (Collaborative Whiteboard Engine, Chunked File Transfer with Backpressure) |
| *[Member 4 Placeholder]* | *[SAP ID 4]* | Frontend & UI/UX (React 18 Components, Tailwind CSS, QR Scanner, GitHub Pages CI/CD) |
