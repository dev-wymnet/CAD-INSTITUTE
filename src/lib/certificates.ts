/** "cad 7k3p 9qxm" → "CAD-7K3P-9QXM" (other text is just upper-cased). */
export function normaliseCode(raw: string) {
  const compact = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = /^CAD([A-Z0-9]{4})([A-Z0-9]{4})$/.exec(compact);
  return m ? `CAD-${m[1]}-${m[2]}` : compact.slice(0, 20);
}
