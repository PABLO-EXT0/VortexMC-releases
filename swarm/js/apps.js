// Every app on the site, in order. The home page, the footers and the swarm are all made from this list:
// after changing it, run `node tools/stamp.mjs`. "Adding an app" in README.md has the other steps.
//   tint    the two background colors, middle and edge
//   planet  which planet in planets.js, if it is not the id
//   role    a few words under the name on the map
//   group   which of the map's filters shows it: play, everyday, connections or system
//   color   what the app glows with on the map
//   about   one sentence, which the map's search looks through too
export const APPS = [
  { id: 'orbit', name: 'Orbit', line: 'One app that installs the rest.', tint: ['#123a33', '#061412'],
    role: 'App installer', group: 'system', color: '#ffd47d',
    about: "Install all of Pablo’s apps and keep them up to date from one place." },
  { id: 'vortexmc', name: 'VortexMC', line: 'Every loader. One vortex.', tint: ['#3a2112', '#140a05'],
    role: 'Minecraft launcher', group: 'play', color: '#ffab79',
    about: "Launch Minecraft with Fabric, Quilt, Forge, NeoForge or Horizon on Windows, Linux and Android." },
  { id: 'ledger', name: 'Ledger', line: 'Alarms, routine, money and timers.', tint: ['#3b1d14', '#150a07'],
    role: 'Daily planner', group: 'everyday', color: '#ffae79',
    about: "Set alarms, plan your routine, track your budget and run timers on Android." },
  { id: 'cueform', name: 'Cueform', line: 'Music that plays through plugins you choose.', tint: ['#1a2147', '#090b19'],
    role: 'Music player', group: 'play', color: '#ffcb82',
    about: "Play music from your favorite plugins, follow the lyrics and save tracks for offline listening." },
  { id: 'grabbit', name: 'Grabbit', line: 'Grab it. All of it.', tint: ['#2a1a48', '#0f0919'],
    role: 'Video downloader', group: 'play', color: '#e4acff',
    about: "Save one video or an entire playlist straight from your browser." },
  { id: 'vidsize', name: 'VidSize', line: 'Makes videos smaller.', tint: ['#0f3832', '#051412'],
    role: 'Video compressor', group: 'play', color: '#88e2d6',
    about: "Make videos smaller while keeping the original file untouched." },
  { id: 'lastgig', name: 'Lastgig', line: 'See what eats your internet quota.', tint: ['#3a1c1a', '#150908'],
    role: 'Data monitor', group: 'connections', color: '#ffa78b',
    about: "See which apps use your internet quota and get a warning before it runs out." },
  { id: 'boxcar', name: 'Boxcar', line: 'Files ride a toy train to your phone.', tint: ['#0f3045', '#051119'],
    role: 'File transfer', group: 'connections', color: '#94e3bb',
    about: "Send files between your computer and Android phone over Wi-Fi without using your data plan." },
  { id: 'sleeve', name: 'Sleeve', line: 'Every day is a card.', tint: ['#3a1826', '#15090e'],
    role: 'Photo album', group: 'everyday', color: '#ffb8d5',
    about: "Flip through photos and videos one day at a time, with a different color for each day." },
  { id: 'underpass', name: 'Underpass', line: 'Your own VPN, drawn as a road.', tint: ['#22301a', '#0b1009'],
    role: 'Personal VPN', group: 'connections', color: '#85e4c4',
    about: "Connect to your own VPN server on Android or Linux and decide when to block ads." },
  { id: 'sweep', name: 'Sweep', line: 'Knocks down what fills your drive.', tint: ['#3a1f33', '#150b12'],
    role: 'Disk cleaner', group: 'system', color: '#ffb8af',
    about: "See your drive as a city, find large files and recover anything you clear for 30 days." },
  { id: 'backseat', name: 'Backseat', line: 'Run your laptop from your phone.', tint: ['#36290f', '#141006'],
    role: 'Remote desktop', group: 'connections', color: '#a9ceff',
    about: "Control your Linux laptop from your Android phone or use your phone as its microphone." },
  { id: 'yardshift', name: 'YardShift', line: 'Assign trucks and routes without the spreadsheet.', tint: ['#2b1e36', '#110b16'],
    role: 'Truck dispatch board', group: 'everyday', color: '#ffb438',
    about: "Assign trucks to drivers and routes, check fleet rules and sync between Linux, Windows and Android over Wi-Fi or Tailscale." },
];
export const HOME_TINT = ['#1c1e2a', '#08090d'];
