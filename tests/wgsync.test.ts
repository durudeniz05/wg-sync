import { describe, expect, test } from '@jest/globals';
import { InMemoryRepository } from '../src/core/repository';
import {
  BudgetService, EinkaufslisteService, ErinnerungsService, FinanzService, ProfilService, PutzplanService,
} from '../src/core/services';

// Testdaten: WG mit drei Mitgliedern Anna (0), Ben (1), Can (2)
function setup() {
  const repo = new InMemoryRepository();
  const profil = new ProfilService(repo);
  profil.wgEinrichten('WG Topkapı');
  const anna = profil.profilAnlegen('Anna');
  const ben = profil.profilAnlegen('Ben');
  const can = profil.profilAnlegen('Can');
  return {
    repo, anna, ben, can, profil,
    putz: new PutzplanService(repo), einkauf: new EinkaufslisteService(repo),
    finanz: new FinanzService(repo), budget: new BudgetService(repo), erinnerung: new ErinnerungsService(repo),
  };
}
const d = (s: string) => new Date(s + 'T10:00:00');

describe('UC-06 WG und Profile einrichten', () => {
  test('KT-06a: Profile werden mit fortlaufender Reihenfolge angelegt', () => {
    const { repo } = setup();
    expect(repo.ladeWg().name).toBe('WG Topkapı');
    expect(repo.ladeWg().mitglieder.map(m => [m.name, m.reihenfolge])).toEqual([['Anna', 0], ['Ben', 1], ['Can', 2]]);
  });
  test('KT-06b: leerer oder doppelter Name wird abgelehnt', () => {
    const { profil } = setup();
    expect(() => profil.profilAnlegen('   ')).toThrow('Der Name darf nicht leer sein.');
    expect(() => profil.profilAnlegen('anna')).toThrow('Dieser Name existiert bereits.');
  });
});

describe('UC-06 WG mit mindestens 2 Profilen einrichten', () => {
  test('KT-06c: WG mit 2 Profilen wird angelegt (Grenzwert)', () => {
    const repo = new InMemoryRepository();
    const m = new ProfilService(repo).wgMitProfilenEinrichten('Test-WG', [' Ayşe ', 'Ben']);
    expect(m.map(x => [x.name, x.reihenfolge])).toEqual([['Ayşe', 0], ['Ben', 1]]);
    expect(repo.ladeWg().name).toBe('Test-WG');
  });
  test('KT-06d: weniger als 2 Profile werden abgelehnt, nichts gespeichert', () => {
    const repo = new InMemoryRepository();
    const p = new ProfilService(repo);
    expect(() => p.wgMitProfilenEinrichten('Test-WG', ['Ayşe'])).toThrow('Mindestens 2 Profile anlegen.');
    expect(() => p.wgMitProfilenEinrichten('Test-WG', ['Ayşe', '   '])).toThrow('Mindestens 2 Profile anlegen.');
    expect(repo.ladeWg().mitglieder).toHaveLength(0);
  });
  test('KT-06e: doppelte Namen, leerer WG-Name, 9 Profile und zweite Einrichtung werden abgelehnt', () => {
    const repo = new InMemoryRepository();
    const p = new ProfilService(repo);
    expect(() => p.wgMitProfilenEinrichten('Test-WG', ['Ben', 'ben'])).toThrow('Jeder Name darf nur einmal vorkommen.');
    expect(() => p.wgMitProfilenEinrichten('  ', ['A', 'B'])).toThrow('Der WG-Name darf nicht leer sein.');
    expect(() => p.wgMitProfilenEinrichten('Test-WG', ['1', '2', '3', '4', '5', '6', '7', '8', '9'])).toThrow('Maximal 8 Profile.');
    expect(repo.ladeWg().mitglieder).toHaveLength(0);
    p.wgMitProfilenEinrichten('Test-WG', ['A', 'B']);
    expect(() => p.wgMitProfilenEinrichten('Test-WG', ['C', 'D'])).toThrow('Die WG ist bereits eingerichtet.');
  });
});

describe('UC-01 Profil auswählen', () => {
  test('KT-01a: vorhandenes Profil wird zurückgegeben', () => {
    const { profil, ben } = setup();
    expect(profil.profilAuswaehlen(ben.id).name).toBe('Ben');
  });
  test('KT-01b: unbekanntes Profil führt zu Fehler', () => {
    const { profil } = setup();
    expect(() => profil.profilAuswaehlen('m-999')).toThrow('Profil nicht gefunden.');
  });
});

