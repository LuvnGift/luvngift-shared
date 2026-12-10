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
