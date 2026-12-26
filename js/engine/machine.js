// The whole PC, one event at a time. Each step changes the machine a little.
const FRAMES = 8;
const base = () => ({ apps: {}, cpu: { who: null, mode: 'idle' }, ready: [], ram: Array(FRAMES).fill(null).map((_, i) => (i < 2 ? { app: 'OS', page: i } : null)), disk: null, locks: { File: null, Speaker: null }, bell: null });
const run = (s, app) => { s.ready = s.ready.filter((x) => x !== app); s.apps[app].state = 'Running'; s.apps[app].why = ''; s.cpu = { who: app, mode: 'user' }; };
const toReady = (s, app) => { s.apps[app].state = 'Ready'; s.apps[app].why = ''; s.ready.push(app); if (s.cpu.who === app) s.cpu = { who: 'OS', mode: 'kernel' }; };
const block = (s, app, why) => { s.apps[app].state = 'Blocked'; s.apps[app].why = why; if (s.cpu.who === app) s.cpu = { who: 'OS', mode: 'kernel' }; };
const kernel = (s) => { s.cpu = { who: 'OS', mode: 'kernel' }; };
const put = (s, app, ...pages) => pages.forEach((p) => { const i = s.ram.indexOf(null); if (i < 0) throw new Error('RAM is full'); s.ram[i] = { app, page: p }; });
const end = (s, app) => { delete s.apps[app]; s.ready = s.ready.filter((x) => x !== app); s.ram = s.ram.map((f) => (f?.app === app ? null : f)); for (const k in s.locks) if (s.locks[k] === app) s.locks[k] = null; if (s.cpu.who === app) kernel(s); };

