# CampusRoom: peer-to-peer study chat

**Live link:** https://<username>.github.io/P2P_App/submissions/<group-name>/
**Screenshots:** (add 2-3 images here, e.g. `![chat](shot1.png)`)

## Members and contribution
| Name | SAP ID | What they did |
|---|---|---|
| Parv Khare | 590027984 | (e.g. WebRTC connection + mesh) |
| Member 2 | | (e.g. UI and styling) |
| Member 3 | | (e.g. file transfer) |
| Member 4 | | (e.g. history sync + README) |

## What it does
A group study room where messages and files go directly between devices over WebRTC. Nothing is stored on a server.
1. Open the live link on two devices, enter a name and the **same room code**, tap *Enter room*.
2. Chat, or tap **+** to send a file (up to 20 MB). Tap **Invite** to share the link.

## Libraries and services (credits)
- [PeerJS](https://peerjs.com) 1.5.4 and its free public PeerJS Cloud broker (only used for the first handshake)
- Google STUN, Twilio STUN, and the free Open Relay TURN service by Metered (connection fallback)
- Google Fonts: Bricolage Grotesque

## Section 3 problems solved
| Problem | How |
|---|---|
| 1. Late joiners see no history | Every peer sends its saved history to a new connection (`sync` message). |
| 2. Data lost on refresh | Messages saved in `localStorage` per room; the session auto-rejoins. |
| 3. Wrong order | Lamport clock on each message; sorted by (clock, id). |
| 4. Duplicates | Unique message id plus a `seen` set; duplicate file chunks ignored. |
| 5. Peers cannot connect | Two STUN servers plus TURN relay (UDP, TCP and TLS 443). |
| 6. Large files | Files split into 16 KB chunks, back-pressure on the data channel, 20 MB cap. |

## Problems we actually faced
> Replace these with what really happened to your group. Keep the four parts for each.

1. **Two devices both thought they were the host.** *Why:* each tried to create the room id. *Tried:* a manual "host/guest" button. *Final:* everyone tries to claim the room id; if it is taken (`unavailable-id`) they join as a guest.
2. **Duplicate connections between the same two peers.** *Why:* both sides dialled each other. *Tried:* ...  *Final:* only the side that receives a connection shares the peer list, and a second connection to a known peer is closed.
3. **Large file froze the tab.** *Why:* we pushed all chunks at once. *Tried:* ... *Final:* chunking with `bufferedAmount` back-pressure.
4. **Messages appeared in different orders.** *Why:* device clocks differ. *Tried:* timestamps. *Final:* Lamport clock.
5. **Did not connect on college Wi-Fi.** *Why:* direct paths blocked. *Tried:* ... *Final:* added TURN relay servers.

## Limitations
Files are not kept for late joiners (they live in memory). The public TURN service may be slow or change.
