import {
  Anteil, Ausgabe, Einkaufsartikel, Erinnerung, Forderung, formatEuro, Id, Mitglied,
  Putzaufgabe, WgSyncFehler,
} from './model';
import { WgRepository } from './repository';

const TAG_MS = 24 * 60 * 60 * 1000;
export const MIN_MITGLIEDER = 2;
export const MAX_MITGLIEDER = 8;
export const MAX_BETRAG_CENT = 1_000_000; // 10.000,00 EUR
export const ZAHLUNGS_ERINNERUNG_NACH_TAGEN = 3;

const addTage = (d: Date, tage: number): Date => new Date(d.getTime() + tage * TAG_MS);

// ---------------------------------------------------------------------------
// FA-01 / FA-02: WG einrichten und Profil auswählen (UC-01, UC-06)
// ---------------------------------------------------------------------------
export class ProfilService {
  constructor(private repo: WgRepository) {}

  wgEinrichten(name: string): void {
    const n = name.trim();
    if (!n) throw new WgSyncFehler('WG_NAME_LEER', 'Der WG-Name darf nicht leer sein.');
    const wg = this.repo.ladeWg();
    this.repo.speichereWg({ ...wg, name: n });
  }

  profilAnlegen(name: string): Mitglied {
    const n = name.trim();
    const wg = this.repo.ladeWg();
    if (!n) throw new WgSyncFehler('NAME_LEER', 'Der Name darf nicht leer sein.');
    if (wg.mitglieder.some(m => m.name.toLowerCase() === n.toLowerCase()))
      throw new WgSyncFehler('NAME_DOPPELT', 'Dieser Name existiert bereits.');
    if (wg.mitglieder.length >= MAX_MITGLIEDER)
      throw new WgSyncFehler('ZU_VIELE_MITGLIEDER', `Maximal ${MAX_MITGLIEDER} Profile.`);
    const m: Mitglied = { id: this.repo.neueId('m'), name: n, reihenfolge: wg.mitglieder.length };
    this.repo.speichereWg({ ...wg, mitglieder: [...wg.mitglieder, m] });
    return m;
  }

  /**
   * UC-06: WG mit allen Profilen in einem Schritt einrichten.
   * Regel (MS2-Feedback): mindestens 2, höchstens 8 Profile; Namen nicht leer und eindeutig.
   * Bei einem Fehler wird nichts gespeichert.
   */
  wgMitProfilenEinrichten(wgName: string, namen: string[]): Mitglied[] {
    const n = wgName.trim();
    if (!n) throw new WgSyncFehler('WG_NAME_LEER', 'Der WG-Name darf nicht leer sein.');
    if (this.repo.ladeWg().mitglieder.length > 0)
      throw new WgSyncFehler('WG_BEREITS_EINGERICHTET', 'Die WG ist bereits eingerichtet.');
    const bereinigt = namen.map(x => x.trim()).filter(x => x.length > 0);
    if (bereinigt.length < MIN_MITGLIEDER)
      throw new WgSyncFehler('ZU_WENIGE_MITGLIEDER', `Mindestens ${MIN_MITGLIEDER} Profile anlegen.`);
    if (bereinigt.length > MAX_MITGLIEDER)
      throw new WgSyncFehler('ZU_VIELE_MITGLIEDER', `Maximal ${MAX_MITGLIEDER} Profile.`);
    const klein = bereinigt.map(x => x.toLowerCase());
    if (new Set(klein).size !== klein.length)
      throw new WgSyncFehler('NAME_DOPPELT', 'Jeder Name darf nur einmal vorkommen.');
    this.wgEinrichten(n);
    return bereinigt.map(x => this.profilAnlegen(x));
  }

  profilAuswaehlen(mitgliedId: Id): Mitglied {
    const m = this.repo.ladeWg().mitglieder.find(x => x.id === mitgliedId);
    if (!m) throw new WgSyncFehler('PROFIL_UNBEKANNT', 'Profil nicht gefunden.');
    return m;
  }
}

// ---------------------------------------------------------------------------
// FA-03 / FA-04: Putzplan mit Rotation (UC-02)
// ---------------------------------------------------------------------------
export class PutzplanService {
  constructor(private repo: WgRepository) {}

