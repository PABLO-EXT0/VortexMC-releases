// Every app on the site: its words, pictures and downloads. tools/build.mjs writes the pages from this file, and the
// 3D look draws the same pages from it. After changing it, run `node tools/build.mjs`.
export const SITE = 'https://vortexmc.space';
const gh = 'https://github.com/PABLO-EXT0/';
// A download is [label, note, pattern of the file's name, system]. Until GitHub answers it points at the releases page.
const d = (label, note, asset, os) => ({ label, note, asset, os });
const img = (name, w, h, alt) => ({ src: `/night/img/${name}.webp`, w, h, alt });

export const APPS = [
  { id: 'vortexmc', name: 'VortexMC', color: '#f7a830', does: 'Minecraft launcher', role: 'Minecraft launcher', line: 'Every world is an island. Pick one and press Play.', repo: 'VortexMC-releases',
    title: 'VortexMC: a Minecraft launcher for Windows, Linux and Android',
    about: 'VortexMC is a free Minecraft launcher for Windows, Linux and Android with Fabric, Quilt, Forge, NeoForge and Horizon support.',
    systems: 'Windows, Linux, Android', points: [], shots: [img('vortexmc-0', 1600, 900, 'VortexMC’s home screen'), img('vortexmc-1', 1280, 706, 'VortexMC searching for mods')] },
  { id: 'cueform', name: 'Cueform', color: '#8f9bff', does: 'Music player with synced lyrics', role: 'Music player', line: 'Your music as a landscape, with lyrics that keep time.', repo: 'cueform', releases: 'releases?q=cueform-v',
    title: 'Cueform: a music player for Windows, Linux and Android',
    about: 'A music player that plays through plugins you choose, with lyrics that keep time. Formerly Vesper.',
    systems: 'Windows, Linux, Android',
    points: [['Plugins', 'Switch each music source on or off.'], ['Smooth', 'Crossfade, skipped silence and a sleep timer.'], ['Offline', 'Download tracks or whole playlists.']],
    shots: [['cueform-0', 'Cueform’s home screen']],
    dl: [d('Windows', 'Installer, 64-bit', '^Cueform.*x64-setup\\.exe$', 'win'), d('Linux', 'AppImage, x86_64', '^Cueform.*\\.AppImage$', 'linux'), d('Linux .deb', 'Debian and Ubuntu', '^Cueform.*\\.deb$', 'linux-deb'), d('Android', 'APK, 64-bit ARM', '^Cueform.*android-arm64\\.apk$', 'android')],
    faq: [['Where does the music come from?', 'From the plugins you switch on and the files already on your device. Cueform is not affiliated with the services its plugins talk to.'], ['Windows warns me when I run the installer', 'The installer is not code-signed. If you got it from here, choose More info, then Run anyway.'], ['Can I bring over my Vesper library?', 'Yes. Export a migration archive in Vesper’s Settings, then import it in Cueform’s Settings. Keep Vesper until you have checked your playlists.'], ['How does it update?', 'From inside the app, under Settings.']] },
  { id: 'boxcar', name: 'Boxcar', color: '#4cc6e0', does: 'Sends files without using data', role: 'Sends files', line: 'Load a train with files and send it to your phone, or back.', repo: 'Boxcar',
    title: 'Boxcar: send files between your computer and phone without using your quota',
    about: 'Send files between a Windows or Linux computer and an Android phone over their own Wi-Fi link, without using your data plan.',
    systems: 'Windows, Linux, Android 10 or newer',
    points: [['No quota used', 'The computer makes its own Wi-Fi link.'], ['Any files', 'Pick files or whole folders, either way.'], ['Carries on', 'If the link drops, it resumes where it stopped.']],
    shots: [['boxcar-0', 'Boxcar’s train loaded with files']],
    dl: [d('Windows', 'Installer, 64-bit', '^Boxcar_.*x64-setup\\.exe$', 'win'), d('Linux', 'AppImage, x86_64', '^Boxcar_.*\\.AppImage$', 'linux'), d('Linux .deb', 'Ubuntu, Debian and Mint', '^Boxcar_.*\\.deb$', 'linux-deb'), d('Android', 'APK, Android 10 or newer', '^Boxcar-.*android-arm64\\.apk$', 'android')],
    faq: [['How well is it tested?', 'Boxcar is new. It passes automated tests, but the train screen has not been confirmed on real hardware.'], ['What do I need?', 'One computer whose Wi-Fi card can make its own network, and one Android phone. On Linux the computer needs a cable to stay online meanwhile.'], ['Windows or my phone warns me', 'On Windows choose More info, then Run anyway, and allow administrator rights: that lets the phone through the firewall. On the phone, allow installing unknown apps.'], ['The phone will not connect', 'Turn off any VPN or proxy app on the phone, including Android’s always-on VPN, while you are sending.']] },
  { id: 'grabbit', name: 'Grabbit', color: '#b795ff', does: 'Saves videos from web pages', role: 'Video downloader', line: 'Puts a Download button on every video it finds.', repo: 'grabbit',
    title: 'Grabbit: a video downloader for Windows, Linux and Android',
    about: 'A download manager with a browser extension. It finds the video on a page and saves it, or a whole playlist.',
    systems: 'Windows, Linux, Android',
    points: [['Fast', 'Splits each file over several connections.'], ['Playlists', 'Tick the videos you want and pick a quality.'], ['Patient', 'Pauses survive closing the app.']],
    shots: [['grabbit-0', 'Grabbit downloading videos']],
    dl: [d('Windows', 'Setup, Windows 10 or newer', '^Grabbit-Setup\\.exe$', 'win'), d('Linux', 'x86-64 archive', '^grabbit-linux-x64\\.tar\\.gz$', 'linux'), d('Android', 'APK, installed by hand', '^Grabbit-android-arm64\\.apk$', 'android'), d('Firefox', 'Extension, Firefox 140 or newer', '^grabbit-firefox\\.xpi$', 'firefox'), d('Chrome', 'Extension for Chrome, Edge and Brave', '^grabbit-chrome-extension\\.zip$', 'chrome')],
    faq: [['What do I need?', 'On a computer, the app and the extension for your browser. The Android app has its own browser and needs nothing else.'], ['What will it not download?', 'Protected (DRM) content and live streams. Grabbit says so rather than saving a broken file.'], ['Installing on Linux', 'Unpack the archive and run grabbit-linux-x64/scripts/install.sh. Streams need ffmpeg, and playlists need yt-dlp, from your package manager.'], ['Installing the extension', 'Firefox: open about:addons, use the gear menu and pick the .xpi. Chrome, Edge and Brave: turn on Developer mode on the extensions page, then Load unpacked. On Windows the app brings the folder, at %LOCALAPPDATA%\\Grabbit\\chrome-extension.'], ['Windows says it is unsafe', 'The Windows build is not code-signed. The release lists a SHA256 checksum for every file.']] },
  { id: 'sleeve', name: 'Sleeve', color: '#ff9fb9', does: 'Photo album for your phone', role: 'Photo album', line: 'Every day is a card in a stack of your photos.', repo: 'sleeve', tall: true,
    title: 'Sleeve: a photo album for Android',
    about: 'Your photos and videos on a stack of cards, one for each day. No accounts, no AI and no “memories”.',
    systems: 'Android 11 or newer',
    points: [['Stays on your phone', 'It goes online only to update itself.'], ['A locked album', 'Behind your PIN or fingerprint.'], ['Originals stay', 'An edit is saved as a copy.']],
    shots: [['sleeve-0', 'Sleeve’s stack of days'], ['sleeve-1', 'A photo open in Sleeve'], ['sleeve-2', 'Albums in Sleeve']],
    dl: [d('Android', 'APK, Android 11 or newer', '^Sleeve-.*-android\\.apk$', 'android')],
    faq: [['What if I forget the locked album’s PIN?', 'The app’s maker can help you open it once: send the request the app gives you, and you get back a code that works only on your phone. This is help, not a promise.'], ['What happens if I delete the app?', 'The photos in the locked album are gone, because they are encrypted and in no backup. Move them out first.'], ['How well is it tested?', 'Sleeve is new. It passes automated tests, and has had little use on real phones.'], ['How does it update?', 'By itself, from its GitHub releases.']] },
  { id: 'underpass', name: 'Underpass', color: '#6edca0', does: 'VPN through your own server', role: 'Your own VPN', line: 'Your own server, inside a ball of scales.', repo: 'Underpass',
    title: 'Underpass: your own VPN for Android and Linux',
    about: 'Sends your phone’s or computer’s traffic through a VLESS server that you run or have a link for.',
    systems: 'Android 13 or newer, Linux',
    points: [['Your own server', 'No company in the middle, no account.'], ['A living ball', 'Connect and it closes around your server, scale by scale, as a flower rises to hold it. Playing with it changes nothing.'], ['Fewer ads', 'One switch blocks ad and tracker addresses.'], ['Bring your link', 'Paste it or scan it, then connect.']],
    shots: [['underpass-0', 'Underpass on a computer, connected: a ball of turquoise and violet scales held in a flower'], ['underpass-1', 'The skins in Underpass, opened by the days you are protected']],
    phone: [img('underpass-phone-0', 560, 1149, 'Underpass on a phone, not connected: the scales glow orange'), img('underpass-phone-1', 560, 1149, 'Underpass on a phone, connected')],
    note: 'The pictures use made-up servers and numbers.',
    dl: [d('Android', 'APK, 64-bit ARM, Android 13 or newer', '^Underpass-.*-android\\.apk$', 'android'), d('Linux', 'AppImage, x86_64', '^Underpass-.*-linux-x86_64\\.AppImage$', 'linux')],
    faq: [['Do I need my own server?', 'Yes. You need a VLESS server, or a vless:// link from someone who runs one. Underpass does not come with one.'], ['Does it hide everything about me?', 'No. Sites see your server’s address instead of yours, but whoever runs the server can see where your traffic goes.'], ['What about the first start on Linux?', 'It asks for your password once, to install the helper that runs the VPN. Closing the window disconnects.'], ['How well is it tested?', 'Underpass is new. It passes automated tests, but has had little use on real phones and computers.']] },
  { id: 'ledger', name: 'Ledger', color: '#ff8650', does: 'Alarms, routine, money, timers', role: 'Alarms and money', line: 'Alarms, routine, money and timers, poured in colored sand.', repo: 'ledger', tall: true,
    title: 'Ledger: alarms, routine, budget and timer for Android',
    about: 'Group alarms, a daily routine, a budget and timers in one Android app. No account, no ads, your data stays on the phone.',
    systems: 'Android 8.0 or newer',
    points: [['Group alarms', 'One switch for a whole day of alarms.'], ['Free to spend', 'What is left after your bills.'], ['Hold to stop', 'A ringing alarm stops when you hold it, never by a stray tap.'], ['Streaks and jars', 'Your routine streak counts up, and each day settles into a jar in layers of sand.']],
    shots: [['ledger-0', 'Ledger’s home screen in sand, with a 5 day streak'], ['ledger-1', 'An alarm ringing in Ledger'], ['ledger-2', 'The routine page in Ledger, with its streak']],
    note: 'The pictures use made-up alarms and money.',
    dl: [d('Android', 'APK, Android 8.0 or newer', '^Ledger-android\\.apk$', 'android')],
    faq: [['Can I have the plain look?', 'Yes. Under Settings, Look, pick Sand or Classic.'], ['My alarm did not ring', 'Some phones, such as Oppo, Realme, Xiaomi and Vivo, stop background apps. Set Ledger’s battery use to unrestricted, allow auto-start and lock it in the recent apps list. Don’t force-stop it: Android then cancels its alarms until you open it again.'], ['Can I back up or move my data?', 'Yes. Settings has Export backup and Import, and Ledger can make a daily backup to a folder you pick.'], ['How does it update?', 'From Settings, Check for updates. Your data is kept.'], ['Is it on iPhone or desktop?', 'No. Ledger is Android only.']] },
  { id: 'backseat', name: 'Backseat', color: '#8fc1ff', does: 'Runs your laptop from your phone', role: 'Laptop remote', line: 'Your laptop on your phone. See it, touch it and hear it.', repo: 'Backseat',
    title: 'Backseat: your Linux laptop on your Android phone',
    about: 'See and control your Linux laptop from your Android phone, hear its sound there, and use the phone as its microphone.',
    systems: 'Linux, Android 13 or newer',
    points: [['Hear the laptop', 'Its sound plays on your phone, so you can take calls there.'], ['Talk into it', 'Your phone is the laptop’s microphone.'], ['Touch and type', 'Tap, pinch and use real laptop keys.']],
    shots: [['backseat-0', 'The laptop’s screen held on a phone'], ['backseat-1', 'Backseat’s controls on a phone']],
    note: 'The pictures show a made-up laptop screen.',
    dl: [d('Android', 'APK, 64-bit ARM, Android 13 or newer', '^Backseat-.*-android-arm64\\.apk$', 'android'), d('Laptop', 'AppImage for Hyprland, Sway and other wlroots desktops', '^Backseat-.*-linux-x86_64\\.AppImage$', 'linux')],
    faq: [['How do I set it up?', 'You need both. On the laptop, allow the AppImage to run as a program in the file’s properties and open it. Press “Pair a phone” and scan the code with Backseat on your phone.'], ['Does it work away from home?', 'Yes, through a small relay on a server of your own. Set it up in the laptop app under “Use it away from home”.'], ['Can it use the phone as a webcam?', 'Not yet.'], ['Who can get in?', 'Only phones you pair with a code shown on the laptop, which works once. A paired phone controls the laptop completely, so remove one you lose.'], ['How well is it tested?', 'Backseat is new, with little use beyond one phone and one laptop.']] },
  { id: 'vidsize', name: 'VidSize', color: '#4fd1c0', does: 'Makes video files smaller', role: 'Video shrinker', line: 'Pull the waterline down to the size you want.', repo: 'vidsize',
    title: 'VidSize: make videos smaller on Windows, Linux and Android',
    about: 'A video compressor that leaves your original alone, and draws a line where quality would suffer.',
    systems: 'Windows, Linux, Android',
    points: [['Safe limit', 'A red line shows where quality would suffer.'], ['Many at once', 'Drop in a pile of clips and shrink them all.'], ['Original kept', 'You get a new file next to the old one.']],
    shots: [['vidsize-0', 'VidSize’s waterline on a video']],
    dl: [d('Windows', 'Installer, 64-bit', '^VidSize_.*x64-setup\\.exe$', 'win'), d('Linux', 'AppImage, x86_64', '^VidSize_.*\\.AppImage$', 'linux'), d('Linux .deb', 'Debian and Ubuntu', '^VidSize_.*\\.deb$', 'linux-deb'), d('Android', 'APK, 64-bit ARM', '^VidSize-.*android-arm64\\.apk$', 'android')],
    faq: [['How much smaller will a video get?', 'It depends on the clip. VidSize reads it first and tells you when it is already squeezed, or when a size would turn it blocky.'], ['What can it open?', 'MKV, MOV, MP4, WebM, AVI, M4V and TS. It saves MP4 in H.265, H.264 or AV1.'], ['Is my original deleted?', 'Only if you ask for it, and only after the new file is done.'], ['How does it update?', 'By itself. Updates are signed and checked before they install.']] },
  { id: 'spool', name: 'Spool', color: '#eab34a', does: 'Your PC’s videos on your phone', role: 'Video library', line: 'Your videos live on your PC. Watch them on your phone.', repo: 'Spool',
    title: 'Spool: your own video library, on your PC and phone',
    about: 'Keep your videos on your PC and drives and watch them on your Android phone, with no account and no cloud.',
    systems: 'Windows, Linux, Android 10 or newer',
    points: [['Your own library', 'Videos stay on your PC and your drives, with no account.'], ['Picks up where you were', 'It remembers your place and your favorites.'], ['Frees up your phone', 'Moves videos to the PC and checks every copy.']],
    shots: [],
    dl: [d('Windows', 'Installer, 64-bit', '^Spool-.*-windows-x86_64-setup\\.exe$', 'win'), d('Linux', 'AppImage, x86_64', '^Spool-.*-linux-x86_64\\.AppImage$', 'linux'), d('Linux .deb', 'Debian and Ubuntu', '^Spool-.*-linux-x86_64\\.deb$', 'linux-deb'), d('Android', 'APK, Android 10 or newer', '^Spool-.*-android-arm64\\.apk$', 'android')],
    faq: [['Where are my videos?', 'On your own PC and drives. A drive that is unplugged shows as unavailable, and nothing about it is forgotten.'], ['Does it work away from home?', 'At home it uses your Wi-Fi. Away from home it can go through a small relay on a server of your own.'], ['Does it delete from my phone?', 'Never by itself. When it moves a video it first checks the copy on the PC.'], ['Is the source open?', 'Yes, under GPL-3.0.']] },
  { id: 'lastgig', name: 'Lastgig', color: '#f4796b', does: 'Watches your internet quota', role: 'Internet quota', line: 'Your internet as a house. Every app has a door you can shut.', repo: 'Lastgig',
    title: 'Lastgig: see and pause what eats your internet quota',
    about: 'See which apps use your internet quota, get warned before it runs out, and pause the hungry ones.',
    systems: 'Windows, Linux, Android',
    points: [['Warned in time', 'Before the month runs out, not after.'], ['Shut a door', 'Pause an app and its internet is cut.'], ['Both devices', 'Counts the PC and the phone together.']],
    shots: [['lastgig-0', 'Lastgig’s house, with a door for every app']],
    dl: [d('Windows', 'Installer, 64-bit', '^Lastgig_.*x64-setup\\.exe$', 'win'), d('Linux', 'AppImage, x86_64', '^Lastgig_.*\\.AppImage$', 'linux'), d('Linux .deb', 'Debian and Ubuntu', '^Lastgig_.*\\.deb$', 'linux-deb'), d('Android', 'APK, 64-bit ARM', '^Lastgig-.*android-arm64\\.apk$', 'android')],
    faq: [['How well is it tested?', 'Lastgig is new. It passes automated tests, but pausing on Windows and on phones has not been tried on real hardware yet.'], ['Will it match my provider’s number?', 'No promise. A VPN on the PC can make traffic count twice, and other devices use the same quota. Type your provider’s number in now and then.'], ['What needs administrator rights?', 'Only the helper that measures and pauses on the PC. The installers put it in place, and the AppImage asks the first time it starts.'], ['How does pausing work on a phone?', 'It takes Android’s one VPN slot, so another VPN cannot run at the same time.']] },
  { id: 'yardshift', name: 'YardShift', color: '#ffc04d', does: 'Plans which truck goes where', role: 'Truck dispatch', line: 'Drag trucks onto the board and let it fill the gaps.', repo: 'YardShift',
    title: 'YardShift: a truck dispatch board for Linux, Windows and Android',
    about: 'A truck dispatch board that starts empty. Drag assignments, fill gaps with your own rules, and sync desk and phone.',
    systems: 'Windows, Linux, Android',
    points: [['Starts empty', 'You add your own trucks, drivers and rules.'], ['Fills the gaps', 'It follows your rules and flags what clashes.'], ['Desk and phone', 'They sync directly, encrypted, with no cloud.']],
    shots: [['yardshift-0', 'YardShift’s dispatch board']],
    note: 'The picture uses made-up drivers and trucks.',
    dl: [d('Linux', 'AppImage, x86_64', '^YardShift_.*_amd64\\.AppImage$', 'linux'), d('Linux .deb', 'Debian and Ubuntu', '^YardShift_.*_amd64\\.deb$', 'linux-deb'), d('Windows', 'Installer, 64-bit', '^YardShift_.*_x64-setup\\.exe$', 'win'), d('Android', 'APK, 64-bit ARM', '^YardShift-.*-android-arm64\\.apk$', 'android')],
    faq: [['Does it come with any company data?', 'No. A new install is completely empty.'], ['Do I need a cloud account to sync?', 'No. Devices you pair with a one-time code sync directly, over your Wi-Fi or Tailscale.'], ['Is the source open?', 'Yes, under GPL-3.0.']] },
];

