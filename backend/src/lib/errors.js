export class AppError extends Error {
  constructor(status, title, detail, errors) {
    super(detail);
    this.name = 'AppError';
    this.status = status;
    this.title = title;
    this.detail = detail;
    if (errors) {
      this.errors = errors;
    }
  }
}

export function badRequest(detail, errors) {
  return new AppError(400, 'Pedido inválido', detail, errors);
}

export function unauthorized(detail = 'Sessão em falta ou inválida.') {
  return new AppError(401, 'Não autenticado', detail);
}

export function forbidden(detail = 'Não tem permissão para esta ação.') {
  return new AppError(403, 'Sem permissão', detail);
}

export function notFound(detail = 'Recurso não encontrado.') {
  return new AppError(404, 'Não encontrado', detail);
}

export function conflict(detail) {
  return new AppError(409, 'Conflito de estado', detail);
}

export function unprocessable(detail, errors) {
  return new AppError(422, 'Regra de negócio violada', detail, errors);
}
