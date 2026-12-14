// Umrechnung von Eingaben in Euro → ganze Cent (NFA-05).
// Akzeptiert z. B. "12", "12,5", "12,50", "12.50", "1.234,56". Gibt null bei ungültiger Eingabe zurück.
export function euroZuCent(eingabe: string): number | null {
  let s = eingabe.trim().replace(/\s|€|EUR/gi, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); // deutsches Format
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [euro, cent = ''] = s.split('.');
  return Number(euro) * 100 + Number(cent.padEnd(2, '0'));
}
