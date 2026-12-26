export const POLICIES = [
  { id: 'fcfs', short: 'FCFS', name: 'First come, first served', rule: 'Whoever joined the queue first runs until it is finished.', like: 'A queue at the bakery.', type: 'Non-preemptive', good: 'Very simple, with almost no overhead. Everyone gets served in the end.', bad: 'Short jobs get stuck behind a long one. It also treats I/O-bound processes badly.', starve: 'No.' },
  { id: 'rr', short: 'Round robin', name: 'Round robin', rule: 'Everyone gets a small slice of time, then goes to the back of the queue.', like: 'Friends sharing one game controller.', type: 'Preemptive, when the quantum ends', good: 'Fair, and quick to respond. Made for systems where people are waiting at a screen.', bad: 'Everything depends on the quantum. Too small wastes time switching. Too large turns it into FCFS.', starve: 'No.' },
  { id: 'spn', short: 'SPN / SJF', name: 'Shortest process next (shortest job first)', rule: 'When the CPU is free, the process that needs the least time runs.', like: 'Letting the person with one item go ahead of the full trolley.', type: 'Non-preemptive', good: 'Lowest average waiting time when all the jobs are already there.', bad: 'You must know or guess the length of each job, and long jobs can be pushed back again and again.', starve: 'Possible, for long processes.' },
  { id: 'srt', short: 'SRT', name: 'Shortest remaining time (preemptive SJF)', rule: 'Like SPN, but a new process with less time left takes the CPU at once.', like: 'A doctor pausing a long check-up to sign a quick form.', type: 'Preemptive, when a process arrives', good: 'Very good turnaround. A short job never waits behind a long one that is already running.', bad: 'It must keep track of the time each process has used, and it still needs a guess of the total.', starve: 'Possible, for long processes.' },
  { id: 'hrrn', short: 'HRRN', name: 'Highest response ratio next', rule: 'Run the process with the highest (waiting + service) ÷ service.', like: 'Short jobs go first, but the longer you wait, the more you matter.', type: 'Non-preemptive', good: 'A good balance. Short jobs do well and waiting jobs always get their turn in the end.', bad: 'The ratio must be worked out for every waiting process each time, and service time must be estimated.', starve: 'No. Waiting raises the ratio.' },
  { id: 'prio', short: 'Priority', name: 'Priority, non-preemptive', rule: 'When the CPU is free, the most important process runs.', like: 'An emergency room.', type: 'Non-preemptive here. It can also be preemptive.', good: 'Urgent work goes first.', bad: 'Unimportant processes may never run. The cure is aging: raise the priority of a process the longer it waits.', starve: 'Possible, unless you use aging.' },
  { id: 'priop', short: 'Priority, preemptive', name: 'Priority, preemptive', rule: 'The most important process runs, and takes the CPU the moment it arrives.', like: 'An ambulance: everyone else pulls over.', type: 'Preemptive, when a process arrives', good: 'Urgent work never waits for less important work.', bad: 'More switching, and the same starvation problem.', starve: 'Possible, unless you use aging.' },
  { id: 'mlq', short: 'Multilevel queue', name: 'Multilevel queue', rule: 'Each process belongs to one queue for good. Foreground is served before background.', like: 'Separate check-in lines for first class and economy.', type: 'Depends on each queue. Here: round robin in front, FCFS behind.', good: 'Different kinds of work get the policy that suits them.', bad: 'With fixed priority, the background may starve. Sharing the time, such as 80% and 20%, avoids it.', starve: 'Possible with fixed priority between queues.' },
  { id: 'fb', short: 'Feedback', name: 'Multilevel feedback queue', rule: 'Start in the top queue. Use up your whole quantum and you drop to a lower one.', like: 'The more of the cook’s time you take, the further back you go.', type: 'Preemptive, when the quantum ends', good: 'It favours short jobs without knowing how long any job is. It learns from what they already used.', bad: 'Many settings to choose, and long processes can sink and wait a long time.', starve: 'Possible, for long processes.' },
];

