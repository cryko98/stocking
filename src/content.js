// Every word, number and link on the site lives here.
// Update DONATION.totalSol when a new donation is posted.

export const CA = 'HBm4YvfW5TLuBTHZjQ7r774BUPKuGdm9YjrbBBBhpump';
export const CREATOR_WALLET = 'E3uAgxmTZTyqj72foz6YbJEEqg1vKs4Vfy6qYD1Ufkpm';

export const LINKS = {
  x: 'https://x.com/StockingCharity',
  donate: 'https://donate.gg/',
  donatePage: 'https://www.donate.gg/charities/salvation-army',
  solscan: `https://solscan.io/account/${CREATOR_WALLET}`,
  pump: `https://pump.fun/coin/${CA}`,
  // shares whatever address this site is served from
  get share() {
    return 'https://x.com/intent/post?text=' + encodeURIComponent('Every $STOCKING trade sends creator fees to The Salvation Army via @donatedotgg 🎄 ' + location.origin);
  },
};

export const DONATION = {
  totalSol: 3.65118, // posted by the $STOCKING team
  milestoneSol: 10, // a milestone every 10 SOL
  creatorPersonalSol: 0.7,
  toysUsd: 250,
};

export const STEPS = [
  ['Trade', 'Trade $STOCKING on Pump.fun.'],
  ['Donate', '100% of creator fees are donated through donate.gg.'],
  [
    'Grant',
    'donate.gg’s nonprofit partner, Our Change Foundation (a 501(c)(3)), grants the funds to The Salvation Army.',
  ],
  ['Track', 'Track every donation publicly on The Salvation Army’s donate.gg page.'],
];

export const ROADMAP = [
  {
    title: 'We’re Live & Giving',
    status: 'Done',
    body: 'Stocking launched on Solana with 100% of creator fees donated through donate.gg to The Salvation Army. Fair launch on Pump.fun.',
  },
  {
    title: 'The Great Gift Run',
    status: 'Coming soon',
    body: 'We’re going LIVE on pump.fun to shop for toys and gifts for families in need, bought out of our own pockets on top of the 100% fee donation. Stream date announced on X.',
  },
  {
    title: 'Santa’s Drop-Off',
    status: 'Coming soon',
    body: 'Mr. & Mrs. Claus and their trusty elf deliver the gifts to our local Salvation Army, streamed live on pump.fun.',
  },
  {
    title: 'Sleigh Ride Showdown',
    status: 'Coming soon',
    body: 'A leaderboard giveaway is coming to Sal’s Sleigh Ride. Start practicing your best runs now.',
  },
  {
    title: 'Making It a Tradition',
    status: 'The plan',
    body: 'This is just the start. We plan to make gift runs and drop-offs a regular tradition. Follow along on X for what’s next.',
  },
];

export const SEASONS = [
  ['Winter', 'Stockings up'],
  ['Spring', 'Kindness blooms'],
  ['Summer', 'Warm hearts'],
  ['Autumn', 'We fall for giving'],
];
