export type SubjectKey = 'calculus' | 'biology' | 'cs';
export type StudioMode = 'visual' | 'live';
export type SceneId = 1 | 2 | 3;
export type AnalogyKey = 'driving' | 'cooking' | 'gaming' | 'music';

export interface SpatialBranchItem {
  id: string;
  num: string;
  label: string;
  summary: string;
  accent: 'teal' | 'sky' | 'amber';
  focusProgress: number;
  inspectDetail: string;
  inspectExplanation: string;
}

export interface InspectableElement {
  id: string;
  label: string;
  eyebrow: string;
  detail: string;
  explanation: string;
  simpler: string;
  focusProgress?: number;
}

export interface RecallCheckItem {
  prompt: string;
  options: string[];
  correctIndex: number;
  correctFeedback: string;
  coachFeedback: string;
  remediateLabel: string;
  remediateProgress: number;
}

export interface PracticeChallengeItem {
  title: string;
  prompt: string;
  hint: string;
  options: string[];
  correctIndex: number;
  solution: string;
}

export interface LiveQAItem {
  id: string;
  question: string;
  focusProgress: number;
  spotlightId: string;
  toolCallLabel: string;
  answer: string;
}

export interface AnalogyItem {
  label: string;
  short: string;
  stageAnchor: string;
}

export interface StackStep {
  phase: string;
  activeLine: number;
  nValue: number;
  returnValue: string;
  frames: Array<{ call: string; state: 'waiting' | 'base' | 'returned'; output?: string }>;
  note: string;
}

export interface SubjectLesson {
  key: SubjectKey;
  tab: string;
  doc: string;
  docPage: string;
  strategyLabel: string;
  scene2Title: string;
  prompt: string;
  mapCenter: string;
  mapSubtitle: string;
  pdfExcerpt: string;
  pdfPlainEnglish: string;
  branches: SpatialBranchItem[];
  captions: Record<SceneId, string>;
  analogies: Record<AnalogyKey, AnalogyItem>;
  elements: Record<string, InspectableElement>;
  recall: RecallCheckItem;
  practice: PracticeChallengeItem;
  liveQA: LiveQAItem[];
  defaultProgress: number;
}

export const PYTHON_FACTORIAL_LINES: string[] = [
  'def factorial(n):',
  '    if n == 1:',
  '        return 1',
  '    return n * factorial(n - 1)',
];

export const RECURSION_STEPS: StackStep[] = [
  {
    phase: 'Push frame 1',
    activeLine: 4,
    nValue: 4,
    returnValue: 'waiting...',
    frames: [{ call: 'factorial(4)', state: 'waiting', output: '4 × factorial(3)' }],
    note: 'Calls factorial(3) and pauses on the stack.',
  },
  {
    phase: 'Push frame 2',
    activeLine: 4,
    nValue: 3,
    returnValue: 'waiting...',
    frames: [
      { call: 'factorial(4)', state: 'waiting', output: '4 × ?' },
      { call: 'factorial(3)', state: 'waiting', output: '3 × factorial(2)' },
    ],
    note: 'Pushes another frame waiting on factorial(2).',
  },
  {
    phase: 'Push frame 3',
    activeLine: 4,
    nValue: 2,
    returnValue: 'waiting...',
    frames: [
      { call: 'factorial(4)', state: 'waiting', output: '4 × ?' },
      { call: 'factorial(3)', state: 'waiting', output: '3 × ?' },
      { call: 'factorial(2)', state: 'waiting', output: '2 × factorial(1)' },
    ],
    note: 'One call away from hitting the floor.',
  },
  {
    phase: 'Base case reached',
    activeLine: 3,
    nValue: 1,
    returnValue: '1',
    frames: [
      { call: 'factorial(4)', state: 'waiting', output: '4 × ?' },
      { call: 'factorial(3)', state: 'waiting', output: '3 × ?' },
      { call: 'factorial(2)', state: 'waiting', output: '2 × ?' },
      { call: 'factorial(1)', state: 'base', output: 'returns 1' },
    ],
    note: 'Line 2 catches n == 1, stops stacking, and hands back 1.',
  },
  {
    phase: 'Unwind → 2',
    activeLine: 4,
    nValue: 2,
    returnValue: '2',
    frames: [
      { call: 'factorial(4)', state: 'waiting', output: '4 × ?' },
      { call: 'factorial(3)', state: 'waiting', output: '3 × ?' },
      { call: 'factorial(2)', state: 'returned', output: '2 × 1 = 2' },
    ],
    note: 'factorial(2) receives 1, multiplies, and pops off the stack.',
  },
  {
    phase: 'Unwind → 6',
    activeLine: 4,
    nValue: 3,
    returnValue: '6',
    frames: [
      { call: 'factorial(4)', state: 'waiting', output: '4 × ?' },
      { call: 'factorial(3)', state: 'returned', output: '3 × 2 = 6' },
    ],
    note: 'factorial(3) receives 2, multiplies, and returns 6.',
  },
  {
    phase: 'Complete → 24',
    activeLine: 4,
    nValue: 4,
    returnValue: '24',
    frames: [{ call: 'factorial(4)', state: 'returned', output: '4 × 6 = 24' }],
    note: 'Top frame multiplies 4 × 6 and returns the final answer: 24.',
  },
];