  aufgabeAnlegen(titel: string, intervallTage: number, ersteZustaendigId: Id, faelligAm: Date): Putzaufgabe {
    if (!titel.trim()) throw new WgSyncFehler('TITEL_LEER', 'Titel fehlt.');
    if (!Number.isInteger(intervallTage) || intervallTage < 1 || intervallTage > 30)
      throw new WgSyncFehler('INTERVALL_UNGUELTIG', 'Intervall muss 1–30 Tage sein.');
    const a: Putzaufgabe = {
      id: this.repo.neueId('p'), titel: titel.trim(), intervallTage,
      zustaendigId: ersteZustaendigId, faelligAm, erledigt: false,
    };
    this.repo.speicherePutzaufgabe(a);
    return a;
  }

  /** Rotationsregel: nächstes Mitglied in fester Reihenfolge, nach dem letzten wieder das erste. */
  naechsterZustaendiger(aktuellId: Id): Mitglied {
    const sortiert = [...this.repo.ladeWg().mitglieder].sort((a, b) => a.reihenfolge - b.reihenfolge);
    const i = sortiert.findIndex(m => m.id === aktuellId);
    if (i < 0) throw new WgSyncFehler('PROFIL_UNBEKANNT', 'Profil nicht gefunden.');
    return sortiert[(i + 1) % sortiert.length];
  }

  /**
   * Markiert eine Aufgabe als erledigt und erzeugt die nächste Instanz für das
   * nächste Mitglied. Fälligkeit der Folgeaufgabe = alte Fälligkeit + Intervall.
   */
  erledigen(aufgabeId: Id, mitgliedId: Id, jetzt: Date): Putzaufgabe {
    const a = this.repo.putzaufgaben().find(x => x.id === aufgabeId);
    if (!a) throw new WgSyncFehler('AUFGABE_UNBEKANNT', 'Aufgabe nicht gefunden.');
    if (a.erledigt) throw new WgSyncFehler('BEREITS_ERLEDIGT', 'Aufgabe ist bereits erledigt.');
    if (a.zustaendigId !== mitgliedId)
      throw new WgSyncFehler('NICHT_ZUSTAENDIG', 'Nur das zuständige Mitglied kann abhaken.');
    this.repo.speicherePutzaufgabe({ ...a, erledigt: true, erledigtAm: jetzt });
    const naechste: Putzaufgabe = {
      id: this.repo.neueId('p'), titel: a.titel, intervallTage: a.intervallTage,
      zustaendigId: this.naechsterZustaendiger(a.zustaendigId).id,
      faelligAm: addTage(a.faelligAm, a.intervallTage), erledigt: false,
    };
    this.repo.speicherePutzaufgabe(naechste);
    return naechste;
  }

  offeneAufgabenVon(mitgliedId: Id): Putzaufgabe[] {
    return this.repo.putzaufgaben().filter(a => !a.erledigt && a.zustaendigId === mitgliedId);
  }
}

// ---------------------------------------------------------------------------
// FA-05: Gemeinsame Einkaufsliste (UC-03)
// ---------------------------------------------------------------------------
export class EinkaufslisteService {
  constructor(private repo: WgRepository) {}

  private pruefe(name: string, menge: number): void {
    if (!name.trim()) throw new WgSyncFehler('NAME_LEER', 'Artikelname darf nicht leer sein.');
    if (!Number.isInteger(menge) || menge < 1 || menge > 99)
      throw new WgSyncFehler('MENGE_UNGUELTIG', 'Menge muss zwischen 1 und 99 liegen.');
  }

  hinzufuegen(name: string, menge: number, vonId: Id): Einkaufsartikel {
    this.pruefe(name, menge);
    const a: Einkaufsartikel = { id: this.repo.neueId('e'), name: name.trim(), menge, gekauft: false, hinzugefuegtVon: vonId };
    this.repo.speichereArtikel(a);
    return a;
  }

  aendern(artikelId: Id, name: string, menge: number): Einkaufsartikel {
    const a = this.finde(artikelId);
    this.pruefe(name, menge);
    const neu = { ...a, name: name.trim(), menge };
    this.repo.speichereArtikel(neu);
    return neu;
  }

