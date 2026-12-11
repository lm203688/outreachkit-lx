# OutreachKit — Microsoft Store Metadata (EN)

> All user-visible store copy is English. Product name: **OutreachKit**. Publisher: **LxStudio**.

## Identity

| Field | Value |
|---|---|
| Product name | OutreachKit — Local cold email & follow-up sequences |
| Publisher | LxStudio |
| Category | Productivity |
| Age rating | Everyone (E) — no adult content, no data collection beyond local processing |
| Primary language | English (United States) |
| Price tier | Free with optional one-time Pro upgrade ($24 one-time) via Paddle (out-of-band) |

## PWABuilder inputs

| Field | Value |
|---|---|
| App URL | https://lm203688.github.io/outreachkit-lx/ |
| Web manifest URL | https://lm203688.github.io/outreachkit-lx/manifest.webmanifest |
| Package name | com.lxstudio.outreachkit |
| Publisher display name | LxStudio |
| Support URL | https://lm203688.github.io/outreachkit-lx/ |

## Short description (38 chars, limit 100)

> Local cold email & follow-up sequences

## Long description

Build a prospect list locally, then generate personalized cold emails and follow-up sequences with your own Gemini key. Export text/CSV and send from your own mailbox. No servers, no accounts, no telemetry.

**Everything is stored on your device.** No servers, no accounts, no telemetry. AI features use your own key (Google Gemini); requests go directly from your app to that provider — we are not in the middle.

**Free** — no account, no sign-up:
- Manual email drafts (up to 10/month) + AI personalization (up to 20/month)
- up to 20 AI emails per month

**Pro (one-time, via Paddle)**: Everything in Free, no monthly limits ($24 once).

**FAQ**

- **Does it send emails for me?** No. v1 generates and exports; you paste the draft into your own mailbox and send. This keeps your sending reputation in your hands.
- **Where is my prospect list stored?** On your device in IndexedDB. Nothing is uploaded to us; AI sends only the current contact from your browser to your provider.
- **Does it use AI?** Yes — email personalization with your own Gemini key. Requests go directly from your browser to Google; we are not in the middle.
- **What does Pro cost?** $24 one-time, no subscription.

## Keywords (8)

cold email, outreach, follow-up, sequence, sales, b2b, local, privacy

## Screenshots (1920×1080, English captions — CAPTURE ON A REAL DEVICE BEFORE SUBMITTING)

| File | Caption |
|---|---|
| `screenshots/01-shot1.png` | Add contacts locally: name, email, company, context |
| `screenshots/02-shot2.png` | Sequence templates: cold email, follow-up, icebreaker |
| `screenshots/03-shot3.png` | AI personalization per contact with your own Gemini key |
| `screenshots/04-shot4.png` | Preview + copy or export text/CSV — you send from your own mailbox |
| `screenshots/05-shot5.png` | IndexedDB local storage — your prospect list stays local by default |

## Icons

- 44×44 (store), 50×50, 120×120, 192×192, 512×512 (repo `icons/`, all generated at assembly).
- Design: product icon glyph, no text.

## Legal / privacy URLs (live)

- Privacy policy: https://lm203688.github.io/outreachkit-lx/pages/privacy.html
- Terms of service: https://lm203688.github.io/outreachkit-lx/pages/terms.html
- Refund policy: https://lm203688.github.io/outreachkit-lx/pages/refund.html

## Release notes

v1.0.0 initial release.

## Open item — out-of-band Paddle (O3)

The Pro upgrade is purchased through **Paddle** (out-of-band checkout), not Microsoft IAP. This path is validated live on PicPress Pro and TextLoom (both MSIX + out-of-band Paddle). If certification flags in-app payments, submit the free-tier store build and keep the PWA (with Paddle Pro) as the full version.
