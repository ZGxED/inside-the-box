import { PARTS } from '../chapters.js';
// The drawing of the PC. Every clickable piece has data-part.
export const monitor = `
<svg class="monitor" viewBox="0 0 520 440" role="group" aria-label="Monitor">
  <path class="shell" d="M220 350h80l12 56H208z"/><rect class="shell" x="150" y="404" width="220" height="18" rx="9"/>
  <rect class="shell" x="10" y="10" width="500" height="340" rx="18"/><rect class="glass" x="28" y="28" width="464" height="290" rx="6"/><circle class="led" cx="260" cy="334" r="4"/>
  <g class="win" data-part="processes" tabindex="0" role="button" aria-label="Window: processes"><rect class="pane-w" x="44" y="44" width="204" height="124" rx="8"/><path class="bar" d="M44 52a8 8 0 0 1 8-8h188a8 8 0 0 1 8 8v18H44z"/><text x="56" y="62">Running apps</text><path class="ln" d="M84 92h140M84 118h104M84 144h124"/><path class="dots" d="M64 92h.1M64 118h.1M64 144h.1"/></g>
  <g class="win" data-part="threads" tabindex="0" role="button" aria-label="Window: threads"><rect class="pane-w" x="272" y="44" width="204" height="124" rx="8"/><path class="bar" d="M272 52a8 8 0 0 1 8-8h188a8 8 0 0 1 8 8v18H272z"/><text x="284" y="62">Music</text><path class="wave" d="M296 124v-14M310 130v-26M324 138v-42M338 128v-22M352 134v-34M366 126v-18M380 138v-42M394 130v-26M408 134v-34M422 124v-14M436 130v-26M450 124v-14"/></g>
  <g class="win" data-part="sync" tabindex="0" role="button" aria-label="Window: synchronization"><rect class="pane-w" x="44" y="184" width="204" height="118" rx="8"/><path class="bar" d="M44 192a8 8 0 0 1 8-8h188a8 8 0 0 1 8 8v18H44z"/><text x="56" y="202">Shared file</text><path class="ln" d="M64 230h92M64 252h70M64 274h84"/><rect class="lk" x="186" y="246" width="38" height="30" rx="5"/><path class="lk-s" d="M194 246v-8a11 11 0 0 1 22 0v8"/></g>
  <g class="win" data-part="deadlock" tabindex="0" role="button" aria-label="Window: deadlock"><rect class="pane-w" x="272" y="184" width="204" height="118" rx="8"/><path class="bar" d="M272 192a8 8 0 0 1 8-8h188a8 8 0 0 1 8 8v18H272z"/><text x="284" y="202">Not responding</text><path class="glassy" d="M358 228h32M358 278h32M362 230c0 14 24 18 24 24s-24 10-24 22M386 230c0 14-24 18-24 24s24 10 24 22"/></g>
</svg>`;

export const pc = `
<svg class="case" viewBox="0 0 420 520" role="group" aria-label="PC case with the side panel off">
  <rect class="shell" x="8" y="8" width="404" height="496" rx="20"/>
  <rect class="inside" x="30" y="30" width="318" height="452" rx="8"/>
  <g data-part="board" tabindex="0" role="button" aria-label="Motherboard">
    <rect class="pcb" x="46" y="46" width="222" height="290" rx="6"/>
    <path class="trace" d="M140 180v40h-60v90M160 180v60h40v70M118 180v24H64v60M196 120h14M196 136h14M196 104h14M190 312h54M190 322h54"/>
    <rect class="chip" x="98" y="236" width="42" height="42" rx="3"/>
    <text class="on-pcb" x="60" y="326">Motherboard</text>
  </g>
  <g data-part="cpu" tabindex="0" role="button" aria-label="CPU">
    <rect class="hit" x="66" y="58" width="132" height="128"/>
    <path class="pins" d="M92 64v112M106 64v112M120 64v112M134 64v112M148 64v112M162 64v112M176 64v112M76 80h112M76 94h112M76 108h112M76 122h112M76 136h112M76 150h112M76 164h112"/>
    <rect class="cpu" x="84" y="72" width="96" height="96" rx="6"/>
    <text class="cpu-t" x="132" y="128" text-anchor="middle">CPU</text>
  </g>
  <g data-part="ram" tabindex="0" role="button" aria-label="RAM">
    <rect class="hit" x="206" y="58" width="56" height="150"/>
    ${[212, 230, 248].map((x) => `<rect class="ram" x="${x}" y="62" width="12" height="136" rx="2"/><path class="ram-c" d="M${x + 3} 74h6v18h-6zM${x + 3} 100h6v18h-6zM${x + 3} 126h6v18h-6zM${x + 3} 152h6v18h-6z"/>`).join('')}
    <text class="on-pcb" x="236" y="216" text-anchor="middle">RAM</text>
  </g>
  <g data-part="disk" tabindex="0" role="button" aria-label="Drive">
    <rect class="drive" x="46" y="356" width="222" height="110" rx="8"/>
    <circle class="platter" cx="126" cy="411" r="44"/><circle class="hub" cx="126" cy="411" r="10"/>
    <circle class="track" cx="126" cy="411" r="32"/><circle class="track" cx="126" cy="411" r="22"/>
    <path class="arm" d="M232 446 L146 398"/><circle class="hub" cx="232" cy="446" r="9"/>
    <text class="on-drive" x="190" y="384">Drive</text>
  </g>
  <g data-part="ports" tabindex="0" role="button" aria-label="Ports">
    <rect class="hit" x="280" y="46" width="62" height="190"/>
    <rect class="plate" x="286" y="52" width="48" height="166" rx="5"/>
    <rect class="port" x="296" y="64" width="28" height="12" rx="2"/><rect class="port" x="296" y="84" width="28" height="12" rx="2"/>
    <rect class="port" x="296" y="106" width="28" height="24" rx="2"/><circle class="port" cx="310" cy="150" r="9"/><circle class="port" cx="310" cy="176" r="9"/>
    <text class="on-drive" x="310" y="210" text-anchor="middle">Ports</text>
  </g>
  <g data-part="power" tabindex="0" role="button" aria-label="Power button">
    <rect class="hit" x="354" y="40" width="54" height="70"/>
    <circle class="pw" cx="381" cy="70" r="18"/><path class="pw-i" d="M381 60v10M373 64a10 10 0 1 0 16 0"/>
  </g>
</svg>`;

// Small copy for chapter pages: one link for the keyboard, single parts for the mouse.
const plain = (svg) => svg.replace(/ (tabindex|role|aria-label)="[^"]*"/g, '');
export const miniPc = (part) => `<a class="mini" href="#/pc/${part}" aria-label="Back to the PC. This chapter belongs to: ${PARTS[part].name}"><span aria-hidden="true">${plain(monitor + pc).replace(`data-part="${part}"`, `data-part="${part}" class="lit"`).replace(/class="win" (data-part="\w+") class="lit"/, 'class="win lit" $1')}</span><small aria-hidden="true">You are here: ${PARTS[part].name}</small></a>`;
