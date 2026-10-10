import { labelOf, type Option } from "./options";

/** Text for a column value: option labels, linked record names, or the value itself. */
export function plainValue(column: string, value: unknown, relations: Record<string, Option[]>, options?: Option[]) {
  if (value == null || value === "") return "";
  if (options) return labelOf(options, value);
  const rel = relations[column];
  if (rel) return rel.find((o) => o.value === String(value))?.label ?? String(value);
  return Array.isArray(value) ? value.join(", ") : String(value);
}
