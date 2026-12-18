import { getCsrfToken } from './authApi';

export interface DocumentSummary {
  id: string;
  originalFilename: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export async function getDocuments(): Promise<DocumentSummary[]> {
  const response = await fetch('/api/documents', {
    credentials: 'include',
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error('Authentication required. Please sign in again.');
  }

  if (!response.ok) {
    throw new Error('Failed to retrieve documents');
  }

  return response.json();
}

export async function uploadDocument(
  file: File
): Promise<DocumentSummary> {
  const csrf = await getCsrfToken();

  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/documents/upload', {
    method: 'POST',
    credentials: 'include',
    headers: {
      [csrf.headerName]: csrf.token,
    },
    body: formData,
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('Your session may have expired. Please sign in again before uploading.');
    }
    if (response.status === 413) {
      throw new Error('This file is too large. Please choose a file smaller than 10 MB.');
    }
    if (response.status === 415) {
      throw new Error('This file type is not supported. Choose a PDF, Word document, PNG, or JPEG.');
    }
    throw new Error('Failed to upload document');
  }

  return response.json();
}

export async function downloadDocument(
  document: DocumentSummary
): Promise<void> {
  const blob = await getDocumentBlob(document.id);
  const url = URL.createObjectURL(blob);

  const link = window.document.createElement('a');
  link.href = url;
  link.download = document.originalFilename;

  window.document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function getDocumentBlob(id: string, signal?: AbortSignal): Promise<Blob> {
  const response = await fetch(
    `/api/documents/${encodeURIComponent(id)}/download`,
    {
      method: 'GET',
      credentials: 'include',
      signal,
    }
  );

  if (!response.ok) {
    throw new Error('Failed to download document');
  }

  return response.blob();
}

export async function deleteDocument(id: string): Promise<void> {
  const csrf = await getCsrfToken();

  const response = await fetch(`/api/documents/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: {
      [csrf.headerName]: csrf.token,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to delete document');
  }
}
