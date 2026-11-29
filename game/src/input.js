// Mouse and keyboard: tool selection, click-to-spawn, drag-to-build planks
// and ropes, grab-and-hold, erase, drive keys, and the wind/moon toggles.
// The toolbar lives on the canvas, so clicks are hit-tested against the same
// rectangles the renderer draws.

import { TOOLS, WORLD } from './config.js';
import { toolbarRects, actionButtonRects } from './render.js';

export function createInput(canvas, callbacks) {
  let selected = 'ball';
  let mouse = { x: 0, y: 0, down: false };
  let dragStart = null;
  let grabParticle = null;
  let driveDir = 0;
  const keysDown = new Set();

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function inWorld(x, y) {
    return x >= 0 && x < WORLD.x1 && y >= WORLD.top && y < WORLD.groundY;
  }

  function hitToolbar(x, y) {
    for (const r of toolbarRects()) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { kind: 'tool', id: r.id };
    }
    for (const r of actionButtonRects()) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { kind: 'action', id: r.id };
    }
    return null;
  }

  canvas.addEventListener('mousedown', (event) => {
    const pos = canvasPos(event);
    mouse = { ...pos, down: true };
    const hit = hitToolbar(pos.x, pos.y);
    if (hit) {
      if (hit.kind === 'tool') {
        if (hit.id === 'wind') callbacks.onToggle('wind');
        else if (hit.id === 'moon') callbacks.onToggle('moon');
        else selected = hit.id;
      } else callbacks.onAction(hit.id);
      return;
    }
    if (!inWorld(pos.x, pos.y)) return;
    if (selected === 'plank' || selected === 'rope') {
      dragStart = pos;
      callbacks.onGhost(selected, pos, pos);
    } else if (selected === 'grab') {
      grabParticle = callbacks.onGrabStart(pos);
    } else if (selected === 'erase') {
      callbacks.onErase(pos);
    } else {
      callbacks.onSpawn(selected, pos.x, pos.y);
    }
  });

  canvas.addEventListener('mousemove', (event) => {
    const pos = canvasPos(event);
    mouse = { ...pos, down: mouse.down };
    callbacks.onCursor(pos, selected);
    if (dragStart && (selected === 'plank' || selected === 'rope')) {
      callbacks.onGhost(selected, dragStart, pos);
    }
    if (grabParticle) callbacks.onGrabMove(pos);
  });

  function endDrag(event) {
    const pos = event ? canvasPos(event) : mouse;
    mouse.down = false;
    if (dragStart && (selected === 'plank' || selected === 'rope')) {
      if (Math.hypot(pos.x - dragStart.x, pos.y - dragStart.y) > 24) {
        callbacks.onDragSpawn(selected, dragStart, pos);
      }
      callbacks.onGhost(null);
      dragStart = null;
    }
    if (grabParticle) {
      callbacks.onGrabEnd();
      grabParticle = null;
    }
  }
  canvas.addEventListener('mouseup', endDrag);
  canvas.addEventListener('mouseleave', () => endDrag(null));

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keysDown.add(event.key.toLowerCase());
    const tool = TOOLS.find((t) => t.key.toLowerCase() === event.key.toLowerCase());
    if (tool) {
      if (tool.id === 'wind') callbacks.onToggle('wind');
      else if (tool.id === 'moon') callbacks.onToggle('moon');
      else selected = tool.id;
      return;
    }
    if (event.key === ' ') { event.preventDefault(); callbacks.onAction('pause'); }
    if (event.key.toLowerCase() === 'c') callbacks.onAction('clear');
    if (event.key.toLowerCase() === 'r') callbacks.onAction('reset');
    updateDrive();
  });
  window.addEventListener('keyup', (event) => {
    keysDown.delete(event.key.toLowerCase());
    updateDrive();
  });

  function updateDrive() {
    const left = keysDown.has('a') || keysDown.has('arrowleft');
    const right = keysDown.has('d') || keysDown.has('arrowright');
    driveDir = right ? 1 : left ? -1 : 0;
    callbacks.onDrive(driveDir);
  }

  function setGrabParticle(p) { grabParticle = p; }

  return {
    get selected() { return selected; },
    set selected(v) { selected = v; },
    get mouse() { return mouse; },
    get dragStart() { return dragStart; },
    get driveDir() { return driveDir; },
    setGrabParticle,
    isDown() { return mouse.down; },
  };
}
