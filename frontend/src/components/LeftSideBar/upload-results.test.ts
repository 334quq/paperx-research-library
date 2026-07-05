import { describe, expect, it } from 'vitest';

import { formatUploadMessage, isDuplicateUploadError } from './upload-results';

describe('upload-results', () => {
  it('formats partial success with duplicate file names', () => {
    expect(
      formatUploadMessage({
        uploadedCount: 1,
        duplicateFiles: ['same-name.pdf', 'copy.docx'],
        errorMessages: [],
      })
    ).toBe('Uploaded 1 file(s) successfully. Skipped duplicate file(s): same-name.pdf, copy.docx.');
  });

  it('recognises duplicate upload API errors', () => {
    const error = Object.assign(new Error('duplicate'), {
      status: 409,
      code: 'duplicate_upload',
    });

    expect(isDuplicateUploadError(error)).toBe(true);
    expect(isDuplicateUploadError(new Error('other failure'))).toBe(false);
  });
});
