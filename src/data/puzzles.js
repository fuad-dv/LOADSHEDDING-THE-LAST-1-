// All puzzle data and object text lives here, so engine code never hard-codes it.

/** Display names of interactive objects. Each key matches `userData.id` in the scene. */
export const OBJECT_NAMES = {
  phone: 'ফোন · Phone',
  candle: 'মোমবাতি · Candle',
  'fan-switch': 'ফ্যানের সুইচ · Fan switch',
  'mosquito-coil': 'মশার কয়েল · Mosquito coil',
  'exam-routine': 'পরীক্ষার রুটিন · Exam routine',
  'desk-books': 'বইয়ের স্তূপ · Pile of books',
  'wall-shelf': 'দেয়ালের তাক · Wall shelf',
  'hand-fan': 'হাতপাখা · Hand fan',
  'desk-drawer': 'টেবিলের ড্রয়ার · Desk drawer',
  backpack: 'ব্যাগ · Backpack',
  matchbox: 'ম্যাচের বাক্স · Matchbox',
  pen: 'কলম · Pen',
  'power-bank': 'পাওয়ার ব্যাংক · Power bank',
};

/**
 * Objects the player can carry. The icon is shown in the inventory bar.
 * Optional: `needs` is a flag that must be set before it can be picked up, `flag` is set
 * by picking it up, and `message` is shown then.
 */
export const ITEMS = {
  // `new URL(...)` lets Vite find the file and give it the right address in the final build.
  matchbox: { icon: new URL('../assets/icons/matchbox.svg', import.meta.url).href },
  pen: { icon: new URL('../assets/icons/pen.svg', import.meta.url).href },
  'power-bank': {
    icon: new URL('../assets/icons/power-bank.svg', import.meta.url).href,
    needs: 'backpackOpen',
    flag: 'powerBankFound',
    message: { title: 'পাওয়ার ব্যাংক পাইছি!', detail: 'Got the power bank! Select it, then tap the phone, if you have it.' },
  },
  phone: {
    icon: new URL('../assets/icons/phone.svg', import.meta.url).href,
    needs: 'booksMoved',
    flag: 'phoneFound',
    message: { title: 'ফোন পাইছি! চার্জ ১%', detail: 'Got the phone! Battery: 1%. Nobody breathe.', kind: 'danger' },
  },
};

/** Progress at the start of a round. Add a flag here before using it. */
export const START_PROGRESS = {
  flags: {
    candleLit: false,
    drawerUnlocked: false,
    booksMoved: false,
    phoneFound: false,
    backpackOpen: false,
    powerBankFound: false,
    phoneCharging: false,
    windowOpen: false,
    coilLit: false,
  },
  battery: 1, // the phone starts at 1%
};

/** The task at the top of the screen. Once `flag` is set, `after` replaces `before`. */
export const OBJECTIVE = {
  before: { title: 'ফোনটা খুঁজে বের করো', detail: 'Find your phone' },
  flag: 'phoneFound',
  after: { title: 'ফোন পাওয়া গেছে', detail: 'Phone found' },
};

// ---- Puzzle 1: drawer -> matchbox -> candle ----
// A message is { title, detail }: Bangla on top, English below.

const DRAWER_CODE = '407';

/** The exam routine on the wall. The circled exam's room number opens the drawer. */
export const EXAM_ROUTINE = {
  title: 'পরীক্ষার রুটিন',
  columns: ['তারিখ Date', 'বিষয় Subject', 'রুম Room'],
  rows: [
    { date: '12', subject: 'বাংলা', english: 'Bangla', room: '204' },
    { date: '14', subject: 'ইংরেজি', english: 'English', room: '315' },
    { date: '17', subject: 'গণিত', english: 'Math', room: '118' },
    { date: '19', subject: 'পদার্থ', english: 'Physics', room: DRAWER_CODE, circled: true },
    { date: '21', subject: 'আইসিটি', english: 'ICT', room: '226' },
  ],
  note: 'বাঁচাও! HELP!', // scribbled at the bottom in red
};

/** Objects that open a large picture when tapped. `description` is for screen readers. */
export const CLOSE_UPS = {
  'exam-routine': {
    title: 'পরীক্ষার রুটিন · Exam routine',
    description: EXAM_ROUTINE.rows
      .map((row) => `${row.english}, date ${row.date}, room ${row.room}${row.circled ? ' (circled in red)' : ''}`)
      .join('; '),
  },
};

