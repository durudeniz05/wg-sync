import { describe, expect, test } from '@jest/globals';
import { Timestamp } from 'firebase/firestore';
import { ausFirestore, nachFirestore } from '../src/data/FirestoreRepository';
import { Putzaufgabe } from '../src/core/model';

describe('Umwandlung für Cloud Firestore (FirestoreRepository)', () => {
  const aufgabe: Putzaufgabe = {
    id: 'p-1', titel: 'Küche reinigen', intervallTage: 7, zustaendigId: 'm-1',
    faelligAm: new Date('2026-12-20T10:00:00Z'), erledigt: false, erledigtAm: undefined,
  };

  test('KT-12a: Date wird zu Timestamp, undefined-Felder werden entfernt', () => {
    const { id, ...ohneId } = aufgabe;
    const d = nachFirestore(ohneId);
    expect(d.faelligAm).toBeInstanceOf(Timestamp);
    expect('erledigtAm' in d).toBe(false);
    expect(d.titel).toBe('Küche reinigen');
  });

  test('KT-12b: Hin- und Rückweg ergibt dieselben Daten', () => {
    const { id, ...ohneId } = aufgabe;
    const zurueck = ausFirestore<Putzaufgabe>(id, nachFirestore(ohneId));
    expect(zurueck.id).toBe('p-1');
    expect(zurueck.faelligAm.toISOString()).toBe('2026-12-20T10:00:00.000Z');
    expect(zurueck.intervallTage).toBe(7);
  });
});
