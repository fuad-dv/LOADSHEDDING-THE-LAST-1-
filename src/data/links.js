// Who made the game and where to find them. Shown by ui/CreditsPanel.js and ui/ResultScreen.js.

export const CREDITS = {
  madeBy: { bangla: 'বানিয়েছে', english: 'Made by' },
  developerName: 'MD Fuad Hassan Shiraji',
  /** Only on the result screen. */
  follow: { bangla: 'গেমটা ভালো লাগলে ফলো করো', english: 'Enjoyed it? Follow the developer for updates' },
  newTab: '(opens in a new tab)', // for screen readers
};

/** `id` chooses the logo in CreditsPanel.js. */
export const SOCIAL_LINKS = [
  { id: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/fuadhasan.fuad.737' },
  { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/fuadhasan423/' },
  { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/fuadhassan23/' },
  { id: 'github', label: 'GitHub', url: 'https://github.com/fuad-dv' },
];

/** The form opens from the result screen. */
export const FEEDBACK = {
  url: 'https://docs.google.com/forms/d/1aqRTkhCbQdr2LVE_lrYIhfcpsvZ4fsqc8sEqA9AmvFQ/viewform',
  bangla: 'মতামত দাও',
  english: 'Give feedback',
};

export const SUPPORT = {
  url: 'https://www.supportkori.com/netherworldbd',
  bangla: 'প্রজেক্টটা সাপোর্ট করো',
  english: 'Support our project',
  note: { bangla: 'ঐচ্ছিক', english: 'Optional. The game stays free!' },
};
