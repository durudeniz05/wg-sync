// WG-Sync – Domänenmodell (Kernlogik, unabhängig von UI und Firebase)
// Geldbeträge werden ausschließlich als ganze Cent (number, Integer) gespeichert (NFA-05).

export type Id = string;

export class WgSyncFehler extends Error {
  constructor(public readonly code: string, message: string) {
    super(message);
    this.name = 'WgSyncFehler';
  }
}

export interface Mitglied {
  id: Id;
  name: string;
  /** Position in der festen Rotationsreihenfolge (0, 1, 2, ...) */
  reihenfolge: number;
}

export interface WG {
  id: Id;
  name: string;
  mitglieder: Mitglied[];
  /** Monatsbudget in Cent; 0 = kein Budget festgelegt */
  monatsbudgetCent: number;
}

export interface Putzaufgabe {
  id: Id;
  titel: string;
  intervallTage: number;
  zustaendigId: Id;
  faelligAm: Date;
  erledigt: boolean;
  erledigtAm?: Date;
}

export interface Einkaufsartikel {
  id: Id;
  name: string;
  menge: number;
  gekauft: boolean;
  hinzugefuegtVon: Id;
}

export interface Ausgabe {
  id: Id;
  beschreibung: string;
  betragCent: number;
  zahlerId: Id;
  beteiligteIds: Id[];
  datum: Date;
}

export interface Anteil {
  mitgliedId: Id;
  betragCent: number;
}

export interface Forderung {
  id: Id;
  ausgabeId: Id;
  schuldnerId: Id;
  glaeubigerId: Id;
  betragCent: number;
  erstelltAm: Date;
  beglichen: boolean;
  beglichenAm?: Date;
}

export type ErinnerungsTyp = 'PUTZDIENST' | 'OFFENE_ZAHLUNG';

export interface Erinnerung {
  mitgliedId: Id;
  typ: ErinnerungsTyp;
  zeitpunkt: Date;
  text: string;
}

export const formatEuro = (cent: number): string =>
  (cent / 100).toFixed(2).replace('.', ',') + ' EUR';