/** Things with a code lock. The right code sets `flag` and gives the player `gives`. */
export const LOCKS = {
  'desk-drawer': {
    code: DRAWER_CODE,
    flag: 'drawerUnlocked',
    gives: ['matchbox', 'pen'],
    title: 'ড্রয়ারের তালা · Drawer lock',
    hint: {
      title: 'যে পরীক্ষাকে সবচেয়ে ভয়, তার রুম নম্বর',
      detail: 'Room number of the exam you fear most',
    },
    // Shown one after the other, then from the start again.
    wrong: [
      { title: 'ভুল কোড! পরীক্ষাতেও এমন আন্দাজ করো?', detail: 'Wrong code! Do you guess like this in exams too?' },
      { title: 'হয় নাই। তালাও হাসছে।', detail: 'Nope. Even the lock is laughing.' },
      { title: 'আবার ভুল! রুটিনটা একবার দেখো ভাই।', detail: 'Wrong again! Go look at the routine, bhai.' },
    ],
    opened: { title: 'ড্রয়ার খুলেছে! ম্যাচ আর কলম পাইছি', detail: 'Drawer open! You got the matchbox and a pen.' },
  },
};

// ---- Puzzle 2: candle light -> move the books -> phone ----

/** Things that can be moved aside once `needs` is set. Moving one sets `flag`. */
export const MOVABLES = {
  'desk-books': {
    needs: 'candleLit',
    blocked: { title: 'কিছু দেখা যায় না!', detail: 'Can’t see a thing! Is this a book or a brick?' },
    flag: 'booksMoved',
    message: { title: 'বইয়ের নিচে ফোন!', detail: 'The phone was under the books. The last place you would ever look.' },
  },
};

// ---- Puzzle 3: pen -> backpack -> power bank -> phone (the uses are in ITEM_USES) ----

/** While `flag` is set, the battery rises to `to` percent and then stops. */
export const CHARGING = { flag: 'phoneCharging', to: 35, percentPerSecond: 4 };

// ---- All puzzles ----

/**
 * What an item does when used on `target`: it sets `flag` and shows `message`, or `again`
 * if that was already done. The target is an object in the room or another held item.
 */
export const ITEM_USES = [
  {
    item: 'matchbox',
    target: 'candle',
    flag: 'candleLit',
    message: { title: 'মোমবাতি জ্বলছে!', detail: 'Candle lit. Romantic, minus the romance.' },
    again: { title: 'আর কত জ্বালাবা?', detail: 'It is already lit. Save the matches.' },
  },
  {
    item: 'pen',
    target: 'backpack',
    flag: 'backpackOpen',
    message: { title: 'কলম দিয়ে চেইন খুলে গেল!', detail: 'The pen fixed the zip! First useful thing it did all year.' },
    again: { title: 'চেইন তো খোলা, ভাই', detail: 'The zip is already open, bhai.' },
  },
  {
    item: 'power-bank',
    target: 'phone',
    flag: 'phoneCharging',
    message: { title: 'চার্জ হচ্ছে...', detail: 'Charging! The happiest moment of the night.' },
  },
];

