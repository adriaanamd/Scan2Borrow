import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bootPage,
  bootDocument,
  pageNameFromDocument,
  registerPage,
} from '../../scan2borrow-frontend-vanilla/app/bootstrap/page-registry.js';
import {
  clear,
  optionalElement,
  requiredElement,
  setText,
} from '../../scan2borrow-frontend-vanilla/app/core/utils/dom.js';

test('page name comes from the body marker', () => {
  const document = { body: { dataset: { appPage: 'student-dashboard' } } };
  assert.equal(pageNameFromDocument(document), 'student-dashboard');
});

test('registered page factory starts with the supplied context', async () => {
  let received;
  registerPage('test-page', (context) => ({
    start() {
      received = context;
      return 'started';
    },
  }));

  assert.equal(await bootPage('test-page', { value: 1 }), 'started');
  assert.deepEqual(received, { value: 1 });
});

test('document bootstrap creates and passes an injected context', async () => {
  let received;
  registerPage('context-page', (context) => ({
    start() {
      received = context;
    },
  }));
  const document = { body: { dataset: { appPage: 'context-page' } } };

  await bootDocument(document, (currentDocument) => ({
    document: currentDocument,
    marker: 'injected',
  }));

  assert.equal(received.document, document);
  assert.equal(received.marker, 'injected');
});

test('unknown page names fail clearly', async () => {
  await assert.rejects(() => bootPage('missing-page'), /Unknown frontend page/);
});

test('DOM helpers are bounded and text-safe', () => {
  const child = { textContent: '' };
  const root = {
    querySelector(selector) {
      return selector === '#child' ? child : null;
    },
  };

  assert.equal(requiredElement(root, '#child'), child);
  assert.equal(optionalElement(root, '#missing'), null);
  setText(child, '<safe>');
  assert.equal(child.textContent, '<safe>');
  clear({ children: [child], replaceChildren() { this.children = []; } });
});

test('requiredElement reports its missing selector', () => {
  assert.throws(() => requiredElement({ querySelector: () => null }, '#missing'), /#missing/);
});

test('role bootstrap entrypoints export boot', async () => {
  for (const name of ['auth-page', 'student-page', 'teacher-page', 'staff-page', 'guest-page']) {
    const entrypoint = await import('../../scan2borrow-frontend-vanilla/app/bootstrap/' + name + '.js');
    assert.equal(typeof entrypoint.boot, 'function', name);
  }
});
