<div align="center">

# ourChat

**A real-time chat app with photos, voice notes, replies, reactions, and voice and video calls.**

[Live demo](https://ourchat-app.vercel.app) · [Report a bug](https://github.com/Dawlatshahi/ourChat/issues)

<img src="docs/screenshots/welcome-dark.png" alt="ourChat in dark mode" width="49%" />
<img src="docs/screenshots/settings-light.png" alt="ourChat settings in light mode" width="49%" />

</div>

## About

ourChat is my bachelor capstone project for the Information Technology degree at Cyprus International University. It is a full-stack web chat app, similar to WhatsApp Web: people sign in with Google, find each other, and chat in real time with photos, voice notes, and voice and video calls. It was later polished for production with a secured API, a new light and dark UI, and free cloud hosting.

## Features

- **Google sign-in** with Firebase. Your name and photo are filled in from your Google account.
- **Real-time messaging** over Socket.IO: typing indicator, online status, last seen, read receipts.
- **Rich messages:** photos (with a full-screen viewer), voice notes with a waveform, emoji.
- **Reply, react, edit and delete** messages. Edits and deletes update live for both people.
- **Search** your chats and the messages inside a conversation.
- **Voice and video calls** with WebRTC: peer-to-peer audio and video, mute and camera controls, call timer, missed-call and busy handling. Free, with no third-party call service.
- **Notifications:** desktop pop-ups and a sound for new messages, unread count in the tab title.
- **Settings:** light, dark or system theme, chat wallpaper, Enter to send, notification options.
- **Keyboard shortcuts:** `Alt+N` new chat, `Ctrl/⌘+K` search, `Alt+S` settings, `Esc` close.
- **Responsive:** works on phones, tablets and desktops.

## Tech stack

| Part | Technologies |
| --- | --- |
| Client | Next.js 16, React 19, Tailwind CSS, Socket.IO client, Firebase Auth |
| Server | Node.js, Express, Socket.IO, Prisma, PostgreSQL, Firebase Admin, Multer |
| Media and calls | Cloudinary (uploads), WebRTC with Socket.IO signalling (calls) |
| Hosting | Vercel (client), Render (server), Neon (database) |

## Security

- Every API request and socket connection is checked with the user's Firebase ID token. The server takes the user's identity from the token, never from the request body.
- Users can only read, edit and delete their own messages.
- Uploads are limited by type and size and stored under random names.
- All keys live in environment files that are not committed (see the `.env.example` files).

## Run it locally

You need **Node.js 20+**, **Yarn 1** and **Docker Desktop**.

1. Clone the repo and install everything:

   ```bash
   git clone https://github.com/Dawlatshahi/ourChat.git
   cd ourChat
   yarn setup
   ```

2. Create the config files from the examples and fill them in:

   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env.local
   ```

   - **Firebase:** create a project, enable Google sign-in, and copy the web app config into `client/.env.local` and the project ID into `server/.env`.
   - **Calls** need no setup. If calls fail on strict networks, you can add a TURN server with the optional `NEXT_PUBLIC_TURN_*` values.
   - **Cloudinary** (optional): leave `CLOUDINARY_URL` empty to keep uploads on your disk.

3. Start the database, server and client together:

   ```bash
   yarn dev
   ```

   Open http://localhost:3000. Postgres runs in Docker on port 5433, the API on port 3005.

## Deploy for free

| Service | What it hosts | Notes |
| --- | --- | --- |
| [Neon](https://neon.tech) | PostgreSQL | Copy the connection string into `DATABASE_URL`. |
| [Render](https://render.com) | Server | New > Blueprint uses `render.yaml`. The free plan sleeps after 15 idle minutes; the app shows a "waking up" screen meanwhile. |
| [Vercel](https://vercel.com) | Client | Root directory `client`. Add the `NEXT_PUBLIC_*` variables, with `NEXT_PUBLIC_API_URL` set to the Render URL. |
| [Cloudinary](https://cloudinary.com) | Photos and voice notes | Set `CLOUDINARY_URL` on Render. |

Afterwards, set `CLIENT_URL` on Render to the Vercel URL and add the Vercel domain to Firebase > Authentication > Settings > Authorized domains.

## Project structure

```
ourChat/
├── client/            Next.js app (pages router)
│   ├── src/components UI: chat list, chat, settings, calls
│   ├── src/context    App state (React context + reducer)
│   └── src/utils      API routes, auth token, settings, notifications
├── server/            Express + Socket.IO API
│   ├── controllers    Route handlers
│   ├── middlewares    Auth check and upload limits
│   ├── prisma         Database schema
│   └── utils          Prisma client, Firebase Admin, file storage
├── docker-compose.yml Local Postgres (and optional full stack)
└── render.yaml        Render deploy settings
```

## License

[MIT](LICENSE)
