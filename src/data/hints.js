// Hints at the bottom of the screen for a player who is stuck.

/** All in seconds. */
export const HINT_TIMES = {
  first: 8, // without progress, before the first hint
  visible: 6,
  next: 12, // between one hint and the next
};

/**
 * One stage per puzzle step. The game uses the first stage whose `until` flag is not set yet
 * and whose `needs` flags all are. The hints go from vague to direct; the last one repeats.
 * Never write a lock code here, only where to find it.
 * @type {{ until: string, needs?: string[], hints: { title: string, detail: string }[] }[]}
 */
export const HINT_STAGES = [
  {
    until: 'drawerUnlocked',
    hints: [
      { title: 'অন্ধকারে সবাই সমান, সবাই হোঁচট খায়', detail: 'In the dark we are all equal. We all trip.' },
      { title: 'টেবিলের ড্রয়ারে তালা, কোডটা দেয়ালে', detail: 'The desk drawer is locked. Its code is on a wall.' },
      { title: 'রুটিনে লাল দাগের রুম নম্বরটাই ড্রয়ারের কোড', detail: 'Routine: the room circled in red opens the drawer.' },
    ],
  },
  {
    until: 'candleLit',
    hints: [
      { title: 'পকেটে আগুন, ঘরে অন্ধকার', detail: 'Fire in your pocket, darkness in the room.' },
      { title: 'খাটের পাশে মোমবাতিটা একা বসে আছে', detail: 'A lonely candle is sitting near the bed.' },
      { title: 'ম্যাচ বেছে নিয়ে মোমবাতিতে ব্যবহার করো', detail: 'Select the matchbox, then use it on the candle.' },
    ],
  },
  {
    until: 'booksMoved',
    hints: [
      { title: 'ফোন লুকায় সেখানে, যেখানে তুমি যাও না', detail: 'Phones hide where you never go.' },
      { title: 'বইয়ের নিচ থেকে একটা তার বের হয়ে আছে', detail: 'A cable is sticking out from under the books.' },
      { title: 'টেবিলের বইয়ের স্তূপটা সরাও', detail: 'Move the pile of books on the desk.' },
    ],
  },
  {
    until: 'phoneFound',
    hints: [
      { title: 'এত কাছে, তবু এত দূরে', detail: 'So close, and yet so far.' },
      { title: 'বইয়ের নিচে কী ছিল, দেখেছ?', detail: 'Did you see what was under the books?' },
      { title: 'টেবিল থেকে ফোনটা তুলে নাও', detail: 'Pick up the phone from the desk.' },
    ],
  },
  {
    until: 'backpackOpen',
    hints: [
      { title: 'ফোনের খিদা লাগছে', detail: 'Your phone is hungry.' },
      { title: 'ব্যাগের চেইন আটকে আছে, সরু কিছু লাগবে', detail: 'The backpack zip is stuck. Try something thin.' },
      { title: 'কলম বেছে নিয়ে ব্যাগে ব্যবহার করো', detail: 'Select the pen, then use it on the backpack.' },
    ],
  },
  {
    until: 'powerBankFound',
    hints: [
      { title: 'ব্যাগ খোলা, এবার গুপ্তধন', detail: 'The bag is open. Treasure time.' },
      { title: 'ব্যাগ থেকে কী যেন উঁকি দিচ্ছে', detail: 'Something is peeking out of the backpack.' },
      { title: 'ব্যাগ থেকে পাওয়ার ব্যাংকটা নাও', detail: 'Take the power bank out of the backpack.' },
    ],
  },
  {
    until: 'phoneCharging',
    needs: ['phoneFound', 'powerBankFound'],
    hints: [
      { title: 'তোমার দুইটা জিনিসের দেখা হওয়া দরকার', detail: 'Two of your things should meet each other.' },
      { title: 'ফোনও আছে, পাওয়ার ব্যাংকও আছে। তাহলে?', detail: 'You have a phone and a power bank. So...?' },
      { title: 'পাওয়ার ব্যাংক বেছে নাও, তারপর নিচে ফোনটা', detail: 'Select the power bank, then the phone in the bar.' },
    ],
  },
  {
    until: 'screwdriverFound',
    hints: [
      { title: 'ঘরটা এখন ভাপা পিঠার হাঁড়ি', detail: 'This room is now a steamer, and you are the pitha.' },
      { title: 'জানালা জাম। আব্বুর যন্ত্রপাতি কই থাকে?', detail: 'The window is stuck. Where are Abbu’s tools?' },
      { title: 'তাকের উপর ট্রফির ভিতরে দেখো', detail: 'Look inside the trophy on the shelf.' },
    ],
  },
  {
    until: 'windowOpen',
    hints: [
      { title: 'বাতাস বাইরে, তুমি ভিতরে', detail: 'The breeze is outside. You are inside.' },
      { title: 'জানালার ছিটকিনিটা ঢিলা করতে হবে', detail: 'The window latch needs loosening.' },
      { title: 'স্ক্রু ড্রাইভার বেছে জানালায় ব্যবহার করো', detail: 'Select the screwdriver, then use it on the window.' },
    ],
  },
  {
    until: 'coilLit',
    needs: ['mosquitoesActive'], // the coil cannot be lit before they come
    hints: [
      { title: 'মশারা তোমাকে খুব ভালোবাসে', detail: 'The mosquitoes love you very much.' },
      { title: 'তাকের উপর সবুজ প্যাঁচানো কী যেন', detail: 'There is a green spiral on the shelf.' },
      { title: 'ম্যাচ বেছে নিয়ে মশার কয়েল ধরাও', detail: 'Select the matchbox, then light the coil.' },
    ],
  },
];
