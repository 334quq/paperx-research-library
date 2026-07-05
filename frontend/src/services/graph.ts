import type { LinkData, NodeData } from '@/types/graph';

export type GraphResponse = {
  nodes: NodeData[];
  links: LinkData[];
};

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

export async function getRefGraph(doiId: string | null | undefined): Promise<GraphResponse> {
  if (!doiId) throw new Error('NO_DOI');

  const res = await fetch(`${API_BASE}/graph/ref/${encodeURIComponent(doiId)}`);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`getRefGraph failed: ${res.status} ${text}`);
  }

  return (await res.json()) as GraphResponse;
}

export async function getTopicGraph(doiId: string | null | undefined): Promise<GraphResponse> {
  if (!doiId) throw new Error('NO_DOI');

  const res = await fetch(`${API_BASE}/graph/topics/${encodeURIComponent(doiId)}`);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`getTopicGraph failed: ${res.status} ${text}`);
  }

  return (await res.json()) as GraphResponse;
}
