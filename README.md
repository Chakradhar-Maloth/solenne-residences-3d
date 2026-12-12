# Solenne Residences: interactive 3D sales site

A pre-launch sales website for **Solenne Residences**, a fictional pair of luxury towers on the (equally fictional) Halden Bay waterfront. Visitors can orbit the building in 3D, pick a floor, explore the apartments on it, open a detailed floor plan, take a 360° tour and book a viewing. The booking form sends real email through a Bun + Elysia backend.

| Step | What the visitor does |
| --- | --- |
| **3D hero** | Full-screen 3D scene: two glass towers (Sol, 24 levels; Luna, 18 levels) on a landscaped podium with a rooftop pool, clubhouse, gardens, a bay and a surrounding city. Drag to orbit, scroll or pinch to zoom. The project name, tagline, top menu (About, Contact) and **Book a viewing** are always visible. |
| **Floor picker** | Choose a level from the side list (tabs per tower, with availability dots), or hover the 3D towers and click. The floor glows on the model, with a 3D label showing **Level N**, its availability and **View floor plan**. |
| **Floor view** | The tower is cut open at that level (an animated section plane) and the floor appears in 3D: rooms, walls, furniture, lift core and balconies. Hover or tap an apartment to see a card with its type ("3 Bed Corner"), area, bedrooms, bathrooms, balconies, price and availability. Use ▲/▼ or the arrow keys to change level. |
| **Apartment plan** | A north-up architectural plan drawn in SVG, mirrored to match the unit's real position, with room labels and dimensions, doors, glazing, balconies, a scale bar, key figures, a room schedule and **Book a viewing**. |
| **360° tour** | Drag (or swipe) to look around four rooms (Living + Kitchen, Bedroom, Bathroom, Clubhouse Lounge), switch rooms with tabs, and use the wheel or a pinch to zoom. |
| **Book a viewing / Contact** | Name, email, phone, preferred date and time, and a message. The residence the visitor was looking at is attached automatically. The backend emails the sales inbox over SMTP and sends the visitor an automatic confirmation. |

**Also included:**
- A **Day / Sunset / Night** switch that animates the sun, sky, fog, lit windows, street lamps and pool glow.
- Smooth camera flights between steps, an intro fly-in and a slow idle orbit.
- A loading screen.
- Mobile layouts: a bottom-sheet floor picker, apartment cards as bottom sheets, touch orbit and pinch zoom.
- Adaptive performance: dynamic resolution, shadows switch off on slow GPUs, and the 3D scene pauses while full-screen overlays are open.

## Tech stack

- **Frontend:** Next.js 16 (App Router, TypeScript), React 19, Three.js through **React Three Fiber** and **drei**, and Zustand for state. Plain CSS, with no UI framework.
- **Backend:** **Bun** and **Elysia**, with **Nodemailer** for SMTP (for example a Gmail app password).

```
.
├── backend/                 Bun + Elysia API
│   ├── src/index.ts         routes, validation, rate limiting, CORS
│   ├── src/mailer.ts        SMTP transport, sales email and visitor confirmation
│   ├── src/templates.ts     HTML and plain-text email templates (escaped)
│   ├── src/config.ts        environment variable loading
│   └── .env.example
└── frontend/                Next.js app
    ├── src/lib/data.ts      towers, unit types, room layouts, availability
    ├── src/lib/store.ts     app state (view, level, unit, modals, lighting)
    ├── src/components/three Building, site, lighting, floor plate, camera rig
    ├── src/components/ui    Header, picker, cards, plan, tour, booking, about
    ├── public/panoramas     360° images (see Credits)
    └── .env.example
```

## Getting started