export const TERMS = [
  ['CPU scheduling', 'Deciding which ready process gets the CPU next.'],
  ['Ready queue', 'The processes in main memory that could run right now and are waiting for the CPU.'],
  ['CPU burst', 'A stretch of time in which a process uses the CPU without waiting for I/O.'],
  ['Long-term scheduler', 'Decides which programs are admitted to the system. It controls the degree of multiprogramming.'],
  ['Medium-term scheduler', 'Decides which processes are swapped between main memory and disk.'],
  ['Short-term scheduler', 'Decides which ready process runs next. It runs most often. Also called the CPU scheduler or dispatcher.'],
  ['Dispatcher', 'The part that gives the CPU to the chosen process: it switches context, switches to user mode and jumps to the right place in the program.'],
  ['Dispatch latency', 'The time needed to stop one process and start another.'],
  ['Context switch', 'Saving the state of one process and loading the state of another.'],
  ['Preemptive', 'The operating system can take the CPU away from a running process.'],
  ['Non-preemptive', 'A process keeps the CPU until it ends or blocks itself.'],
  ['Turnaround time', 'Finish time − arrival time.'],
  ['Normalized turnaround time', 'Turnaround time ÷ service time. The best possible value is 1.'],
  ['Waiting time', 'Time spent in the ready queue: turnaround time − service time (when there is no I/O).'],
  ['Response time', 'Time from asking until the first response begins.'],
  ['Throughput', 'Number of processes completed per unit of time.'],
  ['CPU utilization', 'The percentage of time the CPU is busy.'],
  ['Time quantum (time slice)', 'The longest time a process may run before it is preempted in round robin.'],
  ['Starvation', 'A process waits forever because others are always chosen first.'],
  ['Aging', 'Raising the priority of a process the longer it waits, so it cannot starve.'],
  ['Response ratio', '(waiting time + service time) ÷ service time.'],
  ['Exponential averaging', 'Guessing the next CPU burst from past ones, giving recent bursts more weight.'],
  ['I/O-bound process', 'Spends most of its time waiting for I/O, with short CPU bursts.'],
  ['CPU-bound process', 'Spends most of its time computing, with long CPU bursts.'],
  ['Fair-share scheduling', 'Shares the CPU between groups of processes, such as users, instead of single processes.'],
];

export const COMPARE = [
  ['The policies side by side', ['Policy', 'Chooses', 'Preemptive?', 'Overhead', 'Effect', 'Starvation'], [
    ['FCFS', 'Longest in the queue', 'No', 'Minimum', 'Hard on short and I/O-bound processes', 'No'],
    ['Round robin', 'Next in line', 'Yes, at the quantum', 'Minimum', 'Fair treatment', 'No'],
    ['SPN', 'Shortest service time', 'No', 'Can be high', 'Hard on long processes', 'Possible'],
    ['SRT', 'Shortest time left', 'Yes, on arrival', 'Can be high', 'Hard on long processes', 'Possible'],
    ['HRRN', 'Highest (w + s) ÷ s', 'No', 'Can be high', 'Good balance', 'No'],
    ['Feedback', 'Highest queue with work', 'Yes, at the quantum', 'Can be high', 'May favour I/O-bound processes', 'Possible'],
  ]],
  ['The three schedulers', ['', 'Long-term', 'Medium-term', 'Short-term'], [
    ['Decides', 'Who is admitted', 'Who is swapped in or out', 'Who runs next'],
    ['Runs', 'Rarely', 'Sometimes', 'Very often'],
    ['Controls', 'Degree of multiprogramming', 'How many are in memory', 'Use of the CPU'],
  ]],
  ['Multilevel queue and multilevel feedback queue', ['', 'Multilevel queue', 'Multilevel feedback queue'], [
    ['Can a process change queue?', 'No, it stays for good', 'Yes, based on how much CPU it uses'],
    ['Queue is chosen by', 'The kind of process', 'How the process behaves'],
    ['Needs to know job length?', 'No', 'No'],
  ]],
  ['Who cares about which measure?', ['', 'Performance', 'Other'], [
    ['User', 'Turnaround time, response time, deadlines', 'Predictability'],
    ['System', 'Throughput, processor utilization', 'Fairness, enforcing priorities, balancing resources'],
  ]],
];

