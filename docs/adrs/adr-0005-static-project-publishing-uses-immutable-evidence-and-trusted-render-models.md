# ADR 0005: Static project publishing uses immutable evidence and trusted render models

- Status: Accepted
- Date: 2026-08-09

## Context

Junior Coder web projects need an optional adult-approved public view without
turning learner code into an open hosting service. Publishing must not give an
agent, assessment adapter or learner source authority to create a public page.
The learning package must also remain independent of identity, HTTP, storage
and cloud-provider choices.

## Decision

The package defines three separate version-one records:

1. an immutable private snapshot with deterministic completion and scanner
   evidence plus an allow-listed safe render model;
2. an adult approval bound to the exact snapshot digest; and
3. an unlisted publication pointer with an HTTPS random slug and explicit
   lifecycle timestamps.

The public render union contains only bounded fictional values for Adventure
Mission Planner, Creature Care Dashboard and Robot Mission Control. Raw source
is represented by its digest and character count, never by executable public
content. Consumers must render the safe model with trusted code.

## Consequences

- An assessment or agent still cannot publish.
- Adult approval cannot silently follow a later private draft.
- Hosting adapters can change origin without changing the immutable snapshot.
- Expiry, renewal and unpublish change the publication pointer, not source.
- Identity linkage, persistence, HTTP headers and rendering remain adapter
  responsibilities outside `@plasius/learning`.

## Rollback

Consumers can stop creating or serving publications while retaining immutable
snapshot and approval evidence. Existing package exports remain additive.

## Clarification for learning #56

The version-one record validator accepts terminal history. The evidence
validator compares three structurally valid records without recomputing
digests or treating a match as authorization. The existing published-only
entry points retain their narrower purpose. The public render model is
closed at every level, including nested mission objects. Private adapter
metadata remains outside that model.

Feature #1707 and Story #1719 inherit `learning.junior-coder.web-project-hosting.enabled`.
The consuming service evaluates that remote control and the existing
capabilities. Enabled hosts must verify approved evidence and current
availability. Disabled hosts stop hosting. To roll back, disable hosting and
retain the immutable evidence for review. Neither an environment override nor
a package flag can bypass validation. Public exposure separately requires
`learning.junior-coder.public-launch.enabled` and existing Guardian safeguards.