  /** Abhaken ändert nur den Status – es wird bewusst KEINE Ausgabe erzeugt. */
  abhaken(artikelId: Id): Einkaufsartikel {
    const neu = { ...this.finde(artikelId), gekauft: true };
    this.repo.speichereArtikel(neu);
    return neu;
  }

  offeneArtikel(): Einkaufsartikel[] { return this.repo.artikel().filter(a => !a.gekauft); }

  private finde(id: Id): Einkaufsartikel {
    const a = this.repo.artikel().find(x => x.id === id);
    if (!a) throw new WgSyncFehler('ARTIKEL_UNBEKANNT', 'Artikel nicht gefunden.');
    return a;
  }
}

// ---------------------------------------------------------------------------
// FA-06 – FA-08: Ausgaben, Kostenaufteilung, Salden, Zahlungen (UC-04, UC-05)
// ---------------------------------------------------------------------------
export class FinanzService {
  constructor(private repo: WgRepository) {}

  /**
   * Rundungsregel: Betrag / Anzahl Beteiligte, abgerundet auf ganze Cent.
   * Restcents erhält zuerst die zahlende Person (falls beteiligt), sonst die
   * Beteiligten in Rotationsreihenfolge. Summe der Anteile = Gesamtbetrag.
   */
  kostenAufteilen(betragCent: number, zahlerId: Id, beteiligteIds: Id[]): Anteil[] {
    const reihenfolge = new Map(this.repo.ladeWg().mitglieder.map(m => [m.id, m.reihenfolge]));
    const ids = [...new Set(beteiligteIds)].sort((a, b) => (reihenfolge.get(a) ?? 0) - (reihenfolge.get(b) ?? 0));
    const basis = Math.floor(betragCent / ids.length);
    let rest = betragCent - basis * ids.length;
    const anteile = ids.map(id => ({ mitgliedId: id, betragCent: basis }));
    const empfaenger = ids.includes(zahlerId) ? [zahlerId, ...ids.filter(i => i !== zahlerId)] : ids;
    for (const id of empfaenger) {
      if (rest === 0) break;
      anteile.find(a => a.mitgliedId === id)!.betragCent += 1;
      rest -= 1;
    }
    return anteile;
  }

  ausgabeErfassen(beschreibung: string, betragCent: number, zahlerId: Id, beteiligteIds: Id[], datum: Date): Ausgabe {
    const mitglieder = new Set(this.repo.ladeWg().mitglieder.map(m => m.id));
    if (!Number.isInteger(betragCent) || betragCent <= 0 || betragCent > MAX_BETRAG_CENT)
      throw new WgSyncFehler('BETRAG_UNGUELTIG', 'Betrag muss zwischen 0,01 und 10.000,00 EUR liegen.');
    if (!mitglieder.has(zahlerId)) throw new WgSyncFehler('PROFIL_UNBEKANNT', 'Zahlende Person unbekannt.');
    if (beteiligteIds.length === 0) throw new WgSyncFehler('KEINE_BETEILIGTEN', 'Mindestens eine beteiligte Person wählen.');
    if (beteiligteIds.some(id => !mitglieder.has(id))) throw new WgSyncFehler('PROFIL_UNBEKANNT', 'Beteiligte Person unbekannt.');

    const ausgabe: Ausgabe = {
      id: this.repo.neueId('a'), beschreibung: beschreibung.trim() || 'Ausgabe',
      betragCent, zahlerId, beteiligteIds: [...new Set(beteiligteIds)], datum,
    };
    this.repo.speichereAusgabe(ausgabe);
    for (const anteil of this.kostenAufteilen(betragCent, zahlerId, ausgabe.beteiligteIds)) {
      if (anteil.mitgliedId === zahlerId) continue;
      this.repo.speichereForderung({
        id: this.repo.neueId('f'), ausgabeId: ausgabe.id, schuldnerId: anteil.mitgliedId,
        glaeubigerId: zahlerId, betragCent: anteil.betragCent, erstelltAm: datum, beglichen: false,
      });
    }
    return ausgabe;
  }

  offeneForderungen(mitgliedId?: Id): Forderung[] {
    return this.repo.forderungen().filter(f => !f.beglichen && (!mitgliedId || f.schuldnerId === mitgliedId));
  }