export const WRITTEN = [
  ['What is the difference between the long-term, medium-term and short-term schedulers?', 'The long-term scheduler decides which programs are admitted to the system, so it controls the degree of multiprogramming. The medium-term scheduler is part of swapping: it decides which processes are moved between main memory and disk. The short-term scheduler decides which ready process the CPU runs next. It runs the most often, and the long-term scheduler the least.', ['The decision each one makes', 'Degree of multiprogramming', 'Swapping', 'How often each one runs']],
  ['Compare preemptive and non-preemptive scheduling. Which is harder to build, and why?', 'In non-preemptive scheduling, a process keeps the CPU until it ends or blocks. In preemptive scheduling, the operating system can interrupt it and give the CPU to another process. Preemptive scheduling gives better service because no process can hold the CPU for long, but it has more overhead. It is also harder to build, because a process may be interrupted while it is changing shared data or kernel data, which must be kept consistent.', ['When the CPU can be taken away', 'Better response, but more overhead', 'Shared data must stay consistent']],
  ['How does the length of the time quantum affect round robin?', 'If the quantum is very small, short processes finish quickly, but much of the time is lost on interrupts and context switches. If it is very large, processes finish inside one quantum and round robin becomes FCFS. A useful guide is to make the quantum slightly longer than a typical interaction, so most interactions finish in one turn.', ['Too small: overhead', 'Too large: becomes FCFS', 'Slightly more than a typical interaction']],
  ['What is starvation? Name a policy that can cause it and explain how to prevent it.', 'Starvation is when a process waits forever because other processes are always chosen first. In priority scheduling, a low-priority process starves if more important ones keep arriving. Aging prevents it by raising a process’s priority the longer it waits. HRRN has the same idea built in, because waiting raises the response ratio.', ['A clear definition', 'A policy: priority, SPN, SRT or feedback', 'Aging']],
  ['Why is SJF called optimal, and why is it hard to use in practice?', 'For a given set of processes that are all available, running the shortest first gives the lowest average waiting time. Moving a short job ahead of a long one saves the short job more time than it costs the long one. The problem is that the length of the next CPU burst is not known. The system has to estimate it, usually with exponential averaging of earlier bursts.', ['Minimum average waiting time', 'The next burst is unknown', 'Exponential averaging']],
  ['How does a multilevel feedback queue favour short processes without knowing their length?', 'Every new process starts in the highest queue. If it uses its whole quantum without finishing, it moves down to a lower queue, and lower queues run only when the higher ones are empty. Short processes finish before they sink far, while long ones drift down. The scheduler judges a process by the time it has already used, not by the time it still needs. Giving lower queues longer quanta helps the long processes.', ['Starts at the top', 'Moves down after a full quantum', 'Uses past time, not future time', 'Long processes may starve']],
  ['What does the dispatcher do?', 'It gives control of the CPU to the process chosen by the short-term scheduler. It switches context, switches to user mode, and jumps to the right place in the program to continue it. The time to stop one process and start another is the dispatch latency, and it should be as short as possible.', ['Switch context', 'Switch to user mode', 'Jump to the right location', 'Dispatch latency']],
];

export const TRAPS = [
  ['Using the arrival time as the start time', 'A process starts when it first gets the CPU. It may arrive long before that.'],
  ['Forgetting to subtract the arrival time', 'Turnaround is finish − arrival. The two are only the same if the process arrives at 0.'],
  ['Confusing response with waiting', 'Response stops at the first turn on the CPU. Waiting adds up every wait. They are always equal in non-preemptive policies, but not in round robin.'],
  ['Running a job before it has arrived', 'In SPN, look only at processes that are already there. The shortest job overall may not have arrived yet.'],
  ['Round robin: putting the wrong process first when two things happen together', 'If a process arrives exactly when a quantum ends, the usual rule is that the new arrival joins the queue first. If your question states another rule, follow that.'],
  ['Cutting a slice short, or stretching it', 'If a process finishes before its quantum ends, the next one starts at once. Nobody waits for the rest of the quantum.'],
  ['SRT: comparing with the total service time', 'Compare the new process with the time the running process has left, not with what it needed at the start.'],
  ['HRRN: keeping old ratios', 'Waiting times grow. Work out every ratio again each time the CPU becomes free.'],
  ['Assuming a bigger priority number is more important', 'Many questions use the smallest number for the highest priority. Read the question and write down the rule you used.'],
  ['Feedback: not checking the rule for a process that is alone', 'Some solutions move it down after a full quantum anyway. Others let it stay because nobody else is ready. The answers differ, so state your rule.'],
];

