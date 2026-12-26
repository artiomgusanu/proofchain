// Verifica a mensagem de cada commit e impede commits diretos na main. Regras em CONTRIBUTING.md.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const TYPES = 'feat|fix|test|docs|refactor|style|build|ci|chore';
const FORMAT = new RegExp(`^(${TYPES})(\\([a-z]+\\))?: [^\\sA-ZÀ-Ý].*[^.\\s]$`);

const git = (...args) => {
  try {
    return execFileSync('git', args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
};

function fail(message) {
  console.error(`\nCommit recusado: ${message}\n`);
  process.exit(1);
}

const [subject] = readFileSync(process.argv[2], 'utf8').split(/\r?\n/);
const isFirstCommit = !git('rev-parse', '--verify', 'HEAD');
const isMerge = Boolean(git('rev-parse', '--verify', 'MERGE_HEAD'));

if (!isMerge && !subject.startsWith('Revert "')) {
  if (subject.length > 72)
    fail(`a primeira linha tem ${subject.length} caracteres. O máximo é 72.`);
  if (!FORMAT.test(subject)) {
    fail('use o formato "tipo(âmbito): descrição", por exemplo "feat(api): acrescenta rejeição".');
  }
}
if (!isFirstCommit && git('branch', '--show-current') === 'main') {
  fail('a main só recebe Pull Requests. Crie um branch: git switch -c feat/nome-da-tarefa');
}
