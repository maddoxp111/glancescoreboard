# Courtside

[Open the phone controller](https://glancescoreboard.vercel.app). Choose a sport, team names and colors, then timed or first-to rules. Tap Start game. The game clock starts separately. Type minutes or MM:SS under Set time. Set OT to 0:00 to allow a tie. At zero, confirm the score before tapping Next quarter, Overtime or End game. First-to games finish automatically. Undo corrects the last action.

In football, tap Down to cycle, yards to edit (zero means goal), or 1st & 10 to reset. +2 covers a conversion or safety. Taking a timeout pauses the clock. On the panel F means fouls, GV turnovers, T timeouts left and a dot means possession. Turn off both foul and turnover tracking for larger scores. Names are shortened to nine LED characters.

## Audio and sharing

Keep the controller tab visible. In Audio, select an AirPlay speaker or use Control Center and test the horn before play. Device sleep, background tabs and wireless latency affect timing. Automatic sound triggers at zero and on a winning first-to score. Display → Copy link opens a fixed live board in a second browser. Network delays affect score updates. Use one controller at a time. Under Display → Keep this board, save the private controller link somewhere safe. Open it to restore the same board on another phone or after clearing storage. Anyone with that link can control the game. Never paste it into GLANCE Setup. Reopening the controller loads the latest game, and a stale controller must reload before changing newer scores.

## Glance Scroll

The Studio uses one 192×32 frame. The image has no animation. The device controls movement, rotation and refresh. For a continuously ticking clock and a stationary board, use the browser display. A Scroll can show only a snapshot at its last refresh.

1. On your phone, [open Courtside](https://glancescoreboard.vercel.app), start a game, and wait for Synced. Tap Display → Copy Glance link.
2. Open GLANCE Setup → Apps → Private Apps → +. Paste the full link including the port and .png ending. Use width 192 and a 1-second refresh if accepted. Save and enable only this app on the Scroll.
3. Return to Display → Glance link activity. Last score sent shows the score and clock in the most recent image served through the link. The average uses up to nine successful image requests in the last ten minutes. It includes any reader using that link, excludes the controller preview, and measures requests, not physical screen updates. The Scroll moves frames in firmware. Selecting only one app does not guarantee stationary playback.
4. Return to the controller to keep score. New games use the same Glance URL. Use your private controller link when switching browsers. No computer is needed. If the board stays blank, verify that the URL and port were saved intact and test the link on the same Wi-Fi.

[Glance Private Apps](https://glance-led.dev/docs/private-apps/) fetch a public PNG over plain HTTP. Vercel hosts the controller, storage and PNG generator. A Railway function (railway/relay.ts) delivered through a TCP proxy on internal port 8080 forwards only public board image requests. The display link is read-only. The device firmware determines which ports it accepts and how frequently it checks the link.

Alternatively, open this folder in Glance Dev Studio, enter the code in Display code, or leave it blank for demo. The public GDN manifest uses a five-minute interval for free text. No catalog submission is needed for Private Apps.

## Pairing an existing installation

An optional production variable `COURTSIDE_PAIR` maps two existing board IDs belonging to the same owner. Set it to `storageId:displayId`. Both controller credentials then operate the game stored under storageId, and both display URLs serve that game. The earlier display snapshot is preserved separately. Use only for boards that should share viewing and control permissions.

## Development

Node 22.12+ or 24, `npm ci`, `npm test`, `npm run build`. Use `vercel dev` with a private Vercel Blob store connected (BLOB_READ_WRITE_TOKEN) for the full API. `npm run dev` serves the frontend only. The API saves one snapshot per controller on changes. It derives a public read code from a random controller key, and computes remaining time from an absolute deadline. Browser viewers poll while visible. Game state persists until overwritten or manually deleted from storage.
