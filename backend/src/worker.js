import { setTimeout as sleep } from 'node:timers/promises';
import { assertRequiredEnv } from './lib/env.js';
import { prisma } from './lib/prisma.js';
import { registerPendingVersions } from './modules/registration/registration.service.js';

assertRequiredEnv();
console.log('Worker ligado.');

while (true) {
  try {
    await registerPendingVersions(prisma);
  } catch (err) {
    // Se a base de dados falhar, tenta outra vez na volta seguinte.
    console.error(`Erro no worker: ${err.message}`);
  }
  await sleep(2000);
}
