// frontend/src/services/papers.ts

export type Paper = {
  id: string;
  doi?: string | null;
  title: string;
  originalFilename?: string | null;
  authors: string[];
  abstract?: string | null;
  publishedYear?: number | null;
  useAsCitation: number;
  topics: string[];
};

export type PaperListResponse = {
  items: Paper[];
  total: number;
  limit: number;
  offset: number;
};

export class UploadRequestError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'UploadRequestError';
    this.status = status;
    this.code = code;
  }
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

export async function listPapers(params: {
  query?: string;
  author?: string;
  topic?: string;
  keywords?: string[];
  yearFrom?: number;
  yearTo?: number;
  limit?: number;
  offset?: number;
}): Promise<PaperListResponse> {
  const usp = new URLSearchParams();

  if (params.query) usp.set('query', params.query);
  if (params.author) usp.set('author', params.author);
  if (params.topic) usp.set('topic', params.topic);
  if (params.yearFrom != null) usp.set('year_from', String(params.yearFrom));
  if (params.yearTo != null) usp.set('year_to', String(params.yearTo));
  if (params.limit != null) usp.set('limit', String(params.limit));
  if (params.offset != null) usp.set('offset', String(params.offset));
  (params.keywords ?? []).forEach((k) => usp.append('keywords', k));

  const res = await fetch(`${API_BASE}/papers?${usp.toString()}`);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`listPapers failed: ${res.status} ${text}`);
  }

  // eslint rule: avoid returning Promise<any> from res.json()
  return (await res.json()) as PaperListResponse;
}

export async function getPaper(id: string): Promise<Paper> {
  const res = await fetch(`${API_BASE}/papers/${id}`);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`getPaper failed: ${res.status} ${text}`);
  }

  return (await res.json()) as Paper;
}

// Upload a document to create a draft paper record (backend will decide how to parse later)
export async function uploadPaper(file: File): Promise<Paper[]> {
  const form = new FormData();

  // Backend endpoint expects the multipart field name to be "file"
  form.append('file', file);

  const res = await fetch(`${API_BASE}/papers/upload`, {
    method: 'POST',
    body: form,
    // Do not set Content-Type manually; the browser will set the boundary automatically.
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    let code: string | undefined;
    let message = `uploadPaper failed: ${res.status}`;

    if (text) {
      try {
        const parsed = JSON.parse(text) as {
          detail?: { code?: string; message?: string } | string;
        };
        if (parsed && typeof parsed.detail === 'object' && parsed.detail !== null) {
          code = parsed.detail.code;
          message = parsed.detail.message ?? message;
        } else if (typeof parsed.detail === 'string') {
          message = parsed.detail;
        }
      } catch {
        message = `uploadPaper failed: ${res.status} ${text}`;
      }
    }

    throw new UploadRequestError(message, res.status, code);
  }

  return (await res.json()) as Paper[];
}

export async function deletePaper(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/papers/${id}`, {
    method: 'DELETE',
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`deletePaper failed: ${res.status} ${text}`);
  }
}
