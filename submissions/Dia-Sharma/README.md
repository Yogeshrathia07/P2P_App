






StudySync – Decentralised P2P Study Room
1. Project overview
StudySync is a browser-based study chat application that allows two students to exchange messages directly through a WebRTC DataChannel. It is a static website that can be hosted using GitHub Pages.

Chat messages are sent through the direct peer connection. The application does not use a central chat server or database to store or forward chat messages. Each browser keeps its own local copy of the conversation.

2. Project details
Item	Details
Project name	StudySync – Decentralised P2P Study Room
Submission type	Individual submission
Student	Dia Sharma
SAP ID	590026300
Repository	https://github.com/dia06-sh/P2P_App
Live application	https://dia06-sh.github.io/P2P_App/?room=frontend
3. Student contribution
Dia Sharma – Individual contributor

The project work includes planning the application, implementing the WebRTC connection and manual signalling flow, designing the interface, developing peer-to-peer messaging, adding local message persistence and history synchronisation, implementing message validation and ordering, testing, and preparing the documentation.

4. Features
Direct messaging between two browser devices using a WebRTC DataChannel.
Manual offer-and-answer exchange to establish the peer connection.
Local chat-history persistence using browser localStorage.
History synchronisation when a peer connects.
Duplicate-message prevention using unique message IDs.
Logical-clock ordering with stable tie-breakers.
Message and signalling-payload size limits.
Safe rendering of message text using textContent.
Responsive layout for desktop and mobile screens.
5. Technologies and services used
HTML – application structure.
CSS – styling and responsive layout.
JavaScript – application logic and messaging.
WebRTC / RTCPeerConnection – establishes the peer connection.
WebRTC RTCDataChannel – carries chat messages directly between peers.
Browser localStorage – stores a local copy of chat history and the browser's peer ID.
Google public STUN server – helps WebRTC discover network routes: stun:stun.l.google.com:19302.
GitHub Pages – static website hosting.
DM Sans and Manrope – interface fonts loaded from Google Fonts.
6. How to use the application
The current implementation uses manual WebRTC signalling. Both users should keep their application pages open while establishing the connection.

Open the application on two different devices using a modern browser.
On the hosting device, enter a display name and select Create connection offer.
Copy the generated connection code and send it to the second device using a separate communication method.
On the joining device, paste the offer into the connection-code box and select Prepare answer.
Copy the generated answer code and send it back to the hosting device.
On the hosting device, paste the answer and select Apply pasted code.
Wait until the connection status shows Connected.
Send messages using the chat input.
The offer and answer are connection-signalling information. Once connected, chat messages travel through the WebRTC DataChannel.

7. Problems from assignment Section 3 addressed
1. Late joiners see no history
Problem: A user joining after messages have already been exchanged may not have those earlier messages.

Solution: When the DataChannel opens, the application sends a bounded history snapshot containing the most recent 300 messages. The receiving browser merges messages it does not already have.

2. Data lost on refresh
Problem: Messages held only in JavaScript memory disappear when the page is refreshed.

Solution: The application saves messages in browser localStorage and loads them again when the page starts. This is local storage on each device, not a central database.

3. Messages in the wrong order
Problem: Device clocks can differ, so timestamps alone may not provide a consistent ordering.

Solution: Each message contains a logical clock. Messages are sorted by logical clock, followed by sender ID and message ID as stable tie-breakers. This provides a deterministic order for the messages known to that browser.

4. Duplicate messages
Problem: A message may be received again during history synchronisation.

Solution: Each message has a unique UUID. When incoming history is merged, the application checks message IDs and ignores messages that are already present.

5. Malicious input
Problem: A peer could send oversized data or text containing HTML or script markup.

Solution: The application limits message length and incoming packet size, validates incoming message fields, and displays message text using textContent rather than interpreting it as HTML.

8. Development challenges and resolutions
The following table describes technical issues addressed in the implementation and the corresponding design decisions visible in the source code.

Development problem	Why it can happen	Approach implemented	Final solution
Establishing a connection without an application signalling server	Two browsers need to exchange WebRTC connection descriptions before a direct connection can be established.	Implemented separate host and guest steps using WebRTC offer and answer descriptions.	Added manual offer/answer exchange through copy-and-paste connection codes.
Enabling chat only after connection setup	A DataChannel cannot send messages before it reaches the open state.	Used the DataChannel's open and close events to update the interface.	Message input and send button are enabled only when the peer connection is ready.
Keeping messages after a page refresh	JavaScript variables are cleared when a page reloads.	Added browser-side persistence and loading when the application starts.	Save and restore messages using localStorage.
Handling repeated messages during history synchronisation	The same message can appear in both the local conversation and an incoming history snapshot.	Added a unique ID to each message and checked IDs before merging.	Ignore messages whose IDs are already present.
Protecting the chat interface from unsafe or oversized input	Untrusted peers may send unexpected content or large payloads.	Added input validation, length checks and text-only rendering.	Limit message and packet sizes, validate message data, and use textContent for display.
9. Application architecture
File	Purpose
index.html	Defines the application structure, connection controls and chat interface.
style.css	Defines the visual design and responsive layout.
app.js	Implements WebRTC, manual signalling, DataChannel messaging, history synchronisation, message ordering, validation and local persistence.
README.md	Explains the project, setup, implementation and assignment requirements.
10. Limitations
The current implementation supports a direct two-peer room, not a large multi-peer mesh room.
Manual signalling requires users to exchange offer and answer codes outside the application.
Both pages must remain open for live communication.
Browser storage is device-specific. Clearing browser data removes that device's saved messages.
The application uses a STUN server but does not configure a TURN relay. Some restrictive networks may prevent a direct connection.
An offline peer cannot receive new messages until it reconnects and synchronises with a peer that has the relevant history.
Usernames are not authenticated identities.
11. Privacy and security
Chat messages are sent through the WebRTC peer connection. A local copy of the conversation is stored in the browser's localStorage. The application does not use a central chat database.

Display names are user-entered and are not verified. This project is an educational demonstration of peer-to-peer communication, not an identity-authentication system.

12. Conclusion
StudySync demonstrates how a decentralised browser application can establish a direct connection between two devices and exchange messages using WebRTC DataChannels. It also addresses selected challenges of decentralised systems, including message persistence, history synchronisation, ordering, duplicate prevention and input validation.

13. References and credits
MDN Web Docs – WebRTC API documentation.
Google public STUN server – stun:stun.l.google.com:19302.
Google Fonts – DM Sans and Manrope.



