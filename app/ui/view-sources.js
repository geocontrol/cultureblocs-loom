/* The sources editor: where a bead's or strand's information came from
 * (role `source`) or who or what passed it on (role `via`), one row each,
 * and what the strip would publish. com.cultureblocs.defs#source. Pure.
 *
 * The app it was written with (role `client`, lexicons 1.2.0) is not a row:
 * Loom sets itself as client on every save (envelope.js withLoomClient), so
 * a client entry shows as a line of text, and its index is never a fieldset. */
import { stripSource } from '../vendor/strip.js';
import { html } from './html.js';

export const SOURCE_TYPES = ['website', 'publication', 'pressRelease', 'mailingList', 'socialPost',
  'broadcast', 'dataset', 'record', 'organisation', 'person', 'firsthand', 'app'];
export const SOURCE_ROLES = ['source', 'via'];
const roleOf = (role) => (SOURCE_ROLES.includes(role) ? role : 'source');
export const isClient = (s) => s?.role === 'client';

/* A client entry, in words: Loom's own, or another app's that saving replaces. */
export function clientLine(source) {
  const name = source?.name || 'an app';
  return source?.name === 'Loom'
    ? 'Written with Loom: set by Loom on every save, and published.'
    : `Written with ${name}. Saving here replaces it with Loom.`;
}
const TEXT_FIELDS = ['type', 'name', 'uri', 'license', 'note', 'did'];
const trim = (v) => String(v ?? '').trim();

/* A row with nothing in it: a source just added, not yet filled in. Never saved. */
export const isBlankSource = (s) => !s || typeof s !== 'object'
  || !['type', 'name', 'uri', 'record', 'did', 'license', 'note', 'retrievedAt'].some((k) => s[k]);

/* What happens to this source when its record is published, in words. */
export function sourceHint(source) {
  if (isBlankSource(source)) return 'empty: not saved until you fill something in';
  const out = stripSource(source);
  if (!out) {
    if (source.type === 'person') return 'stays local: a person is named only by their DID';
    if (!['uri', 'record', 'did', 'name'].some((k) => source[k])) return 'stays local: needs a name, a link or a DID';
    return 'stays local: a bare name may be a private individual. Give it a type (mailingList, publication…) or a link';
  }
  const notes = [];
  if (source.did && !out.did) notes.push('the DID is not well-formed, so it stays local');
  if (source.record && !out.record) notes.push('the record is not a published at:// record, so it stays local');
  return notes.length ? `publishes, but ${notes.join('; ')}` : 'publishes as shown';
}

const dateOf = (iso) => (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : '');

export function sourcesView(sources) {
  return html`
    <div class="sources">
      ${(Array.isArray(sources) ? sources : []).map((s, i) => {
        s = s && typeof s === 'object' ? s : {};
        if (isClient(s)) return html`<p class="about client" data-client="${i}"><span class="label">client</span> ${clientLine(s)}</p>`;
        const recordUri = typeof s.record?.uri === 'string' ? s.record.uri : '';
        return html`
        <fieldset class="source" data-source="${i}">
          <div class="row">
            <label>role <select name="role">
              <option value="source" ${roleOf(s.role) === 'source' ? 'selected' : ''}>source: where it came from</option>
              <option value="via" ${s.role === 'via' ? 'selected' : ''}>via: who passed it on</option></select></label>
            <label>type <input name="type" list="source-types" value="${s.type || ''}"></label>
            <label>name <input name="name" maxlength="300" placeholder="the publication, list or account" value="${s.name || ''}"></label>
          </div>
          <div class="row">
            <label>link <input name="uri" type="url" placeholder="https://" value="${s.uri || ''}"></label>
            <label>licence <input name="license" maxlength="100" placeholder="CC-BY-4.0, or a link to the terms" value="${s.license || ''}"></label>
            <label>read on <input name="retrievedAt" type="date" value="${dateOf(s.retrievedAt)}"></label>
            <label>DID <input name="did" placeholder="did:plc:…" value="${s.did || ''}"></label>
          </div>
          <label>note <input name="note" maxlength="300" placeholder="anything a reader needs to weigh it" value="${s.note || ''}"></label>
          ${recordUri ? html`<p class="about"><span class="label">from the record</span> <code class="uri">${recordUri}</code></p>` : ''}
          <div class="row"><button type="button" data-action="remove-source">remove</button></div>
          <p class="hint" data-source-hint="${i}">${sourceHint(s)}</p>
        </fieldset>`;
      })}
      <datalist id="source-types">${SOURCE_TYPES.map((t) => html`<option value="${t}">`)}</datalist>
      <button type="button" data-action="add-source">add a source</button>
    </div>`;
}

/* Read one source row's inputs back into a source. Keeps what the form does
 * not edit (a `record` strongRef, fields from newer lexicons), and the
 * time of `retrievedAt` when its date is unchanged. */
export function sourceFromFields(fields, previous = {}) {
  const prev = previous && typeof previous === 'object' ? previous : {};
  const source = {};
  for (const [k, v] of Object.entries(prev)) {
    if (!['role', 'retrievedAt', ...TEXT_FIELDS].includes(k)) source[k] = v;
  }
  source.role = roleOf(fields.role);
  for (const k of TEXT_FIELDS) if (trim(fields[k])) source[k] = trim(fields[k]);
  const day = trim(fields.retrievedAt);
  if (day) source.retrievedAt = dateOf(prev.retrievedAt) === day ? prev.retrievedAt : `${day}T00:00:00Z`;
  return source;
}

/* The body as saved: blank rows dropped, and no `sources` if none are left. */
export function withoutBlankSources(body) {
  if (!Array.isArray(body?.sources)) return body;
  const sources = body.sources.filter((s) => !isBlankSource(s));
  const { sources: _, ...rest } = body;
  return sources.length ? { ...rest, sources } : rest;
}
