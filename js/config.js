// Everything Minh is likely to change lives here. Prices are US dollars, times are minutes.
export const config = {
  // Where the Studio page publishes new designs.
  github: { owner: 'GuitarMusashi616', repo: 'minhs-nails', branch: 'main' },

  // 'dummy' never charges anyone. See js/services/payments.js to add Stripe or Square.
  paymentProvider: 'dummy',
  depositRate: 0.25,

  base: { name: 'Gel manicure', price: 45, minutes: 60 },
  kidsBase: { name: 'Kids manicure', price: 25, minutes: 30 },
  lengths: {
    short: { name: 'Short', price: 0, minutes: 0 },
    medium: { name: 'Medium', price: 10, minutes: 15 },
    long: { name: 'Long', price: 20, minutes: 30 },
    xl: { name: 'Extra long', price: 30, minutes: 45 },
  },
  finishes: {
    gloss: { name: 'Glossy', price: 0, minutes: 0 },
    matte: { name: 'Matte', price: 0, minutes: 0 },
    chrome: { name: 'Chrome', price: 2, minutes: 1 },
    glitter: { name: 'Glitter', price: 1, minutes: 1 },
  },
  gem: { name: 'Gems', price: 2, minutes: 2 },
  removal: { name: 'Remove my current set', price: 15, minutes: 30 },

  // Opening hours by weekday, 0 = Sunday. null = closed.
  hours: {
    0: null,
    1: null,
    2: ['10:00', '18:00'],
    3: ['10:00', '18:00'],
    4: ['10:00', '19:00'],
    5: ['10:00', '19:00'],
    6: ['09:00', '17:00'],
  },
  closedDates: ['2026-12-24', '2026-12-25', '2027-01-01'], // YYYY-MM-DD
  slotEvery: 30,
  noticeHours: 24,
  bookAheadDays: 90,

  // Shown in the policies on every site, along with depositRate, noticeHours and bookAheadDays above.
  policies: { cancelHours: 24, lateMinutes: 15 },
  contact: '', // Phone or email customers use to cancel or change a booking. Hidden while empty.
};
