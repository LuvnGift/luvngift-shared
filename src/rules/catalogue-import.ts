/**
 * How a spreadsheet row finds the catalogue item it describes, when it has no
 * ID. Item names are not unique on their own ("Rice" in 5kg, 10kg and 25kg),
 * so a row matches on name AND description, compared without case and with
 * runs of spaces collapsed. A row with an ID always updates that item, which
 * is how a name or description is changed.
 */

const normalise = (text: string | null | undefined): string =>
  (text ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

export function catalogueMatchKey(name: string, description?: string | null): string {
  return `${normalise(name)}\u0000${normalise(description)}`;
}

/**
 * Text that counts several units ("3 × 125g tins", "2 packs", "4-can set",
 * "(2 cans each)"). A catalogue item is ONE unit of sale with that unit's cost;
 * a bundle line or a box sets how many. Copying a hamper line ("3 × 125g tins"
 * at the price of three) into the catalogue makes a bundle of quantity 3 hold
 * nine tins. A warning, never a refusal: some real units are multi-packs, and
 * "carton of 12 bottles" (one carton) is deliberately not matched.
 */
const MULTIPLE_UNIT_PATTERNS: RegExp[] = [
  /\b\d+\s*[×x*]\s*\d/i, // 3 × 125g, 2x750g
  /(?<!\bof\s)\b(?:[2-9]|[1-9]\d+)\s+(?:packs|tins|cans|bags|bottles|boxes|jars|cartons|sachets|pieces|pcs|units|pairs|sets|bunches|crates)\b/i,
  /\b(?:[2-9]|[1-9]\d+)-(?:can|tin|pack|bottle|piece|jar|bag)\b/i, // 4-can set
  /\(\s*\d+\s+\w+\s+each\s*\)/i, // (2 cans each)
];

/** The counting part of `text`, or null. */
function countedPart(text: string | null | undefined): string | null {
  if (!text) return null;
  for (const pattern of MULTIPLE_UNIT_PATTERNS) {
    const match = text.match(pattern);
    if (match) return match[0].trim();
  }
  return null;
}

export const MULTIPLE_UNITS_ADVICE =
  'A catalogue item should be one unit of sale with that unit’s cost; a bundle or box sets how many. ' +
  'Ignore this if it is genuinely sold as one pack.';

/** A warning when a name or description counts several units, else null. */
export function multipleUnitsWarning(name: string, description?: string | null): string | null {
  const part = countedPart(description) ?? countedPart(name);
  return part ? `"${part}" looks like several units. ${MULTIPLE_UNITS_ADVICE}` : null;
}