// Orbit installs the others, so it has a page but no island. It is drawn over the still picture only.
export const ORBIT = { id: 'orbit', name: 'Skydock', color: '#ffd47d', logo: '/orbit/img/icon.webp', line: 'Every app is an island over the city. Install, open and update them from one place.', repo: 'Orbit',
  title: 'Skydock: get Pablo’s apps and keep them up to date',
  about: 'Skydock installs, opens and updates Pablo’s apps on Linux, Windows and Android.',
  systems: 'Windows, Linux, Android 7 or newer',
  points: [['Asleep until you want it', 'An app you don’t have is a grey island. Install it and it wakes up.'], ['Updates by parachute', 'A parcel drops onto the island. Update one, or all at once.'], ['Checked first', 'Every download is verified before it is installed. If something fails, the app you had stays.'], ['Your choice', 'A daily check, a question before big downloads, updating on its own, or going back a version on a PC.']],
  shots: [img('orbit-0', 1280, 800, 'Skydock on a computer: every app is an island in a ring, with two updates waiting'), img('orbit-1', 1280, 800, 'Cueform’s island up close, with its update arriving by parachute'), img('orbit-2', 1280, 800, 'Skydock’s settings beside the desk')],
  phone: [img('orbit-phone-0', 560, 1212, 'The islands on a phone'), img('orbit-phone-1', 560, 1212, 'Ledger’s island on a phone')],
  note: 'The pictures are Skydock 0.1.23 and 0.1.24 with sample data: what is installed is made up.',
  dl: [d('Windows', 'Installer, 64-bit', '^Orbit_.*x64-setup\\.exe$', 'win'), d('Linux', 'AppImage, x86_64', '^Orbit_.*\\.AppImage$', 'linux'), d('Linux .deb', 'Ubuntu, Debian and Mint', '^Orbit_.*\\.deb$', 'linux-deb'), d('Android', 'APK, 64-bit ARM, Android 7 or newer', '^Orbit-.*android-arm64\\.apk$', 'android')],
  faq: [['Why does the download say Orbit?', 'Orbit was the app’s name before. The files still carry it, and an Orbit you already have updates itself to Skydock.'], ['How well is it tested?', 'This look is new. It passes automated tests, but it has not been tried on a real phone or graphics card yet.'], ['Windows or my phone warns me. What now?', 'On Windows, press More info, then Run anyway. On the phone, allow installing unknown apps; Android then asks you to confirm installs.'], ['Do I need it to use the apps?', 'No. Every app has its own page here with its own download.'], ['How does it update itself?', 'Windows, the AppImage and the phone update from inside Skydock. For the .deb, download the new one.']] };