// a = index of the right option. Every option explains itself.
export const QUIZ = [
  { q: 'Which scheduler controls the degree of multiprogramming?', a: 0, o: [['Long-term scheduler', 'Yes. It decides how many programs are admitted.'], ['Short-term scheduler', 'It only picks among processes that are already ready.'], ['Dispatcher', 'It carries out the switch to a chosen process.'], ['I/O scheduler', 'It decides which waiting I/O request a device handles.']] },
  { q: 'Which scheduler runs most often?', a: 1, o: [['Long-term scheduler', 'It runs the least often, when programs are admitted.'], ['Short-term scheduler', 'Yes. It may run every few milliseconds.'], ['Medium-term scheduler', 'It runs only when processes are swapped.'], ['They all run equally often', 'They work at very different speeds.']] },
  { q: 'A process arrives at 3, first runs at 5, needs 4 units and finishes at 14. What is its waiting time?', a: 2, o: [['11', 'That is the turnaround time: 14 − 3.'], ['2', 'That is the response time: 5 − 3.'], ['7', 'Yes. Turnaround is 11, minus 4 units of service.'], ['10', 'You subtracted the service time but forgot the arrival time.']] },
  { q: 'In round robin, what happens if the quantum is longer than every process?', a: 0, o: [['It behaves like FCFS', 'Yes. No quantum ever runs out, so each process finishes in order.'], ['It behaves like SJF', 'Round robin never looks at the length of a job.'], ['Processes starve', 'Everyone still gets a turn.'], ['Switching increases', 'It drops: there is one switch per process.']] },
  { q: 'What is the main cost of a very small quantum?', a: 3, o: [['Long processes starve', 'Round robin does not starve anyone.'], ['It becomes FCFS', 'That happens with a very large quantum.'], ['Short jobs wait longer behind long ones', 'Short jobs get turns more quickly.'], ['Too much time goes on switching', 'Yes. Every switch is overhead with no useful work.']] },
  { q: 'P1, P2 and P3 arrive together in that order and need 10, 2 and 3. What is the average waiting time with FCFS?', a: 1, o: [['5', 'That is the average service time.'], ['7.33', 'Yes. (0 + 10 + 12) ÷ 3 = 22 ÷ 3.'], ['2.33', 'That is what you get with the shortest job first: (0 + 2 + 5) ÷ 3.'], ['12.33', 'That is the average turnaround: (10 + 12 + 15) ÷ 3.']] },
  { q: 'What is the difference between SPN and SRT?', a: 0, o: [['SRT can preempt a running process', 'Yes. SRT is the preemptive version of SPN.'], ['SPN can preempt a running process', 'It is the other way round.'], ['SRT does not need service times', 'Both need them, known or estimated.'], ['SPN never starves long processes', 'Both can starve long processes.']] },
  { q: 'B has 4 units left and is running under SRT. C arrives and needs 3. What happens?', a: 2, o: [['B continues to the end', 'That is what SPN would do.'], ['They take turns', 'That would be round robin.'], ['C takes the CPU now', 'Yes. 3 is less than the 4 that B has left.'], ['C waits for B’s quantum to end', 'SRT has no quantum.']] },
  { q: 'A process has waited 6 units and needs 3. What is its response ratio?', a: 1, o: [['2', 'You left the service time out of the top: 6 ÷ 3.'], ['3', 'Yes. (6 + 3) ÷ 3.'], ['9', 'You forgot to divide by the service time.'], ['0.33', 'That is upside down.']] },
  { q: 'Why does HRRN not starve long processes?', a: 3, o: [['It uses a time quantum', 'It has no quantum. It is non-preemptive.'], ['It ignores service time', 'Service time is part of the ratio.'], ['Long processes have higher priority', 'Short ones start with an advantage.'], ['The ratio grows while a process waits', 'Yes. Sooner or later it becomes the highest.']] },
  { q: 'Which cure for starvation raises a process’s priority as it waits?', a: 0, o: [['Aging', 'Yes. Old requests slowly become important.'], ['Swapping', 'That moves processes between memory and disk.'], ['Dispatching', 'That hands over the CPU.'], ['Exponential averaging', 'That predicts the length of the next CPU burst.']] },
  { q: 'What can a multilevel feedback queue do that a multilevel queue cannot?', a: 1, o: [['Use more than one queue', 'Both have several queues.'], ['Move a process between queues', 'Yes. In a multilevel queue a process stays where it was put.'], ['Use round robin', 'Either can use it inside a queue.'], ['Serve one queue before another', 'Both can do that.']] },
  { q: 'Which policy tends to favour CPU-bound processes over I/O-bound ones?', a: 2, o: [['Multilevel feedback', 'It may favour I/O-bound processes, which stay in the high queues.'], ['Virtual round robin', 'It was made to be fair to I/O-bound processes.'], ['FCFS', 'Yes. I/O-bound processes wait while a long CPU burst runs.'], ['Fair share', 'It balances groups of processes.']] },
  { q: 'Last burst: 8. Last guess: 4. With α = 0.5, what is the next guess?', a: 1, o: [['4', 'That would need α = 0, which ignores the real burst.'], ['6', 'Yes. 0.5 × 8 + 0.5 × 4.'], ['8', 'That would need α = 1.'], ['12', 'You added them without the weights.']] },
  { q: 'What is dispatch latency?', a: 0, o: [['The time to stop one process and start another', 'Yes. No useful work is done during it.'], ['The time a process waits in the ready queue', 'That is waiting time.'], ['The time from arrival to finish', 'That is turnaround time.'], ['The time slice a process gets', 'That is the quantum.']] },
  { q: 'Which moment can only a preemptive scheduler act on?', a: 3, o: [['A process ends', 'Every scheduler must choose again here.'], ['A process waits for I/O', 'It leaves the CPU itself, so every scheduler must choose.'], ['The system has one process', 'There is nothing to choose.'], ['A process moves from running to ready', 'Yes. That means the CPU was taken from it.']] },
  { q: 'Two processes: A arrives at 0 and needs 3, B arrives at 5 and needs 5. What is the CPU utilization (busy ÷ total time)?', a: 1, o: [['100%', 'The CPU has nothing to do from 3 to 5.'], ['80%', 'Yes. Busy 8 out of 10.'], ['60%', 'You may have counted only part of the busy time.'], ['20%', 'That is the share of time it is idle.']] },
  { q: 'Which measure matters most to someone typing at a screen?', a: 2, o: [['Throughput', 'That matters more to the system owner.'], ['CPU utilization', 'A user does not see how busy the CPU is.'], ['Response time', 'Yes. They want to see something happen quickly.'], ['Degree of multiprogramming', 'That is the number of processes in memory.']] },
  { q: 'Five processes are ready and the quantum is 10 ms. Ignoring switching, what is the longest any of them waits for its next turn?', a: 1, o: [['50 ms', 'It does not wait for its own slice.'], ['40 ms', 'Yes. (n − 1) × q = 4 × 10.'], ['10 ms', 'That would mean only one other process.'], ['It may wait forever', 'Round robin always comes back around.']] },
  { q: 'What does fair-share scheduling divide the CPU between?', a: 0, o: [['Groups of processes, such as users', 'Yes. Opening more programs does not get your group more than its share.'], ['Single processes, equally', 'That is closer to round robin.'], ['Foreground and background only', 'That is a multilevel queue.'], ['CPU cores', 'It is about who gets the time, not which core.']] },
];
