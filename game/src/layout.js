// Where things stand in the hall cross-section, shared by the sim (walking targets) and the
// renderer (drawing), in logical stage pixels.

export const HALL = { left: 16, right: 1164, top: 64, ceil: 86, floorY: 496, bottom: 600 };
export const BACKROOM = { right: 334, loftFloor: 292 };
export const DOOR_X = 1196;               // street door, where visitors come and go
export const WORKSHOP_DOOR_X = 352;       // where staff step onto the floor
export const LANE_Y = 552;                // the walking lane in front of the machines
export const CASH_TARGET = { x: 236, y: 26 };

export function slotX(i) { return 414 + i * 110; }
export const SLOT_W = 96;

export function slotAt(x, y) {
  if (y < HALL.ceil + 40 || y > HALL.bottom) return -1;
  for (let i = 0; i < 7; i++) if (Math.abs(x - slotX(i)) < SLOT_W / 2) return i;
  return -1;
}
