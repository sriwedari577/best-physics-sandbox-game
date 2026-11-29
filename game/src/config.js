// Every tuning number, colour and label in one place. The playfield is a fixed
// 1280x800 logical canvas; the renderer never scales it, so a staged screenshot
// is the same frame on every machine. The world lives left of the challenge
// panel (x 0..980); the panel, top bar and toolbar are drawn on the same canvas.

export const CANVAS = { width: 1280, height: 800 };
export const WORLD = { x0: 0, x1: 980, top: 56, groundY: 600, leftWall: 8, rightWall: 972 };
export const PANEL = { x: 980, width: 300 };
export const TOOLBAR = { y: 648, height: 152 };

/** Fixed simulation step: 60 updates a second, whatever the display rate. */
export const STEP = 1 / 60;
export const GRAVITY = 0.34;
export const MOON_GRAVITY = 0.11;
export const DAMPING = 0.996;
export const ITERATIONS = 12;

export const TOOLS = [
  { id: 'ball', label: 'BALL', key: '1', hint: 'Click to drop a heavy steel ball' },
  { id: 'crate', label: 'CRATE', key: '2', hint: 'Click to drop a wooden crate' },
  { id: 'plank', label: 'PLANK', key: '3', hint: 'Drag to lay a breakable plank' },
  { id: 'rope', label: 'ROPE', key: '4', hint: 'Drag to hang a sagging rope' },
  { id: 'wheel', label: 'WHEEL', key: '5', hint: 'Click to drop a rolling wheel' },
  { id: 'car', label: 'CAR', key: '6', hint: 'Click to spawn the big rally car (A/D to drive)' },
  { id: 'wrecker', label: 'WRECKER', key: '7', hint: 'Click to hang a swinging wrecking ball' },
  { id: 'bomb', label: 'BOMB', key: '8', hint: 'Click to plant a bomb — it blows in a moment' },
  { id: 'grab', label: 'GRAB', key: '9', hint: 'Drag any part around — hold it up and let go' },
  { id: 'erase', label: 'ERASE', key: '0', hint: 'Click a part to remove it' },
  { id: 'wind', label: 'WIND', key: 'W', hint: 'Toggle: a strong gust blows everything right' },
  { id: 'moon', label: 'MOON', key: 'M', hint: 'Toggle: low gravity — things float and fly far' },
];

export const ACTIONS = [
  { id: 'pause', label: 'PAUSE', key: 'Space' },
  { id: 'clear', label: 'CLEAR', key: 'C' },
  { id: 'reset', label: 'RESET', key: 'R' },
];

export const CHALLENGES = [
  { id: 'topple', name: '1  TOPPLE THE TOWER', short: 'Topple the Tower' },
  { id: 'ramp', name: '2  RAMP RUN', short: 'Ramp Run' },
  { id: 'smash', name: '3  SMASH THE CASTLE', short: 'Smash the Castle' },
  { id: 'bridge', name: '4  BRIDGE THE GAP', short: 'Bridge the Gap' },
  { id: 'moon', name: '5  MOON LAUNCH', short: 'Moon Launch' },
  { id: 'wind', name: '6  WIND SAIL', short: 'Wind Sail' },
];

export const PALETTE = {
  skyTop: '#7ec8f2', skyMid: '#bfe6f7', skyLow: '#f7e8c3',
  ground: '#7a5230', groundTop: '#9c6b3f', dirt: '#5d3d22',
  panel: '#20293a', panelEdge: '#3a4a66', bar: '#141b28',
  text: '#f4f1e6', muted: '#aab6c8', accent: '#ffb03a',
  wood: '#b5772f', woodDark: '#8a5420', woodLight: '#d99a4a',
  steel: '#5b6b82', steelLight: '#8fa0b5', steelDark: '#39465a',
  rope: '#e8d9a8', rubber: '#22262e', carRed: '#d63c2f', carDark: '#8f231c',
  bomb: '#2b2f36', fuse: '#ffb03a', blast: '#ff7a1a', dust: '#c9b18a',
  grass: '#5f9e4a', flag: '#e23b3b', target: '#ffd23a',
  windLine: 'rgba(255,255,255,0.85)', moonGlow: '#fdf6d8',
};

export const FONT = 'system-ui, "Segoe UI", Arial, sans-serif';
