#!/usr/bin/env node
/**
 * Generate the continuous 60-Second Master Video voiceover + exact word-level
 * millisecond timestamps via ElevenLabs `/with-timestamps`, plus the short victory clip.
 *
 * Outputs:
 *   - public/audio/lesson/master-lesson.mp3  (continuous ~60s studio narration)
 *   - public/audio/lesson/complete.mp3       (short post-test victory voiceover)
 *   - src/components/memory-lesson/generatedTimeline.ts (exact word & cue timestamps!)
 *
 * Usage:
 *   ELEVENLABS_API_KEY="sk_..." node scripts/generate-elevenlabs-audio.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const API_KEY = process.env.ELEVENLABS_API_KEY;
// Liam — Energetic, Social Media Creator (young, confident, charismatic Western narrator)
const VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'TX3LPaxmHKxFdv7VOQHJ';
const MODEL_ID = process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2';

const AUDIO_DIR = path.join(__dirname, '..', 'public', 'audio', 'lesson');
const TIMELINE_OUT = path.join(
  __dirname,
  '..',
  'src',
  'components',
  'memory-lesson',
  'generatedTimeline.ts',
);

const MASTER_SCRIPT =
  'Ever stare at a study list ten times and still blank out on the exam? ' +
  'Watch what happens when you stop reading, and start seeing. ' +
  'In the next sixty seconds, you are going to memorize the first five chemistry elements, and recite them backwards, by parking them on a car you already know. Ready? ' +
  'Start at the front grille. Picture a bright red fire hydrant slamming right into it, blasting ice-cold water everywhere. Fire hydrant sounds like Hydrogen, number one. ' +
  'Move up to the hood. Five giant glowing balloons yank the metal hood wide open and float the whole front of the car off the ground. Balloons mean Helium, number two. ' +
  'Now look at the windshield. A massive light bulb snaps onto the glass and explodes with a blinding electric flash. Light bulb locks in Lithium, number three. ' +
  'Dive inside to the dashboard. Someone smashed giant purple berries straight across your speedometer, oozing juice right down the glass. Berries mean Beryllium, number four. ' +
  'Finally, pop the rear trunk. Out leaps a loud, muddy wild boar kicking dust into the air! Wild boar gives you Boron, number five. ' +
  'All five locked in, in under a minute. Now prove it to your own brain: start at the trunk, and name them backwards.';

const COMPLETE_SCRIPT =
  'Boom! Look at what your brain just pulled off in under a minute. Now imagine Lucid doing this automatically for your own lecture slides, PDFs, and toughest exams.';

function buildWordTimings(alignment) {
  const chars = alignment.characters || [];
  const starts = alignment.character_start_times_seconds || [];
  const ends = alignment.character_end_times_seconds || [];
  const words = [];

  let curWord = '';
  let wordStart = -1;
  let wordEnd = -1;
  let charOffset = 0;

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (/\s/.test(ch)) {
      if (curWord) {
        words.push({
          word: curWord,
          start: Number(wordStart.toFixed(3)),
          end: Number(wordEnd.toFixed(3)),
          charIndex: charOffset,
        });
        curWord = '';
        wordStart = -1;
      }
    } else {
      if (!curWord) {
        wordStart = starts[i] ?? 0;
        charOffset = i;
      }
      curWord += ch;
      wordEnd = ends[i] ?? wordStart + 0.1;
    }
  }
  if (curWord) {
    words.push({
      word: curWord,
      start: Number(wordStart.toFixed(3)),
      end: Number(wordEnd.toFixed(3)),
      charIndex: charOffset,
    });
  }
  return words;
}

function findPhraseStart(text, alignment, phrase) {
  const idx = text.toLowerCase().indexOf(phrase.toLowerCase());
  if (idx < 0) return null;
  const starts = alignment.character_start_times_seconds || [];
  return Number((starts[idx] ?? 0).toFixed(3));
}

async function generateWithTimestamps(text, outFileName) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/with-timestamps`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': API_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text,
      model_id: MODEL_ID,
      output_format: 'mp3_44100_128',
      voice_settings: {
        stability: 0.44,
        similarity_boost: 0.8,
        style: 0.42,
        use_speaker_boost: true,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ElevenLabs error (${res.status}) for ${outFileName}: ${errText}`);
  }

  const data = await res.json();
  if (!data.audio_base64) {
    throw new Error(`Missing audio_base64 in ElevenLabs response for ${outFileName}`);
  }

  const buffer = Buffer.from(data.audio_base64, 'base64');
  const outPath = path.join(AUDIO_DIR, outFileName);
  fs.writeFileSync(outPath, buffer);
  console.log(`✓ Saved ${path.relative(process.cwd(), outPath)} (${(buffer.length / 1024).toFixed(1)} KB)`);
  return data.alignment;
}

async function main() {
  if (!API_KEY) {
    console.error('Missing ELEVENLABS_API_KEY.');
    process.exit(1);
  }

  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  console.log(
    `Generating continuous master video voiceover (${MASTER_SCRIPT.length} chars) + finale (${COMPLETE_SCRIPT.length} chars) with voice ${VOICE_ID}...`,
  );

  const masterAlignment = await generateWithTimestamps(MASTER_SCRIPT, 'master-lesson.mp3');
  await generateWithTimestamps(COMPLETE_SCRIPT, 'complete.mp3');

  const words = buildWordTimings(masterAlignment);
  const totalDuration = Number(
    (words.length > 0 ? words[words.length - 1].end + 0.55 : 60).toFixed(3),
  );

  // Extract frame-accurate director cue timestamps directly from Liam's exact spoken words!
  const cues = {
    hookStart: 0,
    stopReading: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'Watch what happens') ?? 4.2,
    carReveal: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'In the next sixty seconds') ?? 7.4,
    stop1Start: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'Start at the front grille') ?? 15.2,
    stop1Impact: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'fire hydrant slamming') ?? 17.5,
    stop1Badge: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'Hydrogen') ?? 21.8,
    stop2Start: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'Move up to the hood') ?? 24.4,
    stop2Impact: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'giant glowing balloons') ?? 26.2,
    stop2Badge: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'Helium') ?? 31.2,
    stop3Start: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'Now look at the windshield') ?? 33.6,
    stop3Impact: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'massive light bulb') ?? 35.6,
    stop3Flash: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'blinding electric flash') ?? 37.8,
    stop3Badge: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'Lithium') ?? 40.5,
    stop4Start: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'Dive inside to the dashboard') ?? 42.8,
    stop4Impact: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'smashed giant purple berries') ?? 45.0,
    stop4Badge: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'Beryllium') ?? 49.8,
    stop5Start: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'Finally, pop the rear trunk') ?? 52.2,
    stop5Impact: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'loud, muddy wild boar') ?? 54.4,
    stop5Badge: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'Boron') ?? 58.2,
    recapStart: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'All five locked in') ?? 60.4,
    backwardsWave: findPhraseStart(MASTER_SCRIPT, masterAlignment, 'start at the trunk') ?? 63.5,
    totalDuration,
  };

  // Group words into crisp 5-8 word Reels/YouTube subtitle lines for ultra-clean on-video captions
  const subtitleLines = [];
  let bucket = [];
  for (let i = 0; i < words.length; i += 1) {
    const w = words[i];
    bucket.push(w);
    const endsSentence = /[.?!,:]$/.test(w.word);
    if (bucket.length >= 7 || (endsSentence && bucket.length >= 3) || i === words.length - 1) {
      subtitleLines.push({
        start: bucket[0].start,
        end: bucket[bucket.length - 1].end,
        words: bucket.map(({ word, start, end }) => ({ word, start, end })),
      });
      bucket = [];
    }
  }

  const tsContent = `/* AUTO-GENERATED by scripts/generate-elevenlabs-audio.mjs — exact ElevenLabs word & cue timestamps */