export const SUBJECT_LESSONS: Record<SubjectKey, SubjectLesson> = {
  calculus: {
    key: 'calculus',
    tab: 'Calculus',
    doc: '@Calc_Week3.pdf',
    docPage: 'p. 18',
    strategyLabel: 'Interactive Plot',
    scene2Title: 'Tangent Slope Lab',
    prompt: 'Why is a derivative just instant slope?',
    mapCenter: 'Derivative f′(x)',
    mapSubtitle: 'Instant rate of change',
    pdfExcerpt: 'f′(x) = lim(h→0) [ f(x + h) − f(x) ] / h',
    pdfPlainEnglish:
      'Shrink the step h until the secant line touches the curve at a single point — its tilt is the derivative.',
    defaultProgress: 0.72,
    branches: [
      {
        id: 'calc-curve',
        num: '01',
        label: 'Curve Height f(x)',
        summary: 'Your exact elevation on the hill right now.',
        accent: 'sky',
        focusProgress: 0.82,
        inspectDetail: 'f(x) = 0.25x² gives position, not speed.',
        inspectExplanation:
          'Students often mix up height f(x) with slope f′(x). Even when two points sit at the exact same height (like x = −2 and x = +2), one is sliding downhill while the other is climbing uphill.',
      },
      {
        id: 'calc-tangent',
        num: '02',
        label: 'Tangent Slope f′(x)',
        summary: 'How steeply the ground tilts under your boots.',
        accent: 'teal',
        focusProgress: 0.72,
        inspectDetail: 'f′(x) = 0.5x measures rise per 1-unit step right.',
        inspectExplanation:
          'The teal tangent line shows the exact direction you would fly off if you let go of the curve at that instant. The amber triangle visualizes rise (Δy) over run (Δx = 1).',
      },
      {
        id: 'calc-valley',
        num: '03',
        label: 'Turning Point (x = 0)',
        summary: 'Where slope flattens to zero before reversing.',
        accent: 'amber',
        focusProgress: 0.5,
        inspectDetail: 'At x = 0, f′(0) = 0.00 — perfectly level.',
        inspectExplanation:
          'Every smooth minimum or maximum has a zero derivative. Setting f′(x) = 0 is how optimization and machine learning locate the bottom of a valley.',
      },
    ],
    captions: {
      1: 'Before touching any limit algebra, see the whole map: height f(x) tells you where you are, while derivative f′(x) tells you how steep the slope is right now.',
      2: 'Watch the teal tangent line glide along the curve. Steep climbs give positive slopes, the bottom valley flattens to zero, and downhill drops turn negative.',
      3: 'Lock it in before moving on — test your intuition on what happens to the tangent at the bottom of the valley.',
    },
    analogies: {
      driving: {
        label: 'Driving',
        short: 'Like your car speedometer at one exact second, not your trip average.',
        stageAnchor: 'Speedometer reading at one exact instant',
      },
      cooking: {
        label: 'Cooking',
        short: 'Like how fast the oven climbs at minute 12, not the whole roast.',
        stageAnchor: 'Degrees per minute rising right now',
      },
      gaming: {
        label: 'Gaming',
        short: 'Like burst DPS during a two-second combo, not total match damage.',
        stageAnchor: 'Instant burst DPS at this frame',
      },
      music: {
        label: 'Music',
        short: 'Like the exact tempo shift in one measure of a song.',
        stageAnchor: 'Live tempo change on this beat',
      },
    },
    elements: {
      'calc-valley': {
        id: 'calc-valley',
        label: 'Valley Minimum (x = 0)',
        eyebrow: 'Critical Point',
        detail: 'f(0) = 0.00 · slope f′(0) = 0.00',
        explanation:
          'At x = 0, the curve has finished falling and has not started rising yet. For one frozen moment the tangent lies flat, so f′(0) = 0.',
        simpler:
          'Picture tossing a ball straight up: at the very top, its speed hits zero for a split second before falling back down.',
        focusProgress: 0.5,
      },
      'calc-tangent': {
        id: 'calc-tangent',
        label: 'Tangent & Rise/Run Triangle',
        eyebrow: 'Derivative Geometry',
        detail: 'Slope = Δy / Δx = 0.5x',
        explanation:
          'Move 1 unit right along the amber base and look how far up or down the tangent goes. That vertical leg is the exact derivative f′(x).',
        simpler:
          'It is just how many steps up (or down) a ramp climbs for every single step forward you take.',
        focusProgress: 0.78,
      },
      'calc-curve': {
        id: 'calc-curve',
        label: 'Parabola f(x) = 0.25x²',
        eyebrow: 'Original Function',
        detail: 'Power rule: d/dx (0.25x²) = 0.5x',
        explanation:
          'Because x is squared, moving twice as far from the center makes the curve four times taller — so the tilt grows linearly as 0.5x.',
        simpler:
          'Every step further from the valley makes the hill noticeably steeper than the step before.',
        focusProgress: 0.86,
      },
    },
    recall: {
      prompt: 'At the bottom of the valley (x = 0), what is the derivative f′(0)?',
      options: ['0 — the tangent lies completely flat', 'Negative — still moving downhill', 'Positive — already climbing'],
      correctIndex: 0,
      correctFeedback:
        'Spot on! At any smooth valley or peak, the tangent flattens out so f′(x) = 0. Spaced review scheduled in 3 days.',
      coachFeedback:
        'Close — right at x = 0 the curve has stopped falling and has not started climbing yet, so the tangent is completely flat (slope = 0).',
      remediateLabel: 'Pin tangent at x = 0 to see it',
      remediateProgress: 0.5,
    },
    practice: {
      title: 'Quick Slope Check',
      prompt: 'For f(x) = 0.25x², what is the instant slope f′(x) when x = 4?',
      hint: 'Apply the power rule: bring the 2 down in front of 0.25 to get f′(x) = 0.5x, then plug in x = 4.',
      options: ['+2.0', '+4.0', '+1.0'],
      correctIndex: 0,
      solution: 'f′(x) = 2 · 0.25 · x = 0.5x. Substituting x = 4 gives f′(4) = 0.5 × 4 = +2.0.',
    },
    liveQA: [
      {
        id: 'zero',
        question: 'Why does the slope hit zero at the bottom?',
        focusProgress: 0.5,
        spotlightId: 'calc-valley',
        toolCallLabel: 'set_stage_state(x = 0.0)',
        answer:
          'Right at the valley, the curve stops falling and hasn’t started climbing yet. For one frozen moment the tangent lies completely flat, so its slope is 0.',
      },
      {
        id: 'steep',
        question: 'What happens as x moves further right?',
        focusProgress: 0.88,
        spotlightId: 'calc-tangent',
        toolCallLabel: 'set_stage_state(x = +1.8)',
        answer:
          'Watch the amber rise-over-run triangle stretch taller. Because x is squared, each step right lifts the curve faster than the one before.',
      },
    ],
  },

  biology: {
    key: 'biology',
    tab: 'Biology',
    doc: '@Neuro_Slides.pdf',
    docPage: 'p. 14',
    strategyLabel: 'Physiology Lab',
    scene2Title: 'Action Potential & Ion Gates',
    prompt: 'How does a neuron fire a signal?',
    mapCenter: 'Action Potential',
    mapSubtitle: 'All-or-nothing electrical pulse',
    pdfExcerpt:
      'Depolarization initiates when membrane potential exceeds threshold (−55 mV), opening voltage-gated Na⁺ channels.',
    pdfPlainEnglish:
      'Cross −55 mV and sodium doors fly open for a full +30 mV spike; then potassium doors open to reset the cell.',
    defaultProgress: 0.35,
    branches: [
      {
        id: 'bio-rest',
        num: '01',
        label: 'Resting (−70 mV)',
        summary: 'Inside stays negative — primed like a loaded spring.',
        accent: 'sky',
        focusProgress: 0.1,
        inspectDetail: 'Both Na⁺ and K⁺ voltage gates stay shut at −70 mV.',
        inspectExplanation:
          'A resting neuron is never truly "off" — its pumps keep sodium piled outside so the cell is ready to fire in under a millisecond.',
      },
      {
        id: 'bio-na',
        num: '02',
        label: 'Na⁺ Spike (+30 mV)',
        summary: 'Cross −55 mV and sodium floods inside.',
        accent: 'teal',
        focusProgress: 0.34,
        inspectDetail: 'Positive Na⁺ ions rush inward, flipping voltage to +30 mV.',
        inspectExplanation:
          'Crossing −55 mV trips a positive-feedback chain reaction: more open Na⁺ channels let in more positive charge, driving the spike all the way to +30 mV.',
      },
      {
        id: 'bio-k',
        num: '03',
        label: 'K⁺ Reset (−80 mV)',
        summary: 'Potassium exits to bring the membrane back down.',
        accent: 'amber',
        focusProgress: 0.58,
        inspectDetail: 'Na⁺ gates inactivate at +30 mV while K⁺ gates swing open.',
        inspectExplanation:
          'At the peak, sodium doors slam shut and potassium pours outward, pulling voltage down past −70 mV (brief refractory dip) so signals only travel one way.',
      },
    ],
    captions: {
      1: 'Pulled straight from @Neuro_Slides.pdf p. 14: an action potential is just three coordinated gate states — rest, sodium rush, and potassium reset.',
      2: 'Once membrane voltage crosses −55 mV, teal Na⁺ gates snap open and voltage spikes to +30 mV before amber K⁺ gates open to reset the cell.',
      3: 'Check your memory: what exact voltage flips the all-or-nothing switch?',
    },
    analogies: {
      driving: {
        label: 'Driving',
        short: 'Like pressing the gas past a click-point that launches the car forward.',
        stageAnchor: 'Past the pedal click-point → full launch',
      },
      cooking: {
        label: 'Cooking',
        short: 'Like water staying calm until 100°C, then snapping into a full boil.',
        stageAnchor: 'Calm until boiling point, then full surge',
      },
      gaming: {
        label: 'Gaming',
        short: 'Like filling an ultimate meter: once it hits threshold, it fires at full power.',
        stageAnchor: 'Ultimate bar hits 100% → full cast',
      },
      music: {
        label: 'Music',
        short: 'Like plucking a guitar string hard enough to send one crisp wave down the neck.',
        stageAnchor: 'Hard pluck sends one crisp traveling wave',
      },
    },
    elements: {
      'bio-thresh': {
        id: 'bio-thresh',
        label: 'Threshold Line (−55 mV)',
        eyebrow: 'All-or-Nothing Trigger',
        detail: 'Below −55 mV: fizzles out · Above −55 mV: full +30 mV spike',
        explanation:
          'Neurons don’t fire "half spikes." A weak stimulus that stops at −60 mV dies immediately, whereas crossing −55 mV guarantees a full-strength action potential.',
        simpler:
          'Think of a light switch: pushing it 40% does nothing, but past the click-point it snaps all the way on.',
        focusProgress: 0.24,
      },
      'bio-na': {
        id: 'bio-na',
        label: 'Na⁺ Sodium Channel',
        eyebrow: 'Depolarization Gate',
        detail: 'Opens at −55 mV · Lets positive Na⁺ rush INTO the axon',
        explanation:
          'Because the cell interior is negatively charged and sodium is concentrated outside, opening this channel pulls Na⁺ inward at explosive speed.',
        simpler:
          'Like opening the stadium doors for a huge crowd waiting outside — positive sodium floods straight in.',
        focusProgress: 0.35,
      },
      'bio-k': {
        id: 'bio-k',
        label: 'K⁺ Potassium Channel',
        eyebrow: 'Repolarization Gate',
        detail: 'Opens near +30 mV · Lets positive K⁺ rush OUT of the axon',
        explanation:
          'Right as sodium gates lock shut at the peak, potassium channels swing wide so positive charge exits, resetting the membrane for the next signal.',
        simpler:
          'It is the release valve that drains positive charge back out so the neuron can fire again.',
        focusProgress: 0.56,
      },
    },
    recall: {
      prompt: 'What voltage triggers voltage-gated Na⁺ channels to snap open and fire the spike?',
      options: ['−55 mV (threshold)', '−70 mV (resting potential)', '+30 mV (peak voltage)'],
      correctIndex: 0,
      correctFeedback:
        'Locked in! Crossing −55 mV triggers the full all-or-nothing Na⁺ rush. Spaced review scheduled in 3 days.',
      coachFeedback:
        'Good catch — −70 mV is resting and +30 mV is where Na⁺ gates close. The firing threshold is −55 mV.',
      remediateLabel: 'Jump to −55 mV on the membrane lab',
      remediateProgress: 0.24,
    },
    practice: {
      title: 'Ion Channel Prediction',
      prompt: 'If a toxin blocks voltage-gated K⁺ channels during an action potential, what fails first?',
      hint: 'Remember which ion exits the cell after +30 mV to bring voltage back down.',
      options: [
        'Repolarization (falling back to −70 mV)',
        'Crossing the −55 mV threshold',
        'Na⁺ rushing into the cell',
      ],
      correctIndex: 0,
      solution:
        'Na⁺ still enters normally to reach +30 mV, but without K⁺ leaving the cell, the neuron cannot rapidly repolarize back to rest.',
    },
    liveQA: [
      {
        id: 'thresh',
        question: 'Why doesn’t a tiny signal fire the neuron?',
        focusProgress: 0.24,
        spotlightId: 'bio-thresh',
        toolCallLabel: 'spotlight_element(threshold_−55mV)',
        answer:
          'Sodium gates stay shut until voltage crosses −55 mV. Below that line, nothing fires. Cross it, and the whole spike fires at full strength every time.',
      },
      {
        id: 'reset',
        question: 'How does the cell reset so fast?',
        focusProgress: 0.56,
        spotlightId: 'bio-k',
        toolCallLabel: 'spotlight_element(K⁺_channel)',
        answer:
          'Right at +30 mV, sodium gates snap shut and amber potassium gates swing open, letting positive charge rush back out so the neuron drops back to rest.',
      },
    ],
  },

  cs: {
    key: 'cs',
    tab: 'Computer Science',
    doc: '@Algorithms_Ch4.pdf',
    docPage: 'p. 92',
    strategyLabel: 'Code & Stack Trace',
    scene2Title: 'Live Call Stack Trace',
    prompt: 'How does recursion actually unwind?',
    mapCenter: 'Recursion',
    mapSubtitle: 'Shrink to base case, then unwind',
    pdfExcerpt: 'n! = n × (n − 1)!  for n > 1,  and  1! = 1',
    pdfPlainEnglish:
      'Pause each call on a stack until n hits 1, then hand answers back up one frame at a time.',
    defaultProgress: 0.48,
    branches: [
      {
        id: 'cs-push',
        num: '01',
        label: 'Push Smaller Calls',
        summary: 'Each call pauses on the stack and calls n − 1.',
        accent: 'sky',
        focusProgress: 0.22,
        inspectDetail: 'Frames stack downwards: 4 → 3 → 2 → 1.',
        inspectExplanation:
          'A recursive function does NOT finish before calling itself — it freezes its local variable n on the call stack and waits for the smaller call to return.',
      },
      {
        id: 'cs-base',
        num: '02',
        label: 'Base Case (n == 1)',
        summary: 'The floor that stops infinite recursion.',
        accent: 'amber',
        focusProgress: 0.5,
        inspectDetail: 'Line 2–3 returns 1 without making another call.',
        inspectExplanation:
          'Without a reachable base case, calls keep pushing frames forever until the program crashes with a Stack Overflow.',
      },
      {
        id: 'cs-unwind',
        num: '03',
        label: 'Unwind & Multiply',
        summary: 'Pop waiting frames in reverse: 1 → 2 → 6 → 24.',
        accent: 'teal',
        focusProgress: 0.88,
        inspectDetail: 'Each waiting frame multiplies its saved n by the returned value.',
        inspectExplanation:
          'The multiplication actually happens on the WAY BACK UP — last frame pushed is the first frame resolved (LIFO).',
      },
    ],
    captions: {
      1: 'Every recursive function has two halves: pushing smaller calls onto the stack until the base case, then unwinding answers back up.',
      2: 'Watch Line 4 stack waiting frames until Line 2 catches the base case at n == 1, then multiplies its way cleanly back to 24.',
      3: 'Quick check: test what happens if you forget the base case.',
    },
    analogies: {
      driving: {
        label: 'Driving',
        short: 'Like following detour signs inward, then retracing every turn back home.',
        stageAnchor: 'Detour inward to base, then retrace home',
      },
      cooking: {
        label: 'Cooking',
        short: 'Like stacking bowls while prepping, then lifting them off from the top down.',
        stageAnchor: 'Stack bowls down, lift off top-first',
      },
      gaming: {
        label: 'Gaming',
        short: 'Like opening nested treasure chests until you find the key, then unlocking back out.',
        stageAnchor: 'Nested chests until key at n == 1',
      },
      music: {
        label: 'Music',
        short: 'Like a melody repeating one step lower until it lands on the root note.',
        stageAnchor: 'Step down to root note, then resolve up',
      },
    },
    elements: {
      'cs-line-1': {
        id: 'cs-line-1',
        label: 'Line 1 · def factorial(n):',
        eyebrow: 'Fresh Stack Frame',
        detail: 'Each call gets its own private copy of n.',
        explanation:
          'Even though it is the same function name, every active call lives in its own stack frame with its own separate n (4, 3, 2, and 1 exist simultaneously!).',
        simpler:
          'Like handing four different people sticky notes labeled n = 4, 3, 2, and 1.',
        focusProgress: 0.14,
      },
      'cs-base': {
        id: 'cs-base',
        label: 'Line 2–3 · Base Case (if n == 1)',
        eyebrow: 'Stopping Condition',
        detail: 'Returns 1 immediately — no new recursive call.',
        explanation:
          'This single check turns an infinite loop into a finite staircase. Once factorial(1) returns 1, the waiting frames above can finally multiply.',
        simpler:
          'It is the floor at the bottom of the stairwell where you turn around and walk back up.',
        focusProgress: 0.5,
      },
      'cs-unwind': {
        id: 'cs-unwind',
        label: 'Line 4 · return n * factorial(n - 1)',
        eyebrow: 'Recursive Step & Unwind',
        detail: 'Pauses before multiplying until factorial(n - 1) finishes.',
        explanation:
          'Python evaluates factorial(n - 1) BEFORE doing the multiplication. That is why 2 × 1, 3 × 2, and 4 × 6 happen in reverse order as frames pop.',
        simpler:
          'Each person waits for the answer from below before multiplying by their own number.',
        focusProgress: 0.84,
      },
    },
    recall: {
      prompt: 'What happens if you accidentally delete `if n == 1: return 1`?',
      options: [
        'Infinite frames push until Stack Overflow',
        'Python automatically stops at 0',
        'It returns 24 in fewer steps',
      ],
      correctIndex: 0,
      correctFeedback:
        'Exactly right! Without a base case, n goes 0, −1, −2... forever until memory runs out. Spaced review scheduled in 3 days.',
      coachFeedback:
        'Not quite — without the base case check, factorial keeps calling factorial(0), factorial(−1), and overflows the call stack.',
      remediateLabel: 'Highlight Line 2–3 on the stack trace',
      remediateProgress: 0.5,
    },
    practice: {
      title: 'Trace Depth Challenge',
      prompt: 'How many frames sit on the call stack at the deepest moment of factorial(5)?',
      hint: 'Count every frame from factorial(5) down through the base case factorial(1).',
      options: ['5 frames', '4 frames', '120 frames'],
      correctIndex: 0,
      solution:
        'Calls push factorial(5) → (4) → (3) → (2) → (1) simultaneously before unwinding, giving a peak depth of 5 frames (O(n) stack space).',
    },
    liveQA: [
      {
        id: 'base',
        question: 'What happens if I forget the base case?',
        focusProgress: 0.5,
        spotlightId: 'cs-base',
        toolCallLabel: 'set_stage_state(step = 4 · Line 3)',
        answer:
          'Without n == 1 returning 1, each call keeps stacking a new frame forever until memory runs out — that’s a stack overflow.',
      },
      {
        id: 'unwind',
        question: 'Why do the numbers multiply on the way back up?',
        focusProgress: 0.88,
        spotlightId: 'cs-unwind',
        toolCallLabel: 'set_stage_state(step = 7 · Unwind)',
        answer:
          'Each waiting frame holds its own n until the call below hands back a result. Once 1 returns, every frame finishes in reverse order: 2, then 6, then 24.',
      },
    ],
  },
};
