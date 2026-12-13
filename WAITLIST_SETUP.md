# Lucid $0 Waitlist Setup Guide (Google Sheets + Apps Script)

This connects your `mylucid.space` waitlist to a free personal Google Sheet — **no Google Cloud Platform billing account or credit card required**.

Every signup automatically:
1. Saves immediately on Step 1 (email + silent ad UTM tags + live demo engagement).
2. Updates the same row cleanly when the student finishes Step 2 (role, hardest subject, current workaround, and 15-min chat opt-in).
3. Sends a plain-text welcome email from you asking what topic is stressing them out this week.
4. Emails you immediately when a high-intent Earlyvangelist opts into a 15-minute founder chat.

---

## 5-Minute Setup

### 1. Create the Google Sheet
1. Go to [sheets.new](https://sheets.new) using your regular Gmail account.
2. Name the sheet **`Lucid Waitlist & Discovery CRM`**.

### 2. Paste the Apps Script
1. In the sheet menu, click **Extensions → Apps Script**.
2. Delete the default `function myFunction() {}` code.
3. Copy the entire contents of [`scripts/waitlist-apps-script.gs`](./scripts/waitlist-apps-script.gs) and paste it in.
4. Near the top of the script, check `FOUNDER_NAME` and `FOUNDER_EMAIL` (and paste a free [Cal.com](https://cal.com) or Calendly 15-min link into `BOOKING_URL` if you want one).
5. Press **Ctrl+S / Cmd+S** to save.

### 3. Deploy as a Web App
1. Click **Deploy → New deployment** (top right).
2. Click the gear icon next to *Select type* → choose **Web app**.
3. Set:
   - **Description:** `Lucid Waitlist v1`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Click **Deploy** → **Authorize access** → choose your Google account → click **Advanced → Go to ... (unsafe)** → **Allow** (this warning only appears because it is your own private script).
5. Copy the **Web app URL** (it ends in `/exec`).
6. Quick health check: paste that URL into a browser tab — you should see `{"ok":true,"service":"lucid-waitlist","status":"ready"}`.

### 4. Connect to `lucidwebsite`
Add these environment variables to your local `.env` **and** your website hosting dashboard (e.g. Vercel / Netlify Environment Variables), then redeploy:

```bash
REACT_APP_WAITLIST_ENDPOINT=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec

# Optional: free Cal.com or Calendly 15-minute discovery chat link
REACT_APP_FOUNDER_BOOKING_URL=https://cal.com/your-handle/15min
```

### 5. Track Your Ad Experiments via UTMs
When launching ads, append UTM tags to `https://mylucid.space/` so every signup automatically logs which ad angle converted:

- `https://mylucid.space/?utm_source=ig&utm_campaign=val1&utm_content=pdf_overwhelm`
- `https://mylucid.space/?utm_source=ig&utm_campaign=val1&utm_content=chatgpt_walls`
- `https://mylucid.space/?utm_source=ig&utm_campaign=val1&utm_content=exam_memory`

---

## Adding Realistic Human Tutor Voice (ElevenLabs — $0 Free Tier)

The animated visual memory video **never uses robotic browser speech**. Instead, it streams a single continuous studio master voiceover (`public/audio/lesson/master-lesson.mp3`) plus a celebratory victory clip (`complete.mp3`), synced to exact millisecond word-level timestamps in [`src/components/memory-lesson/generatedTimeline.ts`](./src/components/memory-lesson/generatedTimeline.ts) (zero runtime API cost, zero exposed API keys, instant playback on mobile & desktop).

To regenerate the narration (default voice: **Liam** `TX3LPaxmHKxFdv7VOQHJ`) and automatically re-sync all animation cue timestamps and on-video kinetic subtitles:

```bash
ELEVENLABS_API_KEY="sk_your_key" node scripts/generate-elevenlabs-audio.mjs
```

The full continuous script + victory clip is ~1,350 characters — easily fitting inside ElevenLabs’ free 10,000-character/month tier.

---

## PostHog Session Replay & Funnel Analytics

`lucidwebsite` uses `posthog-js` (matching `verity`) with **Session Replay**, **Heatmaps**, **Scroll Depth / Pageleave**, **Autocapture**, and custom **Waitlist + 60-Second Lesson funnel events** pre-wired.

### Setup (2 minutes)
1. Copy your **Project API Key** (`phc_...`) from PostHog → **Project Settings**.
   - **Pro tip:** You can use the **exact same Project API Key** as your `verity` app so a student's anonymous website session stitches directly to their product signup later!
2. Add these two environment variables to your local `.env` **and** Vercel/Netlify Environment Variables, then redeploy:

```bash
REACT_APP_POSTHOG_KEY=phc_your_project_token_here
REACT_APP_POSTHOG_HOST=https://us.i.posthog.com
```

3. In PostHog → **Session Replay → Settings**, make sure **Record user sessions** is enabled (and **Heatmaps** is toggled on if you want click/scroll maps).

### Custom Events Tracked Automatically
- `hero_try_lesson_clicked`, `faq_toggled`
- `memory_lesson_started` → `memory_lesson_step_viewed` → `memory_lesson_recall_started` → `memory_lesson_recall_answered` → `memory_lesson_completed` (`score`, `total`)
- `waitlist_modal_opened` → `waitlist_email_submitted` (identifies user by email) → `waitlist_discovery_completed` / `waitlist_discovery_skipped`
- `memory_guide_opened`, `founder_chat_booking_clicked`, `waitlist_share_link_copied`
