import { describe, expect, it } from "vitest";

import {
  STATIC_PROJECT_APPROVAL_STATEMENT_VERSION_V1,
  STATIC_PROJECT_PUBLISHING_CONTRACT_VERSION_V1,
  STATIC_PROJECT_SAFETY_CHECK_IDS_V1,
  STATIC_PROJECT_SCANNER_VERSION_V1,
  assertValidStaticProjectGuardianApproval,
  assertValidStaticProjectPublication,
  assertValidStaticProjectSnapshot,
  validateStaticProjectGuardianApproval,
  validateStaticProjectPublication,
  validateStaticProjectPublicationRecord,
  validateStaticProjectPublicationEvidence,
  validateStaticProjectSnapshot,
  type StaticProjectGuardianApprovalV1,
  type StaticProjectPublicationV1,
  type StaticProjectSnapshotV1,
} from "../src/index.js";

const digest = `sha256:${"a".repeat(64)}`;
const secondDigest = `sha256:${"b".repeat(64)}`;

function snapshot(): StaticProjectSnapshotV1 {
  return {
    schemaVersion: "1",
    contractVersion: STATIC_PROJECT_PUBLISHING_CONTRACT_VERSION_V1,
    snapshotId: "snapshot_0123456789ABCDEFGHJKMNPQRS",
    subjectAccountId: "account_0123456789ABCDEFGHJKMNPQRS",
    moduleId: "junior-coder.adventure-mission-planner",
    moduleSlug: "adventure-mission-planner",
    moduleVersion: "1.0.0",
    missionId: "adventure-mission-planner-mission-1",
    sourceDigest: digest,
    snapshotDigest: secondDigest,
    sourceCharacterCount: 320,
    assessmentScore: 100,
    mandatorySafetyPassed: true,
    scan: {
      schemaVersion: "1",
      scannerVersion: STATIC_PROJECT_SCANNER_VERSION_V1,
      passed: true,
      checks: STATIC_PROJECT_SAFETY_CHECK_IDS_V1.map((id) => ({ id, passed: true })),
    },
    renderModel: {
      kind: "adventure-mission-planner",
      heading: "Moonbase Missions",
      missions: [{ title: "Find the moon crystal", day: "Saturday" }],
      validationMessage: "Mission ready!",
      savedAcrossRestart: true,
      accessibleSummaryEnabled: true,
    },
    state: "pending-review",
    createdAt: "2026-08-09T06:00:00.000Z",
  };
}

function approval(): StaticProjectGuardianApprovalV1 {
  return {
    schemaVersion: "1",
    approvalId: "approval_0123456789ABCDEFGHJKMNPQRS",
    snapshotId: snapshot().snapshotId,
    snapshotDigest: snapshot().snapshotDigest,
    guardianActorAccountId: "account_0123456789ABCDEFGHJKMNPQRS",
    statementVersion: STATIC_PROJECT_APPROVAL_STATEMENT_VERSION_V1,
    approvedAt: "2026-08-09T06:05:00.000Z",
  };
}

function publication(): StaticProjectPublicationV1 {
  return {
    schemaVersion: "1",
    publicationId: "publication_0123456789ABCDEFGHJKMNPQRS",
    snapshotId: snapshot().snapshotId,
    snapshotDigest: snapshot().snapshotDigest,
    approvalId: approval().approvalId,
    randomSlug: "0123456789ABCDEFGHJKMNPQRSTVWXYZ0123456789",
    publicUrl:
      "https://junior-projects.example.test/api/learning/v1/published/0123456789ABCDEFGHJKMNPQRSTVWXYZ0123456789",
    state: "published",
    publishedAt: "2026-08-09T06:05:00.000Z",
    expiresAt: "2026-11-07T06:05:00.000Z",
  };
}

