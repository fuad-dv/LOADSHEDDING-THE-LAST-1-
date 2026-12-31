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
};

/** Progress at the start of a round. Add a flag here before using it. */
export const START_PROGRESS = {
  flags: {
    candleLit: false,
    drawerUnlocked: false,
    phoneFound: false,
    windowOpen: false,
    coilLit: false,
  },
  battery: 1, // the phone starts at 1%
};