export interface TimedWord {
  word: string;
  start: number;
  end: number;
}

export interface SubtitleLine {
  start: number;
  end: number;
  words: TimedWord[];
}

export interface MasterCuePoints {
  hookStart: number;
  stopReading: number;
  carReveal: number;
  stop1Start: number;
  stop1Impact: number;
  stop1Badge: number;
  stop2Start: number;
  stop2Impact: number;
  stop2Badge: number;
  stop3Start: number;
  stop3Impact: number;
  stop3Flash: number;
  stop3Badge: number;
  stop4Start: number;
  stop4Impact: number;
  stop4Badge: number;
  stop5Start: number;
  stop5Impact: number;
  stop5Badge: number;
  recapStart: number;
  backwardsWave: number;
  totalDuration: number;
}

export const MASTER_VOICE_NAME = 'Liam';

export const MASTER_CUES: MasterCuePoints = ${JSON.stringify(cues, null, 2)};

export const MASTER_SUBTITLES: SubtitleLine[] = ${JSON.stringify(subtitleLines, null, 2)};
`;

  fs.writeFileSync(TIMELINE_OUT, tsContent);
  console.log(`✓ Saved exact timestamps (${words.length} words, ${totalDuration}s total) -> ${path.relative(process.cwd(), TIMELINE_OUT)}`);
  console.log('Director Cue Sheet:', cues);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
