# cultureblocs loom

*The frame that holds the threads while you work them. The beads are
already there — the loom is where they become cloth.*

Loom is a local-first app for the whole cultural-diary loop in one
interface: what the machines propose, what you mint, what you write,
what you publish. It is a client for the
[`com.cultureblocs.*` lexicons](https://www.cultureblocs.com/lexicons.html)
that needs no server of its own, and it turns
[the String](https://github.com/geocontrol/cultureblocs-string) — when
you run one — into a **personal sync server** in the sense
[Groundmist](https://groundmist.xyz/) describes.

**Status: Phase 1b — the desk.** Loom runs in the browser with no server
of its own: your String in a column, a bead or a strand written whole
beside it, and every change — new, edited, kept, deleted — sent to the
String when you press Send, until Phase 2 sync. The full argument, the review of the
String that motivated it, and the build order are in
**[LOOM.md](LOOM.md)** — start there.

## What it is

One page, one codebase:

    The desk   your String in a column; a whole bead or strand in the editor; Send
    Feeds      connectors, their last run, their proposals
    Vault      identities, connector credentials, devices
    Publish    what is public, what has drifted, what to send

One way in: a **bead, whole** — kind, time, note, tags, place, photos,
links, refs and sources in one form, saved once — or a **strand** that strings
beads together, built by ticking them in the String column. Any bead or
strand can be edited or deleted; its provenance never changes.
**Sources** say where a bead's or strand's information came from (a press
release, the venue's site) or who passed it on (a mailing list, a friend's
post). Each says, as you type, whether it will publish: a person publishes
only with their DID, and a bare name stays on your String. Every bead or
strand saved in Loom also names Loom as its `client` (lexicons 1.2.0): the
app it was written with. It publishes, and it replaces another app's client
entry (Auracles, say) when you edit that app's record here. Beads adopted
from a device are not stamped: Loom did not write them.

## Running it

    docker compose up -d          # http://localhost:8108

Open **settings**, point Loom at your String (`http://localhost:8100`) with its
token, **check**, then **import**. Write with **+ New bead** and **+ New strand**,
edit or delete anything from the String column; **send** takes every change to
the String, and a record changed on both sides is marked for you to choose.
**Sync automatically** (settings) does that on its own while a tab is open:
every few minutes it imports what the String's change feed says moved and
sends what changed here, and it can send a few seconds after each save.
Deletes always wait for a press of **send**. **Pull from the network** brings
home beads written straight to your account — the "I went" pages on
cultureblocs.com, Pocket — already marked public, so they can be edited and
republished in place (needs a String with `POST /import/pds`). Published
records carry a **public** mark in the String column.
**download backup** keeps a copy of everything in this browser. The String
needs cultureblocs-string with PATCH null-removal and DELETE If-Match.

Loom needs a **secure page**: browsers give the hashing it uses only to HTTPS
and `localhost`. On another machine, `http://<tailscale-ip>:8108` is neither
and Loom says so rather than starting. Use an SSH tunnel
(`ssh -N -L 8108:localhost:8108 -L 8100:localhost:8100 you@host`, then
`http://localhost:8108` with the String at `http://localhost:8100`) or serve
both over HTTPS (`tailscale serve`). Each address keeps its own copy of Loom's
data.

    node --test app/test/*.test.mjs        # the app's tests, no dependencies (Node ≥ 22.7)
    scripts/vendor-sdk.sh                  # refresh app/vendor/*.js from ../cultureblocs-string
    python3 scripts/sync_lexicons.py       # sync app/vendor/lexicons to the ref in lexicons.lock

`app/test/store.html` (served at `/test/store.html`) runs the storage
contract against the browser's real IndexedDB.

## Three decisions this repo is built on

1. **Canonical data is local.** IndexedDB, keyed by lexicon NSID,
   validated in the browser against the same schemas the String uses.
   Loom works completely with no server at all; ATProto sign-in exists
   to *publish* and to *sync*, not to function.
2. **Credentials sync across devices**, encrypted under a passphrase
   the sync server never sees — except for the host credentials a
   server-side connector must actually read, which are released in a
   deliberate, labelled step and sealed at rest. See LOOM.md §6.
3. **Proposals are not facts.** Connectors propose beads; only a person
   keeps them. The dotted rail is a stored `state`, not a guess.

## Relationship to the other repos

| Repo | What it is |
|---|---|
| [cultureblocs-string](https://github.com/geocontrol/cultureblocs-string) | the record store, lexicons, publisher, workers, and today's surfaces (timeline, Studio, Pocket, Easel) |
| **cultureblocs-loom** (this one) | the unified local-first client, and the PSS changes the String needs to serve it |

Nothing in the String is retired by this work. Loom is built alongside;
daily use decides the rest.

## Build order

Phase 0 lands entirely in `cultureblocs-string` (a client-side lexicon
validator, one canonical publish strip with cross-language fixtures,
HLC on the change feed, an explicit record `state`) and is worth having
even if Loom stops there. Phases 1–5 live here. Details in
[LOOM.md §10](LOOM.md#10--build-order).

## Prior art worth reading

- [groundmist.xyz](https://groundmist.xyz/) — grjte on ATProto as a
  [distribution](https://whtwnd.com/grjte.sh/3lndb5weupc2r),
  [legibility](https://whtwnd.com/grjte.sh/3lndyhyvqdc2w) and
  [interoperability](https://whtwnd.com/grjte.sh/3lne2va62nc2y) layer
  for local-first software.
- [Local-first software](https://www.inkandswitch.com/local-first/) —
  Ink & Switch, the seven ideals.