/** Using an item on the wrong object: item -> object -> message. `default` covers the rest. */
export const WRONG_ITEM = {
  matchbox: {
    default: { title: 'সবকিছুতে আগুন দেওয়া লাগে না!', detail: 'Not everything needs to be on fire!' },
    'exam-routine': { title: 'রুটিন পোড়ালেও পরীক্ষা হবে', detail: 'Burn the routine, the exam still happens.' },
    backpack: { title: 'ব্যাগ পোড়ালে স্কুল মাফ হবে না', detail: 'Burning the bag does not cancel school.' },
    'desk-books': { title: 'বই পোড়ালে আম্মু তোমাকে পোড়াবে', detail: 'Burn the books and Ammu will burn you.' },
    phone: { title: 'আগুনে ফোন চার্জ হয় না', detail: 'Fire does not charge a phone.' },
    'fan-switch': { title: 'ম্যাচ দিয়ে কারেন্ট আসে না', detail: 'Matches do not bring the current back.' },
    'hand-fan': { title: 'এইটাই শেষ ভরসা, পোড়ায়ো না!', detail: 'This is your last hope. Do not burn it!' },
  },
  pen: {
    default: { title: 'কলম দিয়ে পরীক্ষাই পারো না, আবার এইটা!', detail: 'You barely manage exams with that pen.' },
    candle: { title: 'মোমবাতিতে সাইন করবা?', detail: 'Going to autograph the candle?' },
    'exam-routine': { title: 'তারিখ কাটলেও পরীক্ষা পিছাবে না', detail: 'Crossing out the date will not move the exam.' },
    'fan-switch': { title: 'কলম দিয়ে সুইচ? শক খাবা!', detail: 'A pen in a switch? Lucky there is no current.' },
  },
  'power-bank': {
    default: { title: 'এইটাতে চার্জ দেওয়া যায় না', detail: 'You cannot charge that.' },
    candle: { title: 'মোমবাতি চার্জে চলে না', detail: 'The candle is not rechargeable.' },
    'fan-switch': { title: 'এইটুকু দিয়ে ফ্যান ঘুরবে না', detail: 'Too small to run a fan. Nice dream though.' },
    'hand-fan': { title: 'হাতপাখা চলে হাতে, ভাই', detail: 'The hand fan runs on hand power.' },
    backpack: { title: 'আবার ব্যাগে? চেইন আটকাবে!', detail: 'Back in the bag? The zip will get stuck again!' },
  },
  phone: {
    backpack: { title: 'ব্যাগকে কল দিবা?', detail: 'Calling the backpack? It will not pick up.' },
    default: { title: 'ফোন দিয়ে সব হয় না, ভাই', detail: 'There is no app for that, bhai.' },
    candle: { title: 'মোমবাতিতে চার্জ হয় না', detail: 'A candle is not a charger.' },
    'fan-switch': { title: 'সুইচে চার্জার পোর্ট নাই', detail: 'No charging port here. And no current.' },
    'desk-books': { title: 'আবার বইয়ের নিচে? না!', detail: 'Back under the books? Never again.' },
    'exam-routine': { title: 'ছবি তুললে চার্জ শেষ', detail: 'One photo and the battery is gone.' },
  },
};

/**
 * Tapping an object with empty hands. Once `flag` is set, `after` replaces `before`.
 * @type {Record<string, { before: object, flag?: string, after?: object }>}
 */
export const LOOK_MESSAGES = {
  candle: {
    before: { title: 'মোমবাতি আছে, আগুন নাই', detail: 'A candle, but no fire. Glaring at it does not help.' },
    flag: 'candleLit',
    after: { title: 'ফুঁ দিও না, জন্মদিন না!', detail: 'Do not blow it out. It is not your birthday.' },
  },
  backpack: {
    before: { title: 'চেইন আটকায় গেছে!', detail: 'The zip is stuck, like every zip ever. Something thin might help.' },
    flag: 'backpackOpen',
    after: { title: 'ভিতরে গত বছরের টিফিন', detail: 'Last year’s tiffin is still in there. Do not open it.' },
  },
  'desk-drawer': {
    before: { title: 'তালা দেওয়া', detail: 'Locked.' },
    flag: 'drawerUnlocked',
    after: { title: 'এখন শুধু পুরান প্রেমপত্র', detail: 'Only old love letters left. Close your eyes.' },
  },
  // Only the cable can be tapped while the phone is still under the books.
  phone: { before: { title: 'চার্জারের তার বইয়ের নিচে গেছে', detail: 'A charger cable goes under the books. Hmm.' } },
  // Used after the books were moved; until then MOVABLES decides.
  'desk-books': { before: { title: 'বই সরাইছি, এইটাই আজকের পড়া', detail: 'You moved the books. That counts as studying.' } },
  'wall-shelf': { before: { title: 'ট্রফিটা ক্লাস টু-এর', detail: 'That trophy is from class two.' } },
  'hand-fan': { before: { title: 'হাতপাখা: চার্জ লাগে না', detail: 'Hand fan: 100% battery since forever.' } },
  'mosquito-coil': { before: { title: 'মশারা এটাকে ধূপ ভাবে', detail: 'The mosquitoes think it is incense.' } },
};