export const RUNS = {
  one: { name: 'Open one app', steps: [
    ['screen', null, 'The PC is on', 'The operating system is loaded and waits. It always keeps a part of the RAM for itself. No app is open yet.', () => {}],
    ['ports', 'basics', 'You double-click Notes', 'The mouse sends an <b>interrupt</b>: a small bell that tells the CPU something happened.', (s) => { s.bell = 'Mouse'; }],
    ['cpu', 'os', 'The CPU enters kernel mode', 'It saves its place and lets the operating system handle the click. Only <b>kernel mode</b> may control the hardware.', (s) => { s.bell = null; kernel(s); }],
    ['disk', 'files', 'The file is found', 'The <b>file system</b> follows the folders to the name “Notes”, checks that you may open it, and finds its blocks on the drive.', (s) => { s.disk = 'Looking up Notes'; }],
    ['board', 'processes', 'Notes becomes a process', 'It gets a number and a record card, the <b>process control block</b>. Its state is New.', (s) => { s.disk = null; s.apps.Notes = { state: 'New', why: '', threads: 1 }; }],
    ['ram', 'memory', 'It gets its own memory', 'The system makes a <b>page table</b> for Notes. All its pages are marked “not in RAM”. Then Notes joins the ready queue.', (s) => { toReady(s, 'Notes'); }],
    ['cpu', 'cpu', 'The scheduler picks Notes', 'Nobody else is waiting, so Notes gets the CPU at once, in <b>user mode</b>.', (s) => run(s, 'Notes')],
    ['ram', 'vm', 'Page fault', 'The very first instruction is on a page that is not in RAM. Notes is <b>blocked</b> until the page arrives.', (s) => block(s, 'Notes', 'waits for a page')],
    ['disk', 'io', 'The drive reads the page', 'The CPU does not carry the data. <b>DMA</b> moves it straight into RAM, and the CPU is free. Nobody needs it now, so it is idle.', (s) => { s.disk = 'Reading page 0 of Notes'; s.cpu = { who: null, mode: 'idle' }; }],
    ['board', 'basics', 'The drive rings the bell', 'Another interrupt: the page is there. The system updates the page table, and Notes is ready again.', (s) => { s.disk = null; put(s, 'Notes', 0); kernel(s); toReady(s, 'Notes'); }],
    ['cpu', 'cpu', 'Notes runs', 'The <b>same instruction</b> is tried again, and this time it works. More pages follow in the same way, and the window appears.', (s) => { run(s, 'Notes'); put(s, 'Notes', 1); }],
    ['screen', 'threads', 'Two jobs in one app', 'Notes starts a second <b>thread</b>. One listens to your typing, the other checks the spelling. Both share the same memory.', (s) => { s.apps.Notes.threads = 2; }],
  ] },
  two: { name: 'Two apps share the PC', from: 'one', steps: [
    ['screen', 'processes', 'You open Music too', 'It goes through the same steps as Notes: click, file, process, pages. Now two processes share one CPU.', (s) => { s.apps.Music = { state: 'New', why: '', threads: 2 }; put(s, 'Music', 0, 1); s.apps.Music.state = 'Ready'; s.ready.push('Music'); }],
    ['cpu', 'cpu', 'Time is up for Notes', 'The timer rings at the end of the <b>quantum</b>. The system saves the registers of Notes, loads those of Music, and switches. This is a <b>context switch</b>.', (s) => { toReady(s, 'Notes'); run(s, 'Music'); }],
    ['disk', 'io', 'Music asks for a song', 'It makes a <b>system call</b> and waits for the drive. Notes uses the CPU in the meantime. This is why many apps can seem to run at once.', (s) => { block(s, 'Music', 'waits for the drive'); s.disk = 'Reading a song'; run(s, 'Notes'); }],
    ['board', 'basics', 'The song has arrived', 'The drive sends an interrupt. The song is in RAM, and Music is ready.', (s) => { s.disk = null; put(s, 'Music', 2); toReady(s, 'Music'); }],
    ['ram', 'vm', 'RAM fills up', 'Notes needs page 2 and takes the last free frame. Then it needs page 3, but nothing is free. The system removes a page that was not used lately: page 1 of Music.', (s) => { put(s, 'Notes', 2); s.ram[s.ram.findIndex((f) => f.app === 'Music' && f.page === 1)] = { app: 'Notes', page: 3 }; }],
    ['screen', 'sync', 'Notes locks the speaker', 'It wants to read your text aloud. Only one app may use the speaker at a time, so it takes the <b>lock</b> first. Then its time is up.', (s) => { s.locks.Speaker = 'Notes'; toReady(s, 'Notes'); run(s, 'Music'); }],
    ['screen', 'sync', 'Music locks a shared file', 'Both apps write to the same list of recent files. Music locks it, so that no change gets lost.', (s) => { s.locks.File = 'Music'; }],
    ['screen', 'sync', 'Music wants the speaker', 'Notes has it. Music goes to sleep and waits for a <b>signal</b>. But it still holds the file.', (s) => { block(s, 'Music', 'waits for the speaker'); run(s, 'Notes'); }],
    ['screen', 'deadlock', 'Notes wants the file', 'Music has it. Now each waits for what the other one holds. This is a <b>deadlock</b>. The CPU is free, and yet nothing moves.', (s) => { block(s, 'Notes', 'waits for the file'); s.cpu = { who: null, mode: 'idle' }; }],
    ['screen', 'deadlock', 'You close Music', '“Not responding”. Ending one process breaks the circle. The system takes back its lock and its memory, and Notes wakes up.', (s) => { kernel(s); end(s, 'Music'); toReady(s, 'Notes'); }],
    ['disk', 'files', 'Notes saves your text', 'It locks the file, writes, and unlocks. The file system chooses blocks on the drive and updates the folder entry.', (s) => { run(s, 'Notes'); s.locks.File = 'Notes'; s.disk = 'Writing your text'; }],
    ['ram', 'memory', 'Room again', 'The frames of Music are free. They do not have to be next to each other: any page fits in any frame.', (s) => { s.disk = null; s.locks.File = null; }],
    ['screen', 'os', 'You close Notes', 'The system closes its files, frees its memory and locks, and throws away its record card. The PC is ready for the next app.', (s) => { end(s, 'Notes'); s.cpu = { who: null, mode: 'idle' }; }],
  ] },
};
export function play(id) {
  const r = RUNS[id]; let s = r.from ? play(r.from).at(-1).state : base();
  return r.steps.map(([part, ch, title, text, act]) => { s = structuredClone(s); act(s); return { part, ch, title, text, state: s }; });
}
// Rules the real machine never breaks.
export function check(s) {
  const bad = [], running = Object.keys(s.apps).filter((a) => s.apps[a].state === 'Running');
  if (running.length > 1) bad.push('two processes on one CPU'); if (running.length && s.cpu.who !== running[0]) bad.push('CPU and state differ'); if (!running.length && s.apps[s.cpu.who]) bad.push('CPU runs an app that is not running');
  const f = s.ram.filter(Boolean).map((x) => x.app + x.page); if (new Set(f).size !== f.length) bad.push('a page is in two frames'); if (s.ram.length !== FRAMES) bad.push('frames changed');
  s.ram.forEach((x) => { if (x && x.app !== 'OS' && !s.apps[x.app]) bad.push('memory of an ended process'); }); Object.values(s.locks).forEach((o) => { if (o && !s.apps[o]) bad.push('lock of an ended process'); });
  Object.keys(s.apps).forEach((a) => { if ((s.apps[a].state === 'Ready') !== s.ready.includes(a)) bad.push('ready queue differs'); }); if (new Set(s.ready).size !== s.ready.length) bad.push('twice in the queue');
  return bad;
}
