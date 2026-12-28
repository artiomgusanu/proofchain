import { apiRequest } from './client.js';

export function fetchDocumentChain(documentId) {
  return apiRequest(`/api/documents/${encodeURIComponent(documentId)}/chain`);
}

export function submitVersionDecision(documentId, versionNumber, { decision, note }) {
  return apiRequest(
    `/api/documents/${encodeURIComponent(documentId)}/versions/${encodeURIComponent(versionNumber)}/decision`,
    {
      method: 'POST',
      body: { decision, note: note || undefined },
    },
  );
}

export function requestVersionVerification(documentId, versionNumber) {
  return apiRequest(
    `/api/documents/${encodeURIComponent(documentId)}/versions/${encodeURIComponent(versionNumber)}/verifications`,
    {
      method: 'POST',
    },
  );
}