describe("static project publishing contracts", () => {
  it("accepts a complete immutable snapshot, exact approval and unlisted publication", () => {
    expect(validateStaticProjectSnapshot(snapshot())).toEqual([]);
    expect(validateStaticProjectGuardianApproval(approval())).toEqual([]);
    expect(validateStaticProjectPublication(publication())).toEqual([]);
    expect(() => assertValidStaticProjectSnapshot(snapshot())).not.toThrow();
    expect(() => assertValidStaticProjectGuardianApproval(approval())).not.toThrow();
    expect(() => assertValidStaticProjectPublication(publication())).not.toThrow();
  });

  it("rejects incomplete assessment, missing safety evidence and mismatched render models", () => {
    const value = snapshot();
    value.assessmentScore = 79;
    value.mandatorySafetyPassed = false as true;
    value.scan.checks = value.scan.checks.slice(1);
    value.renderModel = {
      kind: "creature-care-dashboard",
      creature: "Moon Moth",
      status: "Ready to play",
      timerSeconds: 10,
      layout: "cosy-grid",
      reducedMotion: true,
    };

    expect(validateStaticProjectSnapshot(value)).toEqual(
      expect.arrayContaining([
        "assessment-score-incomplete",
        "mandatory-safety-missing",
        "scan-checks-incomplete",
        "module-render-model-mismatch",
      ]),
    );
    expect(() => assertValidStaticProjectSnapshot(value)).toThrow(/assessment-score-incomplete/u);
  });

  it("rejects unsafe scan evidence and render values outside the public allow-list", () => {
    const value = snapshot();
    value.scan.passed = false as true;
    value.scan.checks[0] = { ...value.scan.checks[0]!, passed: false as true };
    value.renderModel = {
      ...(value.renderModel as Extract<
        StaticProjectSnapshotV1["renderModel"],
        { kind: "adventure-mission-planner" }
      >),
      heading: "A real child's home address" as "Moonbase Missions",
    };

    expect(validateStaticProjectSnapshot(value)).toEqual(
      expect.arrayContaining(["scan-not-passed", "unsafe-render-model"]),
    );
  });

  it("requires approval to bind the exact immutable snapshot digest", () => {
    const value = approval();
    value.snapshotDigest = "not-a-digest";
    value.statementVersion = "old-statement" as typeof STATIC_PROJECT_APPROVAL_STATEMENT_VERSION_V1;

    expect(validateStaticProjectGuardianApproval(value)).toEqual(
      expect.arrayContaining(["invalid-snapshot-digest", "invalid-approval-statement"]),
    );
  });

  it("requires HTTPS, a random path binding, valid lifecycle dates and a non-indexed state", () => {
    const value = publication();
    value.publicUrl = "http://example.test/not-the-random-slug";
    value.expiresAt = "2026-08-08T06:05:00.000Z";
    value.state = "expired";

    expect(validateStaticProjectPublication(value)).toEqual(
      expect.arrayContaining([
        "invalid-public-url",
        "public-url-slug-mismatch",
        "invalid-publication-expiry",
        "published-state-required",
      ]),
    );
  });
});