Requirements: [Bun](https://bun.sh) 1.1 or later (`curl -fsSL https://bun.sh/install | bash`). Node 20+ also works for the frontend.

### 1. Backend

```bash
cd backend
bun install
cp .env.example .env      # then edit .env
bun run dev               # http://localhost:4000
```

Set these in `backend/.env`:

| Variable | Purpose |
| --- | --- |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | SMTP server. For Gmail: `smtp.gmail.com`, `465`, `true` |
| `SMTP_USER` | The sending mailbox, for example `you@gmail.com` |
| `SMTP_PASS` | A **Gmail App Password**, not your normal password |
| `SALES_INBOX` | Where viewing requests are delivered (defaults to `SMTP_USER`) |
| `SEND_CONFIRMATION` | `true` to email the visitor an automatic confirmation |
| `CORS_ORIGIN` | Frontend origin(s), comma-separated. Default `http://localhost:3000` |
| `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS` | Per-IP limit on submissions (default 5 per 15 minutes) |
| `TRUST_PROXY` | Set `true` only behind a reverse proxy you control, so `X-Forwarded-For` is used for rate limiting |

**Creating a Gmail app password:**
1. Turn on 2-Step Verification for the Google account.
2. Go to <https://myaccount.google.com/apppasswords>, create a password named "Solenne" and copy the 16 characters.
3. Put it in `SMTP_PASS`. Spaces are ignored.

On startup the server checks the SMTP connection and logs `SMTP ready`. A health check is available at `GET /api/health`.

### 2. Frontend

```bash
cd frontend
bun install
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:4000
bun run dev                  # http://localhost:3000
```

For production: `bun run build && bun run start` in `frontend/`, and `bun run start` in `backend/`. Set `NEXT_PUBLIC_API_URL` to the public URL of the API and `CORS_ORIGIN` to the public URL of the site.

## Deploying to Vercel

Create two Vercel projects from the same repository:

| Project | Root Directory | Environment variables |
| --- | --- | --- |
| API | `backend` | everything from `backend/.env.example` (`SMTP_*`, `SALES_INBOX`, …) with `CORS_ORIGIN` set to the frontend URL |
| Website | `frontend` | `NEXT_PUBLIC_API_URL` set to the API URL (no trailing slash) |

The backend runs as a Vercel Function on the Bun runtime (`backend/vercel.json`, which is in beta on Vercel). Vercel picks up the app exported from `src/index.ts`. Locally the same file starts its own server. The rate limiter keeps counts in memory, so on serverless it is best-effort: each function instance counts separately.

## API

`POST /api/viewings` (JSON)

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "phone": "+44 7700 900123",
  "preferredDate": "2027-01-15",
  "preferredTime": "Afternoon",
  "message": "Interested in a corner residence.",
  "apartment": { "tower": "Sol Tower", "level": "12", "unit": "S12-01", "type": "3 Bed Corner" }
}
```

| Response | Meaning |
| --- | --- |
| `200 { ok: true, confirmationSent }` | Request sent |
| `400 { ok: false, error, field }` | Validation error |
| `429` | Rate limited (with a `Retry-After` header) |
| `502` | SMTP failure |

## Security

- **Secrets stay in environment variables.** `.env` files are git-ignored at the root and in each package; only `.env.example` files with placeholders are committed. The frontend never sees SMTP credentials: only `NEXT_PUBLIC_API_URL` reaches the browser.
- **Input checks.** Elysia validates the schema (lengths, phone pattern, date format), then the server re-checks values. Control characters are stripped, which blocks email header injection. All user values are HTML-escaped in email templates. The date must be within the next 12 months.
- **Abuse limits.** Per-IP rate limiting, a hidden honeypot field for bots, a 32 KB request body cap, and CORS restricted to the configured origin(s).
- **Headers.** The Next.js app sends a Content-Security-Policy and other security headers. The API sends `nosniff`, `no-referrer` and `no-store`.
- **Reply-To.** Sales emails set `Reply-To` to the visitor, so staff can answer directly without the visitor's address ever being used as the sender.

## Credits and asset sources

| Asset | Source | Licence |
| --- | --- | --- |
| Buildings, podium, landscaping, trees, lamps, city, water, apartment interiors | Built in code with Three.js primitives and procedural canvas textures (this repo) | Part of this project |
| Living + Kitchen panorama: "Kiara Interior" | [Poly Haven](https://polyhaven.com/a/kiara_interior), by Greg Zaal | CC0 |
| Bedroom panorama: "Hotel Room" | [Poly Haven](https://polyhaven.com/a/hotel_room) | CC0 |
| Bathroom panorama: "Modern Bathroom" | [Poly Haven](https://polyhaven.com/a/modern_bathroom) | CC0 |
| Clubhouse Lounge panorama: "Wooden Lounge" | [Poly Haven](https://polyhaven.com/a/wooden_lounge) | CC0 |
| Fonts: Cormorant Garamond, Manrope | Google Fonts, self-hosted through `next/font` | SIL Open Font License |

The panoramas are Poly Haven's tonemapped JPG versions of the HDRIs, resized to 4096×2048 (desktop) and 2048×1024 (mobile). No third-party 3D models are used. Reflections come from a procedural environment built with drei `Lightformer`s, so no HDRI is downloaded at runtime.

*Solenne Residences, Halden Bay, the towers, prices and availability are all invented for this demo. The interiors in the 360° tour are representative photographs, not the actual apartments.*
