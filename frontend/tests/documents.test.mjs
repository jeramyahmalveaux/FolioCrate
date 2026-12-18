import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

// Compile the real utilities without adding a test framework or changing Vite.
const source = await readFile(new URL('../src/utils/documents.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { getDocumentStats, searchDocuments, validateUpload, fileKind, formatFileSize } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const now = Date.parse('2026-11-12T12:00:00Z');
const file = (id, filename, daysAgo, size = 1024) => ({ id, originalFilename: filename, uploadedAt: new Date(now - daysAgo * 86400000).toISOString(), sizeBytes: size, contentType: 'application/pdf' });

test('summary includes every file and counts only the rolling seven-day window', () => {
  const documents = [file('1', 'old.pdf', 8), file('2', 'boundary.pdf', 7, 2048), file('3', 'new.pdf', 0), file('4', 'future.pdf', -1)];
  assert.deepEqual(getDocumentStats(documents, now), { total: 4, sizeBytes: 5120, recent: 2 });
  assert.deepEqual(getDocumentStats([], now), { total: 0, sizeBytes: 0, recent: 0 });
});

test('search is case-insensitive, newest first, and does not mutate API data', () => {
  const documents = [file('old', 'Project Brief.pdf', 9), file('other', 'receipt.pdf', 1), file('new', 'PROJECT plan.pdf', 0)];
  assert.deepEqual(searchDocuments(documents, ' project ').map(item => item.id), ['new', 'old']);
  assert.equal(documents[0].id, 'old');
  assert.deepEqual(searchDocuments(documents, 'missing'), []);
  assert.equal(searchDocuments(documents, '').length, 3);
});

test('upload validation matches backend types and 10 MB size limit', () => {
  for (const name of ['report.PDF', 'notes.doc', 'notes.docx', 'photo.JPG', 'photo.jpeg', 'photo.png']) {
    assert.equal(validateUpload({ name, size: 10 * 1024 * 1024 }), null);
  }
  assert.match(validateUpload({ name: 'sound.mp3', size: 10 }), /PDF/);
  assert.match(validateUpload({ name: 'big.pdf', size: 10 * 1024 * 1024 + 1 }), /too large/);
  assert.match(validateUpload({ name: 'empty.pdf', size: 0 }), /empty/);
});

test('only known image and PDF MIME types receive browser previews', () => {
  assert.equal(fileKind({ contentType: 'image/jpeg' }), 'image');
  assert.equal(fileKind({ contentType: 'application/pdf' }), 'pdf');
  assert.equal(fileKind({ contentType: 'application/msword' }), 'word');
  assert.equal(fileKind({ contentType: 'image/svg+xml' }), 'file');
  assert.equal(fileKind({ contentType: 'text/html' }), 'file');
  assert.equal(formatFileSize(0), '0 B');
  assert.equal(formatFileSize(1024), '1 KB');
});