export const releases = (a) => `${gh}${a.repo}/${a.releases || 'releases/latest'}`;
const APK = `${gh}VortexMC-releases/releases/download/android-stable/VortexMC-android-arm64-v8a-latest.apk`;
const PC = [d('Windows', 'Installer, Windows 10 and 11', 'setup\\.exe$', 'win'), d('Windows, no install', 'Zip', 'windows.*portable\\.zip$', 'win-zip'), d('Linux', 'AppImage, x86_64. Needs FUSE 2', '\\.AppImage$', 'linux'), d('Linux, no install', 'tar.gz, x86_64', 'linux.*portable\\.tar\\.gz$', 'linux-zip')];
const APK_FILE = 'android-arm64-v8a-v.*\\.apk$';
const VMC_FAQ = [['Do I need Java?', 'No. VortexMC downloads the right one for each version of Minecraft, on the phone too.'], ['Do I need a Microsoft account?', 'You can sign in with Microsoft or use an offline profile. To play online you need to own Minecraft.'], ['Which systems does it run on?', 'Windows 10 and 11, Linux (x86_64), and Android 9 or newer on 64-bit ARM. macOS is not officially supported.'], ['How do I install it on Android?', 'Open the APK and allow your browser or file manager to install apps when your phone asks.'], ['Do Java mods work on Horizon?', 'Not for now. Horizon support is experimental and unofficial.'], ['Are updates safe?', 'Updates are signed and checked against their hash before they are installed.']];
const CMD = [['Windows', 'PowerShell', 'irm https://raw.githubusercontent.com/PABLO-EXT0/VortexMC-releases/main/install.ps1 | iex', '/install.ps1'], ['Linux', 'a terminal', 'curl -fsSL https://raw.githubusercontent.com/PABLO-EXT0/VortexMC-releases/main/install.sh | bash', '/install.sh']];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const link = (a, x, href = releases(a)) => `<a class="dl" href="${href}" data-asset="${esc(x.asset)}" data-os="${x.os}" rel="noopener"><b>${x.label}</b><span>${x.note}<small></small></span></a>`;
const faq = (list) => list.map(([q, t]) => `<details><summary>${q}</summary><p>${esc(t)}</p></details>`).join('');
const points = (list) => `<div class="fs">${list.map(([t, x]) => `<div><h3>${t}</h3><p>${x}</p></div>`).join('')}</div>`;
const foot = (a) => {
  const n = APPS[(APPS.indexOf(a) + 1) % APPS.length];
  return `<div class="row foot"><a class="btn" href="/${n.id}/" data-go="${n.id}">Next: ${n.name}</a><a class="btn" href="/#islands" data-back>Back to the islands</a></div>${a.id === 'orbit' ? '' : '<p class="small"><a href="/orbit/">Skydock</a> installs and updates these apps. <button type="button" class="motion" data-motion>Motion on</button></p>'}`;
};
const shot = (s) => `<img class="shot" src="${s.src}"${s.w ? ` width="${s.w}" height="${s.h}"` : ''} alt="${s.alt}" loading="lazy">`;

