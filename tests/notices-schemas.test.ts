import { describe, expect, it } from "vitest";
import { createNoticeSchema } from "@/features/notices/schemas";

describe("notices schemas", () => {
  it("accepts a valid notice", () => {
    const r = createNoticeSchema.safeParse({
      title: "School closed tomorrow",
      body: "Due to heavy rain, school will remain closed.",
      noticeType: "urgent",
      isPinned: false,
      targets: [{ audience: "student" }],
    });
    expect(r.success).toBe(true);
  });

  it("rejects notice without targets", () => {
    const r = createNoticeSchema.safeParse({
      title: "Test", body: "Test body", noticeType: "general", isPinned: false, targets: [],
    });
    expect(r.success).toBe(false);
  });

  it("rejects an expiry that is not after the publish time", () => {
    const base = { title: "Test", body: "Test body", noticeType: "general", isPinned: false, targets: [{ audience: "student" }] };
    expect(createNoticeSchema.safeParse({ ...base, publishAt: "2026-12-20T09:00", expiresAt: "2026-12-19T09:00" }).success).toBe(false);
    expect(createNoticeSchema.safeParse({ ...base, publishAt: "2026-12-20T09:00", expiresAt: "2026-12-21T09:00" }).success).toBe(true);
  });

  it("rejects a section target without its class", () => {
    const section = "123e4567-e89b-12d3-a456-426614174000";
    const base = { title: "Test", body: "Test body", noticeType: "general", isPinned: false };
    expect(createNoticeSchema.safeParse({ ...base, targets: [{ audience: "student", sectionId: section }] }).success).toBe(false);
    expect(createNoticeSchema.safeParse({ ...base, targets: [{ audience: "student", classId: section, sectionId: section }] }).success).toBe(true);
  });

  it("rejects a malformed date", () => {
    const base = { title: "Test", body: "Test body", noticeType: "general", isPinned: false, targets: [{ audience: "student" }] };
    expect(createNoticeSchema.safeParse({ ...base, publishAt: "tomorrow" }).success).toBe(false);
  });

  it("rejects invalid notice type", () => {
    const r = createNoticeSchema.safeParse({
      title: "Test", body: "Test", noticeType: "invalid", isPinned: false, targets: [{ audience: "student" }],
    });
    expect(r.success).toBe(false);
  });
});
