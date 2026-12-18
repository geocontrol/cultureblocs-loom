import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esc, html, raw } from '../ui/html.js';
import { publishHint, refFromFields, refsView } from '../ui/view-refs.js';
import { clientLine, isBlankSource, sourceFromFields, sourceHint, sourcesView, withoutBlankSources } from '../ui/view-sources.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { APP } from './helpers.mjs';

test('html escapes values but not nested html or raw()', () => {
  assert.equal(String(html`<p>${'<script>'}</p>`), '<p>&lt;script&gt;</p>');
  assert.equal(String(html`<p>${html`<b>${'&'}</b>`}${raw('<i>')}</p>`), '<p><b>&amp;</b><i></p>');
  assert.equal(esc(`"'`), '&quot;&#39;');
});

test('publishHint explains what the strip would withhold', () => {
  assert.match(publishHint({ type: 'person', role: 'mention', descriptor: { label: 'J' } }), /stays local/);
  assert.match(publishHint({ type: 'work', role: 'subject', descriptor: { label: 'Dog Days', creator: 'Jane' } }), /creator stays local/);
  assert.match(publishHint({ type: 'person', role: 'mention', descriptor: { label: 'Ballard' },
    externalIds: [{ scheme: 'wikidata', id: 'Q190379' }, { scheme: 'email', id: 'x@y' }] }), /1 id stays local/);
  assert.equal(publishHint({ type: 'work', role: 'subject', descriptor: { label: 'Crash' }, externalIds: [{ scheme: 'isbn', id: '1' }] }), 'publishes as shown');
});

test('refFromFields reads a row, parses ids, keeps the anchor', () => {
  const ref = refFromFields({ type: ' person ', role: 'mention', label: 'Ursula K. Le Guin', creator: '', date: '',
    did: '', externalIds: 'viaf: 96999624\nnot-an-id\nwikidata:Q181659' }, { index: { byteStart: 0, byteEnd: 6 } });
  assert.deepEqual(ref, { type: 'person', role: 'mention', descriptor: { label: 'Ursula K. Le Guin' },
    externalIds: [{ scheme: 'viaf', id: '96999624' }, { scheme: 'wikidata', id: 'Q181659' }], index: { byteStart: 0, byteEnd: 6 } });
  assert.match(String(refsView([ref], 'Ursula wrote')), /anchored to “Ursula”/);
});

test('refs render when an imported ref carries externalIds that are not a list', () => {
  assert.doesNotThrow(() => String(refsView([{ type: 'work', role: 'subject', descriptor: { label: 'X' }, externalIds: 'wikidata:Q1' }], 'X')));
  assert.doesNotThrow(() => String(refsView([{ type: 'work', role: 'subject', descriptor: { label: 'X' }, externalIds: [null, 7] }], 'X')));
  assert.doesNotThrow(() => String(refsView('not a list', 'X')));
});

test('the refs editor carries no inline styles or inline event handlers (the CSP forbids both)', () => {
  const out = String(refsView([{ type: 'work', role: 'subject', descriptor: { label: 'X' }, index: { byteStart: 0, byteEnd: 1 } }], 'X'));
  assert.doesNotMatch(out, /\sstyle=|\son[a-z]+=/);
});

