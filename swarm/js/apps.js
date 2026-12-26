// Every app on the site, in order. The home page, the footers and the swarm are all made from this list:
// after changing it, run `node tools/stamp.mjs`. "Adding an app" in README.md has the other steps.
//   tint    the two background colors, middle and edge
//   planet  which planet in planets.js, if it is not the id
export const APPS = [
  { id: 'orbit', name: 'Orbit', line: 'One app that installs the rest.', tint: ['#123a33', '#061412'] },
  { id: 'vortexmc', name: 'VortexMC', line: 'Every loader. One vortex.', tint: ['#3a2112', '#140a05'] },
  { id: 'ledger', name: 'Ledger', line: 'Alarms, routine, money and timers.', tint: ['#3b1d14', '#150a07'] },
  { id: 'cueform', name: 'Cueform', line: 'Music that plays through plugins you choose.', tint: ['#1a2147', '#090b19'] },
  { id: 'grabbit', name: 'Grabbit', line: 'Grab it. All of it.', tint: ['#2a1a48', '#0f0919'] },
  { id: 'vidsize', name: 'VidSize', line: 'Makes videos smaller.', tint: ['#0f3832', '#051412'] },
  { id: 'lastgig', name: 'Lastgig', line: 'See what eats your internet quota.', tint: ['#3a1c1a', '#150908'] },
  { id: 'boxcar', name: 'Boxcar', line: 'Files ride a toy train to your phone.', tint: ['#0f3045', '#051119'] },
  { id: 'sleeve', name: 'Sleeve', line: 'Every day is a card.', tint: ['#3a1826', '#15090e'] },
  { id: 'underpass', name: 'Underpass', line: 'Your own VPN, drawn as a road.', tint: ['#22301a', '#0b1009'] },
  { id: 'sweep', name: 'Sweep', line: 'Knocks down what fills your drive.', tint: ['#3a1f33', '#150b12'] },
  { id: 'backseat', name: 'Backseat', line: 'Run your laptop from your phone.', tint: ['#36290f', '#141006'] },
];
export const HOME_TINT = ['#1c1e2a', '#08090d'];
