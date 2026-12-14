// FirestoreRepository – verantwortlich: Nazlım Dinçer (NFA-02, NFA-03, NFA-06)
// Implementiert das Interface WgRepository mit Cloud Firestore.
//
// Idee: Die Kernlogik arbeitet synchron. Deshalb hält das Repository einen lokalen
// Zwischenspeicher, der über onSnapshot-Listener immer aktuell ist (Änderungen anderer
// Geräte kommen in ≤ 5 s an, NFA-02). Schreiben geht zuerst in den Zwischenspeicher
// (sofort sichtbar) und dann per setDoc nach Firestore. Ohne Internet puffert das
// Firebase-SDK die Schreibvorgänge und sendet sie, sobald wieder Verbindung besteht.
//
// Struktur in Firestore:
//   wgs/{wgId}                    → Name, Monatsbudget, Mitglieder (Liste)
//   wgs/{wgId}/putzaufgaben/{id}
//   wgs/{wgId}/artikel/{id}
//   wgs/{wgId}/ausgaben/{id}
//   wgs/{wgId}/forderungen/{id}
import { FirebaseOptions, getApps, initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import {
  collection, doc, DocumentData, Firestore, getFirestore, onSnapshot, setDoc, Timestamp, Unsubscribe,
} from 'firebase/firestore';
import { Ausgabe, Einkaufsartikel, Forderung, Id, Putzaufgabe, WG } from '../core/model';
import { WgRepository } from '../core/repository';

type Sammlung = 'putzaufgaben' | 'artikel' | 'ausgaben' | 'forderungen';
const SAMMLUNGEN: Sammlung[] = ['putzaufgaben', 'artikel', 'ausgaben', 'forderungen'];

/** Date → Timestamp und undefined-Felder entfernen (Firestore erlaubt kein undefined). */
export function nachFirestore(objekt: object): DocumentData {
  const daten: DocumentData = {};
  for (const [k, v] of Object.entries(objekt)) {
    if (v === undefined) continue;
    daten[k] = v instanceof Date ? Timestamp.fromDate(v) : v;
  }
  return daten;
}

/** Timestamp → Date */
export function ausFirestore<T>(id: string, daten: DocumentData): T {
  const ergebnis: DocumentData = { id };
  for (const [k, v] of Object.entries(daten)) ergebnis[k] = v instanceof Timestamp ? v.toDate() : v;
  return ergebnis as T;
}

export class FirestoreRepository implements WgRepository {
  private wg: WG;
  private daten: Record<Sammlung, Map<Id, any>> = {
    putzaufgaben: new Map(), artikel: new Map(), ausgaben: new Map(), forderungen: new Map(),
  };
  private beobachter = new Set<() => void>();
  private abmeldungen: Unsubscribe[] = [];
  /** Letzter Fehler beim Schreiben (z. B. von den Security Rules abgelehnt). */
  letzterFehler: string | null = null;

  private constructor(private db: Firestore, private wgId: string) {
    this.wg = { id: wgId, name: '', mitglieder: [], monatsbudgetCent: 0 };
  }

  /**
   * Meldet das Gerät anonym an, startet die Listener und wartet, bis alle Daten
   * einmal geladen sind. Wirft einen Fehler, wenn das nicht innerhalb von
   * `timeoutMs` gelingt (z. B. keine Internetverbindung beim ersten Start).
   */
  static async verbinden(config: FirebaseOptions, wgId: string, timeoutMs = 10000): Promise<FirestoreRepository> {
    const app = getApps().length ? getApps()[0] : initializeApp(config);
    await signInAnonymously(getAuth(app));
    const repo = new FirestoreRepository(getFirestore(app), wgId);
    await repo.listenerStarten(timeoutMs);
    return repo;
  }

  private listenerStarten(timeoutMs: number): Promise<void> {
    return new Promise((resolve, reject) => {
      let offen = 1 + SAMMLUNGEN.length; // WG-Dokument + 4 Sammlungen
      const geladen = new Set<string>();
      const erstesMal = (name: string) => {
        if (geladen.has(name)) return;
        geladen.add(name);
        offen -= 1;
        if (offen === 0) { clearTimeout(timer); resolve(); }
      };
      const timer = setTimeout(() => reject(new Error('Keine Verbindung zum Server.')), timeoutMs);

      this.abmeldungen.push(onSnapshot(doc(this.db, 'wgs', this.wgId), snap => {
        const d = snap.data();
        this.wg = d
          ? { id: this.wgId, name: d.name ?? '', mitglieder: d.mitglieder ?? [], monatsbudgetCent: d.monatsbudgetCent ?? 0 }
          : { id: this.wgId, name: '', mitglieder: [], monatsbudgetCent: 0 };
        erstesMal('wg');
        this.benachrichtigen();
      }, fehler => reject(fehler)));

      for (const s of SAMMLUNGEN) {
        this.abmeldungen.push(onSnapshot(collection(this.db, 'wgs', this.wgId, s), snap => {
          const neu = new Map<Id, any>();
          snap.forEach(d => neu.set(d.id, ausFirestore(d.id, d.data())));
          this.daten[s] = neu;
          erstesMal(s);
          this.benachrichtigen();
        }, fehler => reject(fehler)));
      }
    });
  }

  /** Wird bei jeder Änderung (auch von anderen Geräten) aufgerufen. Gibt eine Abmeldefunktion zurück. */
  beobachten(callback: () => void): () => void {
    this.beobachter.add(callback);
    return () => { this.beobachter.delete(callback); };
  }

  trennen(): void {
    this.abmeldungen.forEach(a => a());
    this.abmeldungen = [];
  }

  private benachrichtigen(): void {
    this.beobachter.forEach(b => b());
  }

  private schreiben(pfad: string[], objekt: object): void {
    setDoc(doc(this.db, 'wgs', this.wgId, ...pfad), nachFirestore(objekt))
      .then(() => { this.letzterFehler = null; })
      .catch(e => {
        this.letzterFehler = `Speichern fehlgeschlagen: ${e?.code ?? e}`;
        this.benachrichtigen();
      });
  }

  private speichern(s: Sammlung, objekt: { id: Id }): void {
    this.daten[s].set(objekt.id, objekt);
    const { id, ...ohneId } = objekt;
    this.schreiben([s, id], ohneId);
  }

  // ---- WgRepository ------------------------------------------------------
  ladeWg(): WG { return this.wg; }

  speichereWg(wg: WG): void {
    this.wg = { ...wg, id: this.wgId };
    setDoc(doc(this.db, 'wgs', this.wgId), nachFirestore({
      name: wg.name, monatsbudgetCent: wg.monatsbudgetCent, mitglieder: wg.mitglieder,
    })).catch(e => { this.letzterFehler = `Speichern fehlgeschlagen: ${e?.code ?? e}`; this.benachrichtigen(); });
  }

  putzaufgaben(): Putzaufgabe[] { return [...this.daten.putzaufgaben.values()]; }
  speicherePutzaufgabe(a: Putzaufgabe): void { this.speichern('putzaufgaben', a); }
  artikel(): Einkaufsartikel[] { return [...this.daten.artikel.values()]; }
  speichereArtikel(a: Einkaufsartikel): void { this.speichern('artikel', a); }
  ausgaben(): Ausgabe[] { return [...this.daten.ausgaben.values()]; }
  speichereAusgabe(a: Ausgabe): void { this.speichern('ausgaben', a); }
  forderungen(): Forderung[] { return [...this.daten.forderungen.values()]; }
  speichereForderung(f: Forderung): void { this.speichern('forderungen', f); }

  /** Weltweit eindeutige ID von Firestore (wichtig, weil mehrere Geräte gleichzeitig anlegen). */
  neueId(prefix: string): Id {
    return `${prefix}-${doc(collection(this.db, 'ids')).id}`;
  }
}