  /** Saldo je Mitglied in Cent: positiv = bekommt Geld, negativ = schuldet Geld. */
  salden(): Map<Id, number> {
    const s = new Map<Id, number>(this.repo.ladeWg().mitglieder.map(m => [m.id, 0]));
    for (const f of this.offeneForderungen()) {
      s.set(f.glaeubigerId, (s.get(f.glaeubigerId) ?? 0) + f.betragCent);
      s.set(f.schuldnerId, (s.get(f.schuldnerId) ?? 0) - f.betragCent);
    }
    return s;
  }

  zahlungErledigen(forderungId: Id, durchId: Id, jetzt: Date): Forderung {
    const f = this.repo.forderungen().find(x => x.id === forderungId);
    if (!f) throw new WgSyncFehler('FORDERUNG_UNBEKANNT', 'Offener Betrag nicht gefunden.');
    if (f.beglichen) throw new WgSyncFehler('BEREITS_BEGLICHEN', 'Betrag ist bereits beglichen.');
    if (durchId !== f.schuldnerId && durchId !== f.glaeubigerId)
      throw new WgSyncFehler('NICHT_BERECHTIGT', 'Nur Schuldner oder Gläubiger können die Zahlung markieren.');
    const neu = { ...f, beglichen: true, beglichenAm: jetzt };
    this.repo.speichereForderung(neu);
    return neu;
  }
}

// ---------------------------------------------------------------------------
// FA-09: Monatsbudget (UC-07)
// ---------------------------------------------------------------------------
export interface BudgetUebersicht { budgetCent: number; ausgabenCent: number; restCent: number; ueberschritten: boolean; }

export class BudgetService {
  constructor(private repo: WgRepository) {}

  budgetFestlegen(betragCent: number): void {
    if (!Number.isInteger(betragCent) || betragCent < 0 || betragCent > MAX_BETRAG_CENT)
      throw new WgSyncFehler('BUDGET_UNGUELTIG', 'Budget muss zwischen 0 und 10.000,00 EUR liegen.');
    this.repo.speichereWg({ ...this.repo.ladeWg(), monatsbudgetCent: betragCent });
  }

  uebersicht(jahr: number, monat: number): BudgetUebersicht {
    const budgetCent = this.repo.ladeWg().monatsbudgetCent;
    const ausgabenCent = this.repo.ausgaben()
      .filter(a => a.datum.getFullYear() === jahr && a.datum.getMonth() + 1 === monat)
      .reduce((s, a) => s + a.betragCent, 0);
    return { budgetCent, ausgabenCent, restCent: budgetCent - ausgabenCent, ueberschritten: budgetCent > 0 && ausgabenCent > budgetCent };
  }
}

// ---------------------------------------------------------------------------
// FA-10: Erinnerungen (Regeln; Versand erfolgt über Push-Dienst)
// ---------------------------------------------------------------------------
export class ErinnerungsService {
  constructor(private repo: WgRepository) {}

  /** Regel 1: Putzdienst → Erinnerung am Vortag der Fälligkeit um 18:00 Uhr. */
  putzErinnerungen(): Erinnerung[] {
    return this.repo.putzaufgaben().filter(a => !a.erledigt).map(a => {
      const z = addTage(a.faelligAm, -1);
      z.setHours(18, 0, 0, 0);
      return { mitgliedId: a.zustaendigId, typ: 'PUTZDIENST' as const, zeitpunkt: z, text: `Morgen fällig: ${a.titel}` };
    });
  }

  /** Regel 2: offene Zahlung älter als 3 Tage → Erinnerung an den Schuldner. */
  zahlungsErinnerungen(jetzt: Date): Erinnerung[] {
    return this.repo.forderungen()
      .filter(f => !f.beglichen && jetzt.getTime() - f.erstelltAm.getTime() >= ZAHLUNGS_ERINNERUNG_NACH_TAGEN * TAG_MS)
      .map(f => ({ mitgliedId: f.schuldnerId, typ: 'OFFENE_ZAHLUNG' as const, zeitpunkt: jetzt, text: `Offener Betrag: ${formatEuro(f.betragCent)}` }));
  }
}
