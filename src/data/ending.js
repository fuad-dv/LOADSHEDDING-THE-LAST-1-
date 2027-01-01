// Text, titles and timings of the ending. The puzzles themselves are in puzzles.js.

/** One flag per puzzle. All of them must be set before the current comes back. */
export const PUZZLE_FLAGS = ['candleLit', 'phoneFound', 'phoneCharging', 'windowOpen', 'coilLit'];

export const ENDING = {
  /** The ending also waits until this flag is off: no happy end with mosquitoes around. */
  waitFor: 'mosquitoesActive',
  /** What happens, in order. `wait` is the number of seconds after the step before it. */
  steps: [
    {
      wait: 3,
      action: 'bubble',
      speaker: 'আম্মু, পাশের রুম থেকে · Ammu, from the other room',
      title: 'ওই, পড়া শেষ হইছে?',
      detail: 'Hey, done studying?',
    },
    { wait: 4, action: 'power' },
    {
      wait: 1.5,
      action: 'message',
      title: 'কারেন্ট আইছে!!!',
      detail: 'The current is back! The whole neighbourhood is cheering.',
    },
    { wait: 3.2, action: 'subtitle', title: 'রাত এখনো শেষ হয় নাই...', detail: 'The night isn’t over...' },
    { wait: 3.5, action: 'result' },
  ],
};

/** The label in the top right corner. */
export const POWER_STATUS = {
  off: { title: 'কারেন্ট নাই', detail: 'Power cut' },
  on: { title: 'কারেন্ট আইছে', detail: 'Power is back' },
};

/** The first title whose `battery` the player reached is the one they get. */
export const SCORE_TITLES = [
  {
    battery: 70,
    title: 'লোডশেডিং মাস্টার',
    english: 'Load-shedding Master',
    joke: { title: 'বিদ্যুৎ অফিস তোমাকে চাকরি দিতে চায়', detail: 'The power company would like to offer you a job.' },
  },
  {
    battery: 40,
    title: 'মোমবাতি হিরো',
    english: 'Candle Hero',
    joke: { title: 'অন্ধকারে তুমিই আলো', detail: 'A light in the dark. A small, slightly melted one.' },
  },
  {
    battery: 15,
    title: 'মশার শিকার',
    english: 'Mosquito Victim',
    joke: { title: 'মশারা তোমাকে পাঁচ তারা দিয়েছে', detail: 'The mosquitoes rated you five stars. Delicious.' },
  },
  {
    battery: 0,
    title: '১% সারভাইভার',
    english: '1% Survivor',
    joke: { title: 'চার্জ নাই, তবু বেঁচে আছো', detail: 'No charge, no sleep, still alive. Respect.' },
  },
];

export const RESULT_TEXT = {
  battery: 'ফোনের চার্জ · Phone battery',
  puzzles: 'ধাঁধা শেষ · Puzzles done',
  playAgain: 'আবার খেলো · Play again',
  share: 'শেয়ার করো · Share',
  copied: 'লিংক কপি হয়েছে! · Link copied!',
  copyFailed: 'কপি হলো না, লিংকটা · Could not copy, here is the link:',
};

/** {title} and {battery} are filled in by the result screen. */
export const SHARE = {
  title: 'LOADSHEDDING: THE LAST 1%',
  text: 'কারেন্ট নাই, তবু আমি "{title}"! ফোনে চার্জ {battery}%। তুমি পারবা? Can you survive the load-shedding?',
};
