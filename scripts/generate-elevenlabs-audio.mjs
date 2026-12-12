#!/usr/bin/env node
/**
 * Generate ultra-realistic human tutor voiceover MP3s for the 60-Second Lesson
 * using ElevenLabs ONCE offline -> saves static files to public/audio/lesson/*.mp3.
 *
 * Why pre-rendered static MP3s instead of calling ElevenLabs from the browser?
 *  1. Zero API key exposure in frontend code.
 *  2. Zero ongoing cost even with 100,000+ visitors (total script is ~1,000 chars,
 *     which fits 10x over inside ElevenLabs' FREE 10,000-char/month tier!).
 *  3. Instant playback (<50ms) across desktop & mobile Safari/Chrome.
 *
 * Usage:
 *   ELEVENLABS_API_KEY="sk_..." node scripts/generate-elevenlabs-audio.mjs
 *
 * Optional:
 *   ELEVENLABS_VOICE_ID="21m00Tcm4TlvDq8ikWAM" (default: Rachel — warm, clear tutor voice)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const API_KEY = process.env.ELEVENLABS_API_KEY;
// Alice — Clear, Engaging Educator (premade ElevenLabs voice, works on free tier)
const VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'Xb7hH8MSUJpSbSDYk0k2';
const MODEL_ID = process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2';

const OUT_DIR = path.join(__dirname, '..', 'public', 'audio', 'lesson');

const CLIPS = [
  {
    id: 'intro',
    text: 'Most students reread a list ten times and forget it by tomorrow. Let’s try something different: in sixty seconds, you’ll store five chemistry elements inside compartments on a car you already know — and recite them backwards.',
  },
  {
    id: 'spot-1',
    text: 'Stop one: your front grille. Picture a bright red fire hydrant jammed right into the grille, spraying cold water everywhere. Fire hydrant sounds like Hydrogen — element number one.',
  },
  {
    id: 'spot-2',
    text: 'Stop two: the hood. Giant shiny helium balloons are tied to the hood, yanking the whole front of the car up into the air. Balloons mean Helium — element number two.',
  },
  {
    id: 'spot-3',
    text: 'Stop three: the windshield. A giant glowing light bulb is flashing and buzzing right on the glass so bright you squint. Light bulb triggers Lithium — element number three.',
  },
  {
    id: 'spot-4',
    text: 'Stop four: inside on the dashboard. Someone smashed a handful of giant juicy berries right across your speedometer, dripping purple juice everywhere. Berries lock in Beryllium — number four.',
  },
  {
    id: 'spot-5',
    text: 'Stop five: pop the trunk. Out leaps a loud, muddy wild boar kicking dust across the street! A wild boar locks in Boron — element number five. Ready to test yourself backwards?',
  },
  {
    id: 'recall',
    text: 'Now let’s lock it in. Memory champions always test backwards first. Start at the rear trunk and work your way to the front grille.',
  },
  {
    id: 'complete',
    text: 'Look at what your brain just did in under a minute. Now imagine Lucid doing this automatically for your own lecture slides, PDFs, and toughest exams.',
  },
];

async function generateClip(clip) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': API_KEY,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text: clip.text,
      model_id: MODEL_ID,
      voice_settings: {
        stability: 0.52,
        similarity_boost: 0.78,
        style: 0.25,
        use_speaker_boost: true,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ElevenLabs error (${res.status}) for ${clip.id}: ${errText}`);
  }

  const buffer = Buffer.from(await res.arrayBuffer());
  const outPath = path.join(OUT_DIR, `${clip.id}.mp3`);
  fs.writeFileSync(outPath, buffer);
  console.log(`✓ Saved ${path.relative(process.cwd(), outPath)} (${(buffer.length / 1024).toFixed(1)} KB)`);
}

async function main() {
  if (!API_KEY) {
    console.error('Missing ELEVENLABS_API_KEY.');
    console.error('Run: ELEVENLABS_API_KEY="sk_..." node scripts/generate-elevenlabs-audio.mjs');
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const totalChars = CLIPS.reduce((sum, c) => sum + c.text.length, 0);
  console.log(`Generating ${CLIPS.length} realistic voice clips (${totalChars} characters total)...`);

  for (const clip of CLIPS) {
    await generateClip(clip);
  }

  console.log('\nDone! The 60-Second Lesson will automatically play your new human voice clips.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
