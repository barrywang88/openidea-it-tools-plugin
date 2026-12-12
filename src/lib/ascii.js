// ASCII art with a bundled set of figlet fonts (no network, no font files).

import figlet from 'figlet';
import ansiShadow from 'figlet/importable-fonts/ANSI Shadow.js';
import banner from 'figlet/importable-fonts/Banner.js';
import big from 'figlet/importable-fonts/Big.js';
import block from 'figlet/importable-fonts/Block.js';
import bubble from 'figlet/importable-fonts/Bubble.js';
import digital from 'figlet/importable-fonts/Digital.js';
import doom from 'figlet/importable-fonts/Doom.js';
import electronic from 'figlet/importable-fonts/Electronic.js';
import ghost from 'figlet/importable-fonts/Ghost.js';
import graffiti from 'figlet/importable-fonts/Graffiti.js';
import lean from 'figlet/importable-fonts/Lean.js';
import letters from 'figlet/importable-fonts/Letters.js';
import mini from 'figlet/importable-fonts/Mini.js';
import oldBanner from 'figlet/importable-fonts/Old Banner.js';
import poison from 'figlet/importable-fonts/Poison.js';
import roman from 'figlet/importable-fonts/Roman.js';
import rounded from 'figlet/importable-fonts/Rounded.js';
import script from 'figlet/importable-fonts/Script.js';
import shadow from 'figlet/importable-fonts/Shadow.js';
import slant from 'figlet/importable-fonts/Slant.js';
import small from 'figlet/importable-fonts/Small.js';
import speed from 'figlet/importable-fonts/Speed.js';
import standard from 'figlet/importable-fonts/Standard.js';
import starWars from 'figlet/importable-fonts/Star Wars.js';
import stop from 'figlet/importable-fonts/Stop.js';
import straight from 'figlet/importable-fonts/Straight.js';
import thick from 'figlet/importable-fonts/Thick.js';
import univers from 'figlet/importable-fonts/Univers.js';
import varsity from 'figlet/importable-fonts/Varsity.js';
import wavy from 'figlet/importable-fonts/Wavy.js';
import weird from 'figlet/importable-fonts/Weird.js';

export const FONTS = [
  ['Standard', standard],
  ['Slant', slant],
  ['Big', big],
  ['Small', small],
  ['Banner', banner],
  ['Block', block],
  ['Bubble', bubble],
  ['Digital', digital],
  ['Lean', lean],
  ['Mini', mini],
  ['Script', script],
  ['Shadow', shadow],
  ['Speed', speed],
  ['ANSI Shadow', ansiShadow],
  ['Doom', doom],
  ['Electronic', electronic],
  ['Ghost', ghost],
  ['Graffiti', graffiti],
  ['Letters', letters],
  ['Old Banner', oldBanner],
  ['Poison', poison],
  ['Roman', roman],
  ['Rounded', rounded],
  ['Star Wars', starWars],
  ['Stop', stop],
  ['Straight', straight],
  ['Thick', thick],
  ['Univers', univers],
  ['Varsity', varsity],
  ['Wavy', wavy],
  ['Weird', weird],
];

for (const [name, data] of FONTS) figlet.parseFont(name, data);

export const FONT_NAMES = FONTS.map(([name]) => name);

export function asciiArt(text, font = 'Standard', { width = 80, horizontalLayout = 'default', verticalLayout = 'default' } = {}) {
  return figlet.textSync(String(text), { font, width, horizontalLayout, verticalLayout });
}
