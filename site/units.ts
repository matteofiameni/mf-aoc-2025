/** One process unit per day, named after what its scene shows. */
export const units = [
  "Dial lock",
  "ID checker",
  "Battery banks",
  "Roll store",
  "Freshness check",
  "Column adder",
  "Beam splitters",
  "Cable runs",
  "Floor tiles",
  "Button panels",
  "Signal paths",
  "Packing bay",
];

/** A tag in the style of a process diagram: U-01 to U-12. */
export const tag = (index: number) => `U-${String(index + 1).padStart(2, "0")}`;
