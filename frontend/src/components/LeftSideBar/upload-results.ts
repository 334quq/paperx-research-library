import { UploadRequestError } from '@/services/papers';

type UploadMessageInput = {
  uploadedCount: number;
  duplicateFiles: string[];
  errorMessages: string[];
};

export function isDuplicateUploadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;

  const candidate = error as UploadRequestError & {
    status?: number;
    code?: string;
  };

  return candidate.status === 409 && candidate.code === 'duplicate_upload';
}

export function formatUploadMessage({
  uploadedCount,
  duplicateFiles,
  errorMessages,
}: UploadMessageInput): string | null {
  const parts: string[] = [];

  if (uploadedCount > 0) {
    parts.push(`Uploaded ${uploadedCount} file(s) successfully.`);
  }

  if (duplicateFiles.length > 0) {
    parts.push(`Skipped duplicate file(s): ${duplicateFiles.join(', ')}.`);
  }

  parts.push(...errorMessages);

  return parts.length > 0 ? parts.join(' ') : null;
}