describe("static project evidence boundaries", () => {
  const renewedAt = "2026-08-15T00:00:00Z";
  const unpublishedAt = "2026-08-16T00:00:00Z";
  const earlier = "2026-08-01T00:00:00Z";

  it("rejects extra render data in every variant and nested mission entries", () => {
    const models: StaticProjectSnapshotV1["renderModel"][] = [
      snapshot().renderModel,
      { kind: "creature-care-dashboard", creature: "Moon Moth", status: "Resting",
        timerSeconds: 5, layout: "single", reducedMotion: true },
      { kind: "robot-mission-control", command: "scan", safetyConfirmed: true,
        telemetryRate: 1, chartMode: "line", serialSimulation: true, state: "SCANNING" },
    ];
    for (const renderModel of models) {
      const value = { ...snapshot(), renderModel, moduleSlug: renderModel.kind,
        moduleId: `junior-coder.${renderModel.kind}` };
      expect(validateStaticProjectSnapshot(value)).toEqual([]);
      Object.assign(renderModel, { source: "synthetic-private-value" });
      expect(validateStaticProjectSnapshot(value)).toContain("unsafe-render-model");
      expect(() => assertValidStaticProjectSnapshot(value)).toThrow(/^Invalid static project snapshot: unsafe-render-model$/u);
    }
    const value = snapshot();
    if (value.renderModel.kind !== "adventure-mission-planner") throw Error("fixture");
    Object.assign(value.renderModel.missions[0]!, { link: "https://example.invalid" });
    expect(validateStaticProjectSnapshot(value)).toContain("unsafe-render-model");
  });

  it("fails closed on malformed deserialized records and collection entries", () => {
    for (const invalid of [null, {}, [], false]) {
      expect(validateStaticProjectSnapshot(invalid as StaticProjectSnapshotV1)).not.toEqual([]);
      expect(validateStaticProjectGuardianApproval(invalid as StaticProjectGuardianApprovalV1)).not.toEqual([]);
      expect(validateStaticProjectPublication(invalid as StaticProjectPublicationV1)).not.toEqual([]);
    }
    expect(validateStaticProjectPublicationRecord({ ...publication(), publicUrl: "not a URL" }))
      .toContain("invalid-public-url");
    const value = snapshot();
    if (value.renderModel.kind !== "adventure-mission-planner") throw Error("fixture");
    value.scan.checks[0] = null as never;
    for (const malformed of [[null], Array(1), [{ title: [], day: "Sunday" }]]) {
      value.renderModel.missions = malformed as never;
      expect(validateStaticProjectSnapshot(value)).toEqual(
        expect.arrayContaining(["scan-checks-incomplete", "unsafe-render-model"]),
      );
    }
  });

  it("validates historical terminal states without making them published", () => {
    for (const record of [
      { ...publication(), state: "expired" as const, renewedAt },
      { ...publication(), state: "unpublished" as const, unpublishedAt, renewedAt },
    ]) {
      expect(validateStaticProjectPublicationRecord(record)).toEqual([]);
      expect(validateStaticProjectPublicationEvidence(snapshot(), approval(), record)).toEqual([]);
      expect(validateStaticProjectPublication(record)).toContain("published-state-required");
      expect(() => assertValidStaticProjectPublication(record)).toThrow(/published-state-required/u);
    }
    expect(validateStaticProjectPublication({ ...publication(), renewedAt })).toEqual([]);
  });

  it("accepts an explicit withdrawal after expiry without reviving the publication", () => {
    const record = { ...publication(), state: "unpublished" as const, unpublishedAt: "2026-12-01T00:00:00Z" };
    expect(validateStaticProjectPublicationRecord(record)).toEqual([]);
    expect(validateStaticProjectPublication(record)).toEqual(["published-state-required"]);
  });

  it("returns issues for malformed timestamp values even when another timestamp is present", () => {
    const malformed = { toString: "synthetic" } as unknown as string;
    expect(validateStaticProjectPublicationRecord({
      ...publication(), renewedAt: null as never, expiresAt: malformed,
    })).toEqual(expect.arrayContaining(["invalid-lifecycle-timestamp", "invalid-publication-expiry"]));
    expect(validateStaticProjectPublicationRecord({
      ...publication(), state: "unpublished", renewedAt: malformed, unpublishedAt,
    })).toContain("invalid-lifecycle-timestamp");
    expect(validateStaticProjectPublicationRecord({ ...publication(), publishedAt: malformed, renewedAt }))
      .toContain("invalid-published-at");
  });

  it("rejects contradictory lifecycle states and dates", () => {
    for (const patch of [
      { state: "unknown" }, { state: "unpublished" }, { unpublishedAt },
      { state: "expired", unpublishedAt }, { renewedAt: earlier },
      { renewedAt: publication().expiresAt }, { renewedAt: "invalid" },
      { state: "unpublished", unpublishedAt: earlier },
      { state: "unpublished", renewedAt: unpublishedAt, unpublishedAt: renewedAt },
      { state: "unpublished", unpublishedAt: "invalid" },
      { expiresAt: publication().publishedAt }, { publishedAt: "invalid" },
    ]) {
      const record = { ...publication(), ...patch } as StaticProjectPublicationV1;
      expect(validateStaticProjectPublicationRecord(record)).not.toEqual([]);
      expect(validateStaticProjectPublication(record)).not.toEqual([]);
    }
  });

  it("binds valid individual records to the same snapshot and approval", () => {
    const validate = validateStaticProjectPublicationEvidence;
    const otherId = "snapshot_0123456789ABCDEFGHJKMNPQRT";
    expect(validate(snapshot(), approval(), publication())).toEqual([]);
    expect(validate(snapshot(), { ...approval(), snapshotId: otherId }, publication()))
      .toContain("snapshot-id-mismatch");
    expect(validate(snapshot(), approval(), { ...publication(), snapshotId: otherId }))
      .toContain("snapshot-id-mismatch");
    expect(validate(snapshot(), { ...approval(), snapshotDigest: digest }, publication()))
      .toContain("snapshot-digest-mismatch");
    expect(validate(snapshot(), approval(), { ...publication(), snapshotDigest: digest }))
      .toContain("snapshot-digest-mismatch");
    expect(validate(snapshot(), approval(), { ...publication(), approvalId: approval().approvalId + "x" }))
      .toContain("approval-id-mismatch");
    expect(validate(snapshot(), { ...approval(), approvedAt: earlier }, publication()))
      .toContain("invalid-lifecycle-timestamp");
    expect(validate(snapshot(), approval(), { ...publication(), publishedAt: earlier }))
      .toContain("invalid-lifecycle-timestamp");
    expect(validate({ ...snapshot(), assessmentScore: 0 }, approval(), publication()))
      .toContain("assessment-score-incomplete");
    expect(validate(snapshot(), null as never, publication())).toContain("invalid-schema-version");
  });
});
