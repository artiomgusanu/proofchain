import { readFile } from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { request, saveToken } from './api.js';

const HELP = `Uso: node client/src/cli.js <comando>

  entrar <email>                   inicia sessão
  listar                           mostra os documentos
  enviar <ficheiro> [nome]         envia um documento
  verificar <documento> [versão]   confirma se o ficheiro foi alterado`;

const commands = { entrar, listar, enviar, verificar };

async function askPassword() {
  // Em scripts e testes, a palavra-passe pode vir do ambiente.
  if (process.env.PROOFCHAIN_PASSWORD) return process.env.PROOFCHAIN_PASSWORD;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const password = await rl.question('Palavra-passe (fica visível): ');
  rl.close();
  return password;
}

async function entrar(email) {
  if (!email) throw new Error('Indique o email.');
  const { token, user } = await request('/api/auth/login', {
    method: 'POST',
    auth: false,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: await askPassword() }),
  });
  await saveToken(token);
  console.log(`Sessão iniciada: ${user.name} (${user.role})`);
}

async function listar() {
  const { documents } = await request('/api/documents');
  if (documents.length === 0) console.log('Sem documentos.');
  for (const { id, name, versions } of documents) {
    console.log(`${id}  ${name}`);
    for (const v of versions) console.log(`   v${v.number}  ${v.status}  ${v.fileName}`);
  }
}

async function enviar(filePath, name) {
  if (!filePath) throw new Error('Indique o ficheiro.');
  const fileName = path.basename(filePath);
  const body = new FormData();
  body.append('name', name ?? fileName);
  body.append('file', new Blob([await readFile(filePath)]), fileName);

  const document = await request('/api/documents', { method: 'POST', body });
  console.log(`Enviado com o número ${document.id}. O worker vai registá-lo na cadeia.`);
}

async function verificar(id, number = '1') {
  if (!id) throw new Error('Indique o número do documento.');
  const chainRoute = `/api/documents/${encodeURIComponent(id)}/chain`;
  const before = (await request(chainRoute)).events.length;
  await request(
    `/api/documents/${encodeURIComponent(id)}/versions/${encodeURIComponent(number)}/verifications`,
    { method: 'POST' },
  );
  console.log('Pedido aceite. À espera do worker...');

  // A API responde logo, por isso o resultado procura-se na cadeia, durante 30 segundos.
  for (let i = 0; i < 30; i++) {
    const { events, integrity } = await request(chainRoute);
    const result = events
      .slice(before)
      .find((e) => e.versionNumber === Number(number) && /VERIFIED|COMPROMISED/.test(e.type));

    if (result) {
      const intact = result.type === 'VERIFIED';
      console.log(intact ? 'Ficheiro: intacto' : 'Ficheiro: ALTERADO');
      console.log(
        integrity.valid ? 'Cadeia: válida' : `Cadeia: partida no elo ${integrity.brokenAt}`,
      );
      if (!intact || !integrity.valid) process.exitCode = 1;
      return;
    }
    await sleep(1000);
  }
  throw new Error('O worker não respondeu. O pedido continua na fila.');
}

const [name, ...args] = process.argv.slice(2);

if (!Object.hasOwn(commands, name ?? '')) {
  console.log(HELP);
  process.exitCode = name ? 1 : 0;
} else {
  try {
    await commands[name](...args);
  } catch (err) {
    console.error(`Erro: ${err.message}`);
    process.exitCode = 1;
  }
}
