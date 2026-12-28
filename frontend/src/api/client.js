const TOKEN_KEY = 'proofchain_token';
const unauthorizedListeners = new Set();

export class ApiError extends Error {
  constructor(status, title, detail, errors = []) {
    super(detail || title || 'Erro ao comunicar com a API.');
    this.name = 'ApiError';
    this.status = status;
    this.title = title || 'Erro';
    this.detail = detail || 'Ocorreu um erro ao processar o pedido.';
    this.errors = errors;
  }
}

export function getAuthToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Ignora falhas de armazenamento em ambientes restritos.
  }
}

export function clearAuthToken() {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignora falhas de armazenamento em ambientes restritos.
  }
}

export function onUnauthorized(listener) {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function notifyUnauthorized(detail) {
  clearAuthToken();
  for (const listener of unauthorizedListeners) {
    listener(detail);
  }
}

export async function apiRequest(path, { method = 'GET', body, headers = {}, auth = true } = {}) {
  const requestHeaders = { ...headers };
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  if (body !== undefined && !isFormData && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getAuthToken();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(path, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Sem ligação', 'Não foi possível contactar o servidor. Tente novamente.');
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const error = new ApiError(
      payload?.status ?? response.status,
      payload?.title ?? 'Erro no pedido',
      payload?.detail ?? 'O pedido não pôde ser concluído.',
      payload?.errors ?? [],
    );

    if (response.status === 401 && auth) {
      notifyUnauthorized(error.detail);
    }

    throw error;
  }

  return payload;
}
