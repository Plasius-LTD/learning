# Junior Coder static project publishing contracts

## Purpose

Provide one infrastructure-neutral contract boundary for creating a private,
scanned snapshot, reviewing its exact digest, and representing an unlisted
public pointer. The package does not implement hosting.

## Lifecycle

`completed assessment → safe scan → immutable snapshot → adult exact-hash approval → publication → renewal, expiry or unpublish`

Snapshot validation requires:

- a current contract and scanner version;
- a supported web-project module and matching render kind;
- canonical SHA-256 source and snapshot digests;
- a source size from 1 to 8,000 characters;
- a deterministic score from 80 to 100;
- mandatory safety success;
- all eight named scanner checks; and
- one complete allow-listed render model.

Approval records the adult actor, exact snapshot identifier and digest,
statement version and timestamp. Publication records the immutable bindings,
random slug, HTTPS URL, state and expiry. Renewal and unpublish timestamps are
optional lifecycle evidence and may not change the snapshot binding.

## Exclusions

The package contains no HTTP routes, cookies, accounts, family relationships,
database client, cloud SDK, HTML renderer, analytics or search index. Those
belong to consuming applications and must fail closed independently.

## Record validation and delivery

A valid history can contain a withdrawn or expired pointer. Use
`validateStaticProjectPublicationRecord` for one record and
`validateStaticProjectPublicationEvidence` for the complete snapshot,
approval and publication. The latter checks each record before comparing
snapshot IDs, snapshot digests, approval IDs and timestamps. Equal event
times are valid when the host records several steps at once.

- Creation precedes or coincides with approval, which precedes or coincides
  with publication. Expiry must be strictly later than publication.
- A recorded renewal must be at or after publication and before the effective
  expiry. A withdrawal must be at or after the last renewal or publication.
- Only `unpublished` requires and permits `unpublishedAt`. A withdrawal marker
  may supersede expiry. Neither `published` nor `expired` carries that marker.

These checks never consult a clock. The original publication validator and
assertion still require the published state. Hosts also check the authoritative
clock, effective expiry, current withdrawal evidence and authorization before
serving. A structurally valid record may already be out of date.
