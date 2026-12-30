import { readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const API_URL = process.env.PROOFCHAIN_URL ?? 'http://127.0.0.1:3000';
const TOKEN_FILE = path.join(os.homedir(), '.proofchain-token');

export async function saveToken(token) {
  // 0600: em Linux e macOS, só o próprio utilizador consegue ler o ficheiro.
  await writeFile(TOKEN_FILE, token, { mode: 0o600 });
}

async function readToken() {
  try {
    return await readFile(TOKEN_FILE, 'utf8');
  } catch {
    throw new Error('Sem sessão. Use primeiro o comando "entrar".');
  }
}

export async function request(route, { method = 'GET', headers = {}, body, auth = true } = {}) {
  if (auth) headers = { ...headers, Authorization: `Bearer ${await readToken()}` };

  let res;
  try {
    res = await fetch(`${API_URL}${route}`, { method, headers, body });
  } catch {
    throw new Error(`Não foi possível contactar a API em ${API_URL}.`);
  }

  const data = await res.json().catch(() => null);
  // O fetch não falha com 4xx nem 5xx, por isso é preciso ver o estado.
  if (!res.ok) throw new Error(data?.detail ?? `A API respondeu ${res.status}.`);
  return data;
}