describe('UC-02 Putzaufgabe erledigen (Rotation)', () => {
  test('KT-02a: Rotation Anna → Ben → Can → Anna, Fälligkeit +7 Tage', () => {
    const { putz, anna, ben, can } = setup();
    const k1 = putz.aufgabeAnlegen('Küche reinigen', 7, anna.id, d('2026-11-23'));
    const k2 = putz.erledigen(k1.id, anna.id, d('2026-11-22'));
    expect(k2.zustaendigId).toBe(ben.id);
    expect(k2.faelligAm.toISOString()).toBe(d('2026-11-30').toISOString());
    const k3 = putz.erledigen(k2.id, ben.id, d('2026-11-30'));
    expect(k3.zustaendigId).toBe(can.id);
    const k4 = putz.erledigen(k3.id, can.id, d('2026-12-07'));
    expect(k4.zustaendigId).toBe(anna.id);
  });
  test('KT-02b: nicht zuständiges Mitglied kann nicht abhaken, Aufgabe bleibt offen', () => {
    const { putz, anna, ben } = setup();
    const a = putz.aufgabeAnlegen('Bad putzen', 7, anna.id, d('2026-11-23'));
    expect(() => putz.erledigen(a.id, ben.id, d('2026-11-22'))).toThrow('Nur das zuständige Mitglied kann abhaken.');
    expect(putz.offeneAufgabenVon(anna.id)).toHaveLength(1);
  });
  test('KT-02c: doppeltes Abhaken und ungültiges Intervall werden abgelehnt', () => {
    const { putz, anna } = setup();
    const a = putz.aufgabeAnlegen('Müll', 3, anna.id, d('2026-11-23'));
    putz.erledigen(a.id, anna.id, d('2026-11-23'));
    expect(() => putz.erledigen(a.id, anna.id, d('2026-11-23'))).toThrow('bereits erledigt');
    expect(() => putz.aufgabeAnlegen('Müll', 0, anna.id, d('2026-11-23'))).toThrow('Intervall');
  });
});

describe('UC-03 Einkaufsliste bearbeiten', () => {
  test('KT-03a: Artikel hinzufügen, ändern, abhaken', () => {
    const { einkauf, anna } = setup();
    const milch = einkauf.hinzufuegen('  Milch ', 2, anna.id);
    einkauf.hinzufuegen('Brot', 1, anna.id);
    expect(einkauf.aendern(milch.id, 'Milch', 3).menge).toBe(3);
    einkauf.abhaken(milch.id);
    expect(einkauf.offeneArtikel().map(a => a.name)).toEqual(['Brot']);
  });
  test('KT-03b: leerer Name und Menge 0 werden nicht gespeichert', () => {
    const { einkauf, anna, repo } = setup();
    expect(() => einkauf.hinzufuegen('', 1, anna.id)).toThrow('Artikelname darf nicht leer sein.');
    expect(() => einkauf.hinzufuegen('Eier', 0, anna.id)).toThrow('Menge');
    expect(repo.artikel()).toHaveLength(0);
  });
  test('KT-03c: Abhaken erzeugt keine Ausgabe', () => {
    const { einkauf, anna, repo } = setup();
    einkauf.abhaken(einkauf.hinzufuegen('Spülmittel', 1, anna.id).id);
    expect(repo.ausgaben()).toHaveLength(0);
  });
});

describe('UC-04 Gemeinsame Ausgabe eintragen', () => {
  test('KT-04a: 30,00 EUR für drei Personen → zwei Forderungen à 10,00 EUR', () => {
    const { finanz, anna, ben, can } = setup();
    finanz.ausgabeErfassen('Einkauf', 3000, anna.id, [anna.id, ben.id, can.id], d('2026-11-20'));
    const f = finanz.offeneForderungen();
    expect(f.map(x => [x.schuldnerId, x.glaeubigerId, x.betragCent])).toEqual([[ben.id, anna.id, 1000], [can.id, anna.id, 1000]]);
    expect(finanz.salden().get(anna.id)).toBe(2000);
  });
  test('KT-04b: Rundung 10,00 EUR / 3 → 3,34 (Zahler) + 3,33 + 3,33', () => {
    const { finanz, anna, ben, can } = setup();
    const anteile = finanz.kostenAufteilen(1000, anna.id, [anna.id, ben.id, can.id]);
    expect(anteile.map(a => a.betragCent)).toEqual([334, 333, 333]);
    expect(anteile.reduce((s, a) => s + a.betragCent, 0)).toBe(1000);
  });
  test('KT-04c: Zahler nicht beteiligt – Restcent geht an ersten Beteiligten', () => {
    const { finanz, anna, ben, can } = setup();
    expect(finanz.kostenAufteilen(1001, anna.id, [ben.id, can.id]).map(a => a.betragCent)).toEqual([501, 500]);
  });
  test('KT-04d: ungültige Beträge und fehlende Beteiligte werden abgelehnt', () => {
    const { finanz, anna, repo } = setup();
    expect(() => finanz.ausgabeErfassen('x', 0, anna.id, [anna.id], d('2026-11-20'))).toThrow('Betrag');
    expect(() => finanz.ausgabeErfassen('x', 1_000_001, anna.id, [anna.id], d('2026-11-20'))).toThrow('Betrag');
    expect(() => finanz.ausgabeErfassen('x', 12.5, anna.id, [anna.id], d('2026-11-20'))).toThrow('Betrag');
    expect(() => finanz.ausgabeErfassen('x', 500, anna.id, [], d('2026-11-20'))).toThrow('Mindestens eine');
    expect(repo.ausgaben()).toHaveLength(0);
  });
});

