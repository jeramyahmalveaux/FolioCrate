import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const compile = source => ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const dataUrl = source => `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const authUrl = dataUrl(compile(await readFile(new URL('../src/api/authApi.ts', import.meta.url), 'utf8')));
const auth = await import(authUrl);
const fileCode = compile(await readFile(new URL('../src/api/fileApi.ts', import.meta.url), 'utf8')).replace("'./authApi'", `'${authUrl}'`);
const files = await import(dataUrl(fileCode));
const csrf = { token: 'test-csrf', headerName: 'X-CSRF-TOKEN', parameterName: '_csrf' };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

test('login, registration, logout, upload, and delete preserve cookie and CSRF contracts', async t => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options = {}) => {
    requests.push({ url, options });
    if (url === '/api/auth/csrf') return json(csrf);
    return json({ email: 'test@example.test', userId: 'user', id: 'doc' });
  });
  await auth.loginUser('test@example.test', 'test-password');
  await auth.registerUser('test@example.test', 'test-password');
  await auth.logoutUser();
  await files.uploadDocument(new File(['PDF data'], 'test.pdf', { type: 'application/pdf' }));
  await files.deleteDocument('doc');
  const writes = requests.filter(request => request.options.method);
  assert.deepEqual(writes.map(request => [request.url, request.options.method]), [
    ['/api/auth/login', 'POST'], ['/api/auth/register', 'POST'], ['/api/auth/logout', 'POST'], ['/api/documents/upload', 'POST'], ['/api/documents/doc', 'DELETE'],
  ]);
  assert.equal(requests.filter(request => request.url === '/api/auth/csrf').length, 5);
  for (const request of requests) assert.equal(request.options.credentials, 'include');
  for (const request of writes) assert.equal(request.options.headers[csrf.headerName], csrf.token);
  const upload = writes.find(request => request.url.endsWith('/upload'));
  assert.equal(upload.options.body.get('file').name, 'test.pdf');
  assert.equal(upload.options.headers['Content-Type'], undefined, 'browser must supply multipart boundary');
});

test('preview uses authenticated download endpoint and forwards cancellation', async t => {
  const controller = new AbortController();
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, '/api/documents/a%2Fb/download');
    assert.equal(options.credentials, 'include');
    assert.equal(options.signal, controller.signal);
    return new Response('binary content');
  });
  assert.equal(await (await files.getDocumentBlob('a/b', controller.signal)).text(), 'binary content');
});

test('failed actions reject so the UI keeps the session or document and reports an error', async t => {
  t.mock.method(globalThis, 'fetch', async url => url === '/api/auth/csrf' ? json(csrf) : json({}, 403));
  await assert.rejects(auth.logoutUser(), /log out/);
  await assert.rejects(files.deleteDocument('doc'), /delete/);
  await assert.rejects(files.getDocuments(), /Authentication required/);
  await assert.rejects(files.getDocumentBlob('doc'), /download/);
});

test('session recovery treats 401 as signed out and preserves server errors', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => json({}, 401));
  assert.equal(await auth.getCurrentUser(), null);
  mock.mock.mockImplementation(async () => json({}, 500));
  await assert.rejects(auth.getCurrentUser(), /authentication/);
});
