import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../lib/env.js';
import { forbidden, unauthorized } from '../lib/errors.js';

const VALID_ROLES = new Set(['CONTRIBUTOR', 'AUDITOR']);

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(unauthorized('Token de autenticação em falta.'));
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    return next(unauthorized('Token de autenticação em falta.'));
  }

  try {
    const payload = jwt.verify(token, getJwtSecret());
    const id = Number(payload.sub);
    const role = payload.role;

    if (!Number.isInteger(id) || id <= 0 || !VALID_ROLES.has(role)) {
      return next(unauthorized('Token de autenticação inválido.'));
    }

    req.user = { id, role };
    return next();
  } catch (err) {
    if (err?.name === 'TokenExpiredError') {
      return next(unauthorized('A sessão expirou. Volte a iniciar sessão.'));
    }
    return next(unauthorized('Token de autenticação inválido.'));
  }
}

export function requireRole(...roles) {
  return function checkRole(req, _res, next) {
    if (!req.user) {
      return next(unauthorized('Sessão em falta ou inválida.'));
    }

    if (!roles.includes(req.user.role)) {
      return next(forbidden('O seu papel não permite executar esta ação.'));
    }

    return next();
  };
}