test('index.html declares the content security policy', () => {
  const page = readFileSync(join(APP, 'index.html'), 'utf8');
  assert.match(page, /<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' blob: data:; style-src 'self'; script-src 'self'; connect-src \*; worker-src 'self'; manifest-src 'self'">/);
});

test('sourceHint says what the strip would withhold', () => {
  assert.match(sourceHint({ role: 'source' }), /empty/);
  assert.match(sourceHint({ role: 'via', type: 'person', name: 'Sam' }), /a person is named only by their DID/);
  assert.match(sourceHint({ role: 'via', name: 'Sam from work' }), /bare name/);
  assert.match(sourceHint({ role: 'via', type: 'person', name: 'Pat', did: 'not-a-did' }), /a person is named only/);
  assert.match(sourceHint({ role: 'source', type: 'website', uri: 'https://v.test', did: 'nope' }), /publishes, but the DID is not well-formed/);
  assert.match(sourceHint({ role: 'source', type: 'record', name: 'x', record: { uri: 'spine://local/1' } }), /not a published at:\/\/ record/);
  assert.equal(sourceHint({ role: 'via', type: 'mailingList', name: 'Gallery list' }), 'publishes as shown');
  assert.equal(sourceHint({ role: 'via', type: 'person', name: 'Alex', did: 'did:plc:alex' }), 'publishes as shown');
});

test('sourceFromFields reads a row, keeps the record and the time read when the date is unchanged', () => {
  const prev = { role: 'via', type: 'socialPost', record: { uri: 'at://did:plc:f/com.cultureblocs.bead/1', cid: 'bafy' },
    retrievedAt: '2026-12-10T18:30:00Z', futureField: 1 };
  const same = sourceFromFields({ role: 'via', type: ' socialPost ', name: ' A friend’s post ', retrievedAt: '2026-12-10' }, prev);
  assert.deepEqual(same, { record: prev.record, futureField: 1, role: 'via', type: 'socialPost', name: 'A friend’s post',
    retrievedAt: '2026-12-10T18:30:00Z' });
  assert.equal(sourceFromFields({ role: 'via', retrievedAt: '2026-12-11' }, prev).retrievedAt, '2026-12-11T00:00:00Z');
  assert.equal('retrievedAt' in sourceFromFields({ role: 'via', retrievedAt: '' }, prev), false);
  assert.equal(sourceFromFields({ role: 'rumour', name: 'x' }).role, 'source');
  assert.equal(sourceFromFields({ role: 'client', name: 'x' }).role, 'source', 'client is Loom\'s to set, never a row\'s');
  assert.equal('uri' in sourceFromFields({ role: 'source', uri: '   ' }), false);
});

test('blank sources are dropped on save, and an all-blank list goes', () => {
  assert.equal(isBlankSource({ role: 'via' }), true);
  assert.equal(isBlankSource({ role: 'via', note: 'x' }), false);
  assert.deepEqual(withoutBlankSources({ note: 'n', sources: [{ role: 'source' }, { role: 'via', name: 'List', type: 'mailingList' }] }),
    { note: 'n', sources: [{ role: 'via', name: 'List', type: 'mailingList' }] });
  assert.deepEqual(withoutBlankSources({ note: 'n', sources: [{ role: 'source' }] }), { note: 'n' });
  assert.deepEqual(withoutBlankSources({ note: 'n' }), { note: 'n' });
});

test('sourcesView shows each source, escapes it, and shows a record it came from', () => {
  const out = String(sourcesView([
    { role: 'via', type: 'mailingList', name: '<b>List</b>', retrievedAt: '2026-12-10T18:30:00Z' },
    { role: 'source', type: 'record', record: { uri: 'at://did:plc:f/com.cultureblocs.bead/1' } },
  ]));
  assert.equal((out.match(/<fieldset class="source"/g) || []).length, 2);
  assert.match(out, /&lt;b&gt;List&lt;\/b&gt;/);
  assert.doesNotMatch(out, /<b>List/);
  assert.match(out, /value="2026-12-10"/);
  assert.match(out, /<option value="via" selected>/);
  assert.match(out, /from the record<\/span> <code class="uri">at:\/\/did:plc:f/);
  assert.match(String(sourcesView(undefined)), /add a source/);
});

test('a client source (lexicons 1.2.0) is a read-only line, not a row, and the role list does not offer it', () => {
  const orbal = { role: 'client', type: 'app', name: 'Orbal', uri: 'https://orbal.example' };
  const out = String(sourcesView([orbal]));
  assert.doesNotMatch(out, /<fieldset class="source"/);
  assert.match(out, /Written with Orbal\. Saving here replaces it with Loom\./);
  assert.doesNotMatch(String(sourcesView([{ role: 'source', name: 'x' }])), /value="client"/);
  assert.match(clientLine({ role: 'client', name: 'Loom' }), /set by Loom on every save/);
  assert.equal(sourceHint(orbal), 'publishes as shown');
});
