// The satchel: eight slots on the hotbar, each one kind of item stacked up
// to a limit, and one slot selected for use.

export const SLOTS = 8;
export const STACK = 40;

export function createInventory() {
  const slots = Array.from({ length: SLOTS }, () => null);
  const inventory = {
    slots,
    selected: 0,
    count(item) {
      let total = 0;
      for (const slot of slots) if (slot && slot.item === item) total += slot.n;
      return total;
    },
    hasRoomFor(item) {
      return slots.some(
        (slot) => slot === null || (slot.item === item && slot.n < STACK),
      );
    },
    /** Add up to `n`; returns how many did not fit. */
    add(item, n = 1) {
      let left = n;
      for (const slot of slots) {
        if (left === 0) break;
        if (slot && slot.item === item && slot.n < STACK) {
          const moved = Math.min(left, STACK - slot.n);
          slot.n += moved;
          left -= moved;
        }
      }
      for (let index = 0; index < SLOTS && left > 0; index += 1) {
        if (slots[index] === null) {
          const moved = Math.min(left, STACK);
          slots[index] = { item, n: moved };
          left -= moved;
        }
      }
      return left;
    },
    remove(item, n = 1) {
      let left = n;
      for (let index = SLOTS - 1; index >= 0 && left > 0; index -= 1) {
        const slot = slots[index];
        if (!slot || slot.item !== item) continue;
        const moved = Math.min(left, slot.n);
        slot.n -= moved;
        left -= moved;
        if (slot.n === 0) slots[index] = null;
      }
      return n - left;
    },
    held() {
      return slots[inventory.selected];
    },
    clear() {
      slots.fill(null);
      inventory.selected = 0;
    },
  };
  return inventory;
}