describe('UC-05 Offene Zahlung erledigen', () => {
  test('KT-05a: Schuldner markiert Zahlung, Saldo wird ausgeglichen', () => {
    const { finanz, anna, ben } = setup();
    finanz.ausgabeErfassen('Pizza', 2000, anna.id, [anna.id, ben.id], d('2026-11-20'));
    const [f] = finanz.offeneForderungen(ben.id);
    finanz.zahlungErledigen(f.id, ben.id, d('2026-11-21'));
    expect(finanz.offeneForderungen()).toHaveLength(0);
    expect(finanz.salden().get(ben.id)).toBe(0);
  });
  test('KT-05b: unbeteiligtes Mitglied darf nicht markieren', () => {
    const { finanz, anna, ben, can } = setup();
    finanz.ausgabeErfassen('Pizza', 2000, anna.id, [anna.id, ben.id], d('2026-11-20'));
    const [f] = finanz.offeneForderungen(ben.id);
    expect(() => finanz.zahlungErledigen(f.id, can.id, d('2026-11-21'))).toThrow('Nur Schuldner oder Gläubiger');
  });
  test('KT-05c: Erinnerung erst ab 3 Tagen offener Zahlung', () => {
    const { finanz, erinnerung, anna, ben } = setup();
    finanz.ausgabeErfassen('Strom', 6000, anna.id, [anna.id, ben.id], d('2026-11-20'));
    expect(erinnerung.zahlungsErinnerungen(d('2026-11-22'))).toHaveLength(0);
    const e = erinnerung.zahlungsErinnerungen(d('2026-11-23'));
    expect(e).toHaveLength(1);
    expect(e[0]).toMatchObject({ mitgliedId: ben.id, typ: 'OFFENE_ZAHLUNG', text: 'Offener Betrag: 30,00 EUR' });
  });
});

describe('UC-07 Monatsbudget festlegen', () => {
  test('KT-07a: Budgetübersicht zählt nur Ausgaben des Monats', () => {
    const { budget, finanz, anna, ben } = setup();
    budget.budgetFestlegen(30000);
    finanz.ausgabeErfassen('Einkauf', 12000, anna.id, [anna.id, ben.id], d('2026-11-05'));
    finanz.ausgabeErfassen('Einkauf', 5000, ben.id, [anna.id, ben.id], d('2026-10-30'));
    expect(budget.uebersicht(2026, 11)).toEqual({ budgetCent: 30000, ausgabenCent: 12000, restCent: 18000, ueberschritten: false });
  });
  test('KT-07b: Überschreitung wird erkannt, negatives Budget abgelehnt', () => {
    const { budget, finanz, anna, ben } = setup();
    budget.budgetFestlegen(10000);
    finanz.ausgabeErfassen('Möbel', 15000, anna.id, [anna.id, ben.id], d('2026-11-10'));
    expect(budget.uebersicht(2026, 11).ueberschritten).toBe(true);
    expect(() => budget.budgetFestlegen(-1)).toThrow('Budget');
  });
});

describe('FA-10 Erinnerungen Putzdienst', () => {
  test('KT-10a: Erinnerung am Vortag um 18:00 Uhr an zuständige Person', () => {
    const { putz, erinnerung, ben } = setup();
    putz.aufgabeAnlegen('Küche reinigen', 7, ben.id, d('2026-11-25'));
    const [e] = erinnerung.putzErinnerungen();
    expect(e.mitgliedId).toBe(ben.id);
    expect([e.zeitpunkt.getDate(), e.zeitpunkt.getHours(), e.zeitpunkt.getMinutes()]).toEqual([24, 18, 0]);
  });
});
