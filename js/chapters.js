// The learning path. `part` is the piece of the PC a chapter lives in.
export const CHAPTERS = [
  { id: 'basics', title: 'Computer basics', part: 'board', blurb: 'What happens when the CPU runs an instruction, and how a device interrupts it.', module: './chapters/basics.js' },
  { id: 'os', title: 'What an OS does', part: 'power', blurb: 'Starting up, user and kernel mode, and why operating systems exist.', module: './chapters/os.js' },
  { id: 'processes', title: 'Processes', part: 'processes', blurb: 'How a program on the disk becomes something that is running.', module: './chapters/processes.js' },
  { id: 'threads', title: 'Threads', part: 'threads', blurb: 'How one program does several things at once.', module: './chapters/threads.js' },
  { id: 'cpu', title: 'CPU scheduling', part: 'cpu', blurb: 'Many programs, one CPU. Who runs next, and for how long?', module: './chapters/cpu.js' },
  { id: 'sync', title: 'Synchronization', part: 'sync', blurb: 'What goes wrong when two programs change the same thing, and how to stop it.', module: './chapters/sync.js' },
  { id: 'deadlock', title: 'Deadlock', part: 'deadlock', blurb: 'When everyone waits for everyone else, forever.', module: './chapters/deadlock.js' },
  { id: 'memory', title: 'Main memory', part: 'ram', blurb: 'How programs share RAM without touching each other.', module: './chapters/memory.js' },
  { id: 'vm', title: 'Virtual memory', part: 'ram', blurb: 'How a program bigger than RAM can still run.', module: './chapters/vm.js' },
  { id: 'io', title: 'I/O and disk', part: 'disk', blurb: 'How slow devices work with a fast CPU, and how disks order their work.', module: './chapters/io.js' },
  { id: 'files', title: 'File systems', part: 'disk', blurb: 'How names, folders and permissions sit on top of a disk.', module: './chapters/files.js' },
  { id: 'machine', title: 'Everything at once', part: 'power', blurb: 'Two apps, one PC. Follow every click through the whole machine.', module: './machine.js' },
];
export const PARTS = {
  power: { name: 'Power button', text: 'Press it and a tiny program in firmware wakes the machine, then loads the operating system.', ch: ['os', 'machine'] },
  board: { name: 'Motherboard', text: 'The wiring between all the parts. Interrupts and data travel along it.', ch: ['basics'] },
  cpu: { name: 'CPU', text: 'It runs instructions, one program at a time per core. The operating system decides whose turn it is.', ch: ['cpu'] },
  ram: { name: 'RAM', text: 'Fast, but it forgets everything without power. A program must be here before the CPU can run it.', ch: ['memory', 'vm'] },
  disk: { name: 'Drive', text: 'Big and slow, and it remembers. Programs and files live here until you open them.', ch: ['io', 'files'] },
  ports: { name: 'Ports', text: 'Keyboard, mouse, network. Devices plug in here and call for the CPU’s attention.', ch: ['io'] },
  processes: { name: 'Running apps', text: 'Every open app is a process: a program plus everything the operating system remembers about it.', ch: ['processes'] },
  threads: { name: 'Music', text: 'It plays, draws and downloads at the same time. Each of those jobs is a thread.', ch: ['threads'] },
  sync: { name: 'Shared file', text: 'Two programs want to change the same file. A lock makes them take turns.', ch: ['sync'] },
  deadlock: { name: 'Not responding', text: 'Everyone is waiting for someone else, so nobody ever moves.', ch: ['deadlock'] },
};
export const byId = (id) => CHAPTERS.find((c) => c.id === id);
export const numOf = (id) => CHAPTERS.findIndex((c) => c.id === id) + 1;
