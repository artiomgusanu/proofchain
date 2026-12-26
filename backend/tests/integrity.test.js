import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GENESIS_HASH, hashEvent, verifyChain } from '@proofchain/integrity';

const ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';

const EXPECTED_HASH = '683000b44a95836334023aa64164826dcf64f0240f37faf93232c4b9c5cde7f9';

function buildChain() {
  const base = {
    documentId: 1,
    actorId: 1,
    versionNumber: 1,
    note: null,
  };

  const steps = [
    {
      type: 'REGISTERED',
      sha256: ABC,
      occurredAt: new Date('2026-12-26T21:00:00Z'),
    },
    {
      type: 'APPROVED',
      sha256: null,
      occurredAt: new Date('2026-12-26T21:05:00Z'),
    },
    {
      type: 'VERIFIED',
      sha256: ABC,
      occurredAt: new Date('2026-12-26T21:10:00Z'),
    },
  ];

  let prevHash = GENESIS_HASH;

  return steps.map((step, index) => {
    const event = {
      ...base,
      ...step,
      seq: index + 1,
      prevHash,
    };

    event.hash = hashEvent(event);
    prevHash = event.hash;

    return event;
  });
}

test('calcula o hash do exemplo documentado', () => {
  assert.equal(buildChain()[0].hash, EXPECTED_HASH);
});

test('aceita uma cadeia intacta', () => {
  assert.deepEqual(verifyChain(buildChain()), { valid: true });
});

test('aceita uma cadeia vazia', () => {
  assert.deepEqual(verifyChain([]), { valid: true });
});

test('deteta alteração em cada um dos nove campos', () => {
  const mutations = [
    [
      'documentId',
      (e) => {
        e.documentId = 99;
      },
    ],
    [
      'seq',
      (e) => {
        e.seq = 99;
      },
    ],
    [
      'type',
      (e) => {
        e.type = 'REJECTED';
      },
    ],
    [
      'actorId',
      (e) => {
        e.actorId = 99;
      },
    ],
    [
      'versionNumber',
      (e) => {
        e.versionNumber = 99;
      },
    ],
    [
      'sha256',
      (e) => {
        e.sha256 = 'alterado';
      },
    ],
    [
      'note',
      (e) => {
        e.note = 'Nota alterada';
      },
    ],
    [
      'occurredAt',
      (e) => {
        e.occurredAt = new Date('2026-12-27T21:00:00Z');
      },
    ],
    [
      'prevHash',
      (e) => {
        e.prevHash = 'f'.repeat(64);
      },
    ],
  ];

  for (const [field, mutate] of mutations) {
    const events = buildChain();
    mutate(events[0]);

    const result = verifyChain(events);

    assert.equal(result.valid, false, `${field} devia ser detetado`);
    assert.equal(result.brokenAt, 1, `${field}: elo incorreto`);
  }
});

test('deteta alteração do hash guardado', () => {
  const events = buildChain();
  events[1].hash = 'f'.repeat(64);

  const result = verifyChain(events);

  assert.equal(result.valid, false);
  assert.equal(result.brokenAt, 2);
});

test('deteta elo intermédio em falta', () => {
  const events = buildChain();
  events.splice(1, 1);

  const result = verifyChain(events);

  assert.equal(result.valid, false);
  assert.equal(result.brokenAt, 2);
});

test('deteta dois acontecimentos trocados de ordem', () => {
  const events = buildChain();
  [events[1].seq, events[2].seq] = [events[2].seq, events[1].seq];

  const result = verifyChain(events);

  assert.equal(result.valid, false);
  assert.equal(result.brokenAt, 2);
});

test('aceita acontecimentos lidos fora de ordem', () => {
  assert.deepEqual(verifyChain(buildChain().reverse()), { valid: true });
});

test('deteta alteração do encadeamento entre dois elos', () => {
  const events = buildChain();
  events[1].prevHash = GENESIS_HASH;

  const result = verifyChain(events);

  assert.equal(result.valid, false);
  assert.equal(result.brokenAt, 2);
});
