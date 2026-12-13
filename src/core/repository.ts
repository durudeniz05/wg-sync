import { Ausgabe, Einkaufsartikel, Forderung, Id, Putzaufgabe, WG } from './model';

/**
 * Datenzugriff. In der App wird dieses Interface durch ein Firestore-Repository
 * implementiert; für Unit-Tests wird das In-Memory-Repository verwendet.
 */
export interface WgRepository {
  ladeWg(): WG;
  speichereWg(wg: WG): void;
  putzaufgaben(): Putzaufgabe[];
  speicherePutzaufgabe(a: Putzaufgabe): void;
  artikel(): Einkaufsartikel[];
  speichereArtikel(a: Einkaufsartikel): void;
  ausgaben(): Ausgabe[];
  speichereAusgabe(a: Ausgabe): void;
  forderungen(): Forderung[];
  speichereForderung(f: Forderung): void;
  neueId(prefix: string): Id;
}

export class InMemoryRepository implements WgRepository {
  private wg: WG;
  private aufgaben = new Map<Id, Putzaufgabe>();
  private artikelMap = new Map<Id, Einkaufsartikel>();
  private ausgabenMap = new Map<Id, Ausgabe>();
  private forderungenMap = new Map<Id, Forderung>();
  private zaehler = 0;

  constructor(wg?: WG) {
    this.wg = wg ?? { id: 'wg-1', name: 'WG', mitglieder: [], monatsbudgetCent: 0 };
  }

  ladeWg(): WG { return this.wg; }
  speichereWg(wg: WG): void { this.wg = wg; }
  putzaufgaben(): Putzaufgabe[] { return [...this.aufgaben.values()]; }
  speicherePutzaufgabe(a: Putzaufgabe): void { this.aufgaben.set(a.id, a); }
  artikel(): Einkaufsartikel[] { return [...this.artikelMap.values()]; }
  speichereArtikel(a: Einkaufsartikel): void { this.artikelMap.set(a.id, a); }
  ausgaben(): Ausgabe[] { return [...this.ausgabenMap.values()]; }
  speichereAusgabe(a: Ausgabe): void { this.ausgabenMap.set(a.id, a); }
  forderungen(): Forderung[] { return [...this.forderungenMap.values()]; }
  speichereForderung(f: Forderung): void { this.forderungenMap.set(f.id, f); }
  neueId(prefix: string): Id { this.zaehler += 1; return `${prefix}-${this.zaehler}`; }
}
