// Every app on the site, in order. The home page, the footers and the swarm are all made from this list:
// after changing it, run `node tools/stamp.mjs`. "Adding an app" in README.md has the other steps.
//   tint    the two background colors, middle and edge
//   planet  which planet in planets.js, if it is not the id
export const APPS = [
  { id: 'orbit', name: 'Orbit', line: 'One app that installs the rest.', tint: ['#d3ebe4', '#8cc4b8'] },
  { id: 'vortexmc', name: 'VortexMC', line: 'Every loader. One vortex.', tint: ['#ffe0c4', '#f0a878'] },
  { id: 'ledger', name: 'Ledger', line: 'Alarms, routine, money and timers.', tint: ['#ffe6d8', '#ffb592'] },
  { id: 'cueform', name: 'Cueform', line: 'Music that plays through plugins you choose.', tint: ['#e0e6ff', '#9fb0f5'] },
  { id: 'grabbit', name: 'Grabbit', line: 'Grab it. All of it.', tint: ['#ece0ff', '#bd9bee'] },
  { id: 'vidsize', name: 'VidSize', line: 'Makes videos smaller.', tint: ['#d4f1eb', '#86cdbf'] },
  { id: 'lastgig', name: 'Lastgig', line: 'See what eats your internet quota.', tint: ['#f8ddd6', '#dd9f98'] },
  { id: 'boxcar', name: 'Boxcar', line: 'Files ride a toy train to your phone.', tint: ['#d6f2ff', '#8ccbe8'] },
  { id: 'sleeve', name: 'Sleeve', line: 'Every day is a card.', tint: ['#ffe0e8', '#f5a3bb'] },
];
export const HOME_TINT = ['#f3efe9', '#cfd3e6'];
