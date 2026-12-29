import { apiRequest } from './client.js';

export async function fetchDocuments() {
  const data = await apiRequest('/api/documents');
  return data.documents;
}

export function sendDocument(formData) {
  return apiRequest('/api/documents', { method: 'POST', body: formData });
}