// The sections of one app's page. data-cam says where the camera stands while the section is being read.
export function page(a) {
  const shots = (a.shots || []).map((s) => (Array.isArray(s) ? { src: `/night/img/${s[0]}.webp`, alt: s[1] } : s));
  const note = a.note ? `<p class="small">${a.note}</p>` : '';
  if (a.id !== 'vortexmc') {
    const more = a.phone ? shots.slice(1).map((s) => `<section class="wide" data-cam="2"><div>${shot(s)}</div></section>`).join('') + `<section class="wide" data-cam="2"><div><h2>On your phone</h2><div class="tallrow phones">${a.phone.map(shot).join('')}</div></div></section>` : '';
    const pics = !shots.length ? '' : a.tall ? `<section data-cam="2"><div><div class="tallrow">${shots.map(shot).join('')}</div>${note}</div></section>` : `<section class="wide" data-cam="2"><div>${shot(shots[0])}${note}</div></section>`;
    return `<section data-cam="0"><div>${a.logo ? `<img class="logo" src="${a.logo}" width="96" height="96" alt="">` : ''}<h1>${a.name}</h1><p class="lead">${a.line}</p><div class="row"><a class="btn go" href="#download" data-hero>Download</a></div><p class="small">${a.systems}</p></div></section>
<section class="r" data-cam="1"><div>${points(a.points)}</div></section>
${pics}${more}
<section class="r" data-cam="3" id="download"><div class="pan"><h2>Get ${a.name}</h2><div class="dls">${a.dl.map((x) => link(a, x)).join('')}</div><p class="small"><a href="${gh}${a.repo}/releases" rel="noopener">All releases and changes</a></p><div id="faq">${faq(a.faq)}</div>${foot(a)}</div></section>`;
  }
  return `<section data-cam="0" id="home"><div><h1>VortexMC</h1><p class="lead">A free Minecraft launcher for Windows, Linux and Android. ${a.line}</p><div class="row"><a class="btn go" href="#download" data-hero>Download</a><a class="btn" href="https://discord.gg/PFhXETJvDB" rel="noopener">Join Discord</a></div></div></section>
<section class="r" data-cam="1" id="loaders"><div><h2>Your instances are islands</h2><p class="lead">Every version and modpack you set up gets its own floating world. Flick between them, then press Play.</p>${shot(shots[0])}</div></section>
<section data-cam="2" id="features"><div><h2>Mods, all in one search</h2><p class="lead">Modrinth and CurseForge together. It fetches what each mod needs, and names the problem before you launch if two of them clash.</p>${shot(shots[1])}</div></section>
<section class="r" data-cam="3"><div>${points([['Every loader', 'Vanilla, Fabric, Quilt, Forge, NeoForge and Horizon, side by side.'], ['Brings its own Java', 'The right one for each version of Minecraft.'], ['Updates you can undo', 'Update every mod at once, and roll back if one breaks.'], ['No telemetry', 'Free, written in Rust, and it reports nothing.']])}</div></section>
<section class="wide" data-cam="4" id="download"><div class="two" id="install">
<div class="pan"><h2>On your computer</h2><p class="mut" data-ver="setup\\.exe$">The newest release</p><div class="dls">${PC.map((x) => link(a, x)).join('')}<a class="dl" href="/flatpak.html" id="flatpak"><b>Flatpak</b><span>From VortexMC’s own repository</span></a></div>
<details><summary>Or install with one command</summary>${CMD.map(([os, where, code, script]) => `<p>${os}, in ${where}. <a href="${script}">Read the script</a></p><div class="cmd"><code>${esc(code)}</code><button type="button" data-copy>Copy</button></div>`).join('')}</details></div>
<div class="pan"><h2>On your phone</h2><p class="mut" data-ver="${APK_FILE}">Android 9 or newer</p><div class="dls">${link(a, d('Android', 'APK, 64-bit ARM, Android 9 or newer', APK_FILE, 'android'), APK)}</div>
<details class="older"><summary>Older Android releases</summary><div data-older="${APK_FILE}"><a href="${gh}VortexMC-releases/releases" rel="noopener"><b>All releases</b><span>on GitHub</span></a></div></details></div>
</div></section>
<section data-cam="5" id="faq"><div class="pan"><h2>Quick answers</h2>${faq(VMC_FAQ)}${foot(a)}<p class="small">VortexMC is an independent project. It is not affiliated with, endorsed by or connected to Mojang AB, Microsoft, Minecraft or the Horizon project. “Minecraft” is a trademark of Mojang. You must own Minecraft and accept the <a href="https://www.minecraft.net/eula" rel="noopener">Minecraft EULA</a> to play online.</p></div></section>`;
}
