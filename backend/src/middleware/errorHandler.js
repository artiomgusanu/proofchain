import { ZodError } from 'zod';
import { AppError } from '../lib/errors.js';

function formatZodIssues(issues) {
  return issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}

export function notFoundHandler(_req, _res, next) {
  next(new AppError(404, 'Não encontrado', 'A rota pedida não existe.'));
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    const body = {
      status: err.status,
      title: err.title,
      detail: err.detail,
    };
    if (err.errors) {
      body.errors = err.errors;
    }
    return res.status(err.status).json(body);
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      status: 400,
      title: 'Pedido inválido',
      detail: 'Os dados enviados têm formato inválido.',
      errors: formatZodIssues(err.issues),
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      status: 400,
      title: 'JSON inválido',
      detail: 'O corpo do pedido não contém JSON válido.',
    });
  }

  if (err?.code === 'P2002') {
    return res.status(409).json({
      status: 409,
      title: 'Conflito de dados',
      detail: 'Já existe um registo com os mesmos dados únicos.',
    });
  }

  console.error('Erro inesperado na API:', err?.message || err);

  return res.status(500).json({
    status: 500,
    title: 'Erro interno',
    detail: 'Ocorreu um erro inesperado no servidor.',
  });
}
