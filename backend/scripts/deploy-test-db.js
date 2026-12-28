import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import dotenv from 'dotenv';

const backendDir = path.join(import.meta.dirname, '..');
dotenv.config({ path: path.join(backendDir, '..', '.env'), quiet: true });

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl) {
  console.error('A variável TEST_DATABASE_URL não está definida no .env.');
  process.exit(1);
}

const parsedUrl = new URL(testDatabaseUrl);
const dbName = parsedUrl.pathname.replace(/^\//, '');

if (!dbName.toLowerCase().includes('test')) {
  console.error(
    `Recusado aplicar migrações de teste numa base de dados sem "test" no nome (${dbName}).`,
  );
  process.exit(1);
}

const require = createRequire(import.meta.url);
const prismaCli = require.resolve('prisma/build/index.js');

execFileSync(process.execPath, [prismaCli, 'migrate', 'deploy'], {
  cwd: backendDir,
  stdio: 'inherit',
  env: {
    ...process.env,
    DATABASE_URL: testDatabaseUrl,
  },
});
