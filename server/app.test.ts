import { beforeEach, describe, expect, it } from "vitest";
import { todayISO } from "../shared/domain";
import { createApp } from "./app";
import { openDb } from "./db/client";

let app: ReturnType<typeof createApp>;

async function call(method: string, path: string, body?: unknown) {
  const res = await app.request(`/api${path}`, {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return {
    status: res.status,
    body: res.status === 204 ? null : await res.json(),
  };
}

const skill = (name: string, initialScore = 40) => ({
  name,
  description: `${name} skill`,
  initialScore,
});

beforeEach(() => {
  app = createApp(openDb(":memory:"));
});

describe("skills", () => {
  it("requires name, description and a 0–100 initial score", async () => {
    expect(
      (
        await call("POST", "/skills", {
          name: "X",
          description: "",
          initialScore: 10,
        })
      ).status,
    ).toBe(400);
    expect((await call("POST", "/skills", skill("X", 101))).status).toBe(400);
    expect((await call("POST", "/skills", skill("X", 10.5))).status).toBe(400);
    const ok = await call("POST", "/skills", skill("X", 100));
    expect(ok.status).toBe(201);
    expect(ok.body.levelInfo.level).toBe("advanced");
  });

  it("lists Top Priority skills first", async () => {
    await call("POST", "/skills", skill("Alpha"));
    const b = await call("POST", "/skills", skill("Beta"));
    await call("PATCH", `/skills/${b.body.id}`, { topPriority: true });
    const list = await call("GET", "/skills");
    expect(list.body.map((s: { name: string }) => s.name)).toEqual([
      "Beta",
      "Alpha",
    ]);
  });
});

describe("score is derived from completed activities", () => {
  it("follows status, weight, unlink and delete changes", async () => {
    const rust = (await call("POST", "/skills", skill("Rust", 45))).body;
    const pg = (await call("POST", "/skills", skill("Postgres", 10))).body;

    const act = await call("POST", "/activities", {
      name: "Rust Book",
      type: "course",
      status: "in_progress",
      skills: [
        { skillId: rust.id, weight: "high" },
        { skillId: pg.id, weight: "low" },
      ],
    });
    expect(act.status).toBe(201);
    const id = act.body.id;
    const score = async (sid: number) =>
      (await call("GET", `/skills/${sid}`)).body.score;
    expect(await score(rust.id)).toBe(45);

    const base = { name: "Rust Book", type: "course" };
    await call("PUT", `/activities/${id}`, {
      ...base,
      status: "completed",
      skills: [
        { skillId: rust.id, weight: "high" },
        { skillId: pg.id, weight: "low" },
      ],
    });
    expect(await score(rust.id)).toBe(63);
    expect((await call("GET", `/skills/${rust.id}`)).body.levelInfo.level).toBe(
      "intermediate",
    );
    expect(await score(pg.id)).toBe(16);

    await call("PUT", `/activities/${id}`, {
      ...base,
      status: "completed",
      skills: [{ skillId: rust.id, weight: "medium" }],
    });
    expect(await score(rust.id)).toBe(57);
    expect(await score(pg.id)).toBe(10);

    await call("PUT", `/activities/${id}`, {
      ...base,
      status: "abandoned",
      skills: [{ skillId: rust.id, weight: "medium" }],
    });
    expect(await score(rust.id)).toBe(45);

    await call("PUT", `/activities/${id}`, {
      ...base,
      status: "completed",
      skills: [{ skillId: rust.id, weight: "medium" }],
    });
    await call("DELETE", `/activities/${id}`);
    expect(await score(rust.id)).toBe(45);
  });

  it("deleting a skill removes its links but keeps the activity", async () => {
    const s = (await call("POST", "/skills", skill("Go"))).body;
    const a = (
      await call("POST", "/activities", {
        name: "Go course",
        type: "course",
        status: "planned",
        skills: [{ skillId: s.id, weight: "low" }],
      })
    ).body;
    expect((await call("DELETE", `/skills/${s.id}`)).status).toBe(204);
    const after = await call("GET", `/activities/${a.id}`);
    expect(after.status).toBe(200);
    expect(after.body.skills).toEqual([]);
  });
});

describe("activities", () => {
  const today = todayISO();

  it("applies status date rules when dates are omitted", async () => {
    const a = (
      await call("POST", "/activities", {
        name: "A",
        type: "project",
        status: "planned",
      })
    ).body;
    expect([a.startedDate, a.finishedDate]).toEqual([null, null]);

    const done = (
      await call("PUT", `/activities/${a.id}`, {
        name: "A",
        type: "project",
        status: "completed",
      })
    ).body;
    expect([done.startedDate, done.finishedDate]).toEqual([today, today]);

    const reopened = (
      await call("PUT", `/activities/${a.id}`, {
        name: "A",
        type: "project",
        status: "deferred",
      })
    ).body;
    expect([reopened.startedDate, reopened.finishedDate]).toEqual([
      today,
      null,
    ]);

    const planned = (
      await call("PUT", `/activities/${a.id}`, {
        name: "A",
        type: "project",
        status: "planned",
      })
    ).body;
    expect([planned.startedDate, planned.finishedDate]).toEqual([null, null]);
  });

  it("accepts explicit past dates and rejects inconsistent ones", async () => {
    const ok = await call("POST", "/activities", {
      name: "Old course",
      type: "course",
      status: "completed",
      startedDate: "2024-01-10",
      finishedDate: "2024-03-02",
    });
    expect(ok.status).toBe(201);
    expect(ok.body.finishedDate).toBe("2024-03-02");

    const bad = await call("POST", "/activities", {
      name: "Bad",
      type: "course",
      status: "in_progress",
      startedDate: "2024-01-10",
      finishedDate: "2024-03-02",
    });
    expect(bad.status).toBe(400);
  });

  it("validates type, status, link and duplicate skill links", async () => {
    const s = (await call("POST", "/skills", skill("Go"))).body;
    const base = { name: "A", type: "course", status: "planned" };
    expect(
      (await call("POST", "/activities", { ...base, type: "book" })).status,
    ).toBe(400);
    expect(
      (
        await call("POST", "/activities", {
          ...base,
          link: "javascript:alert(1)",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call("POST", "/activities", {
          ...base,
          skills: [
            { skillId: s.id, weight: "low" },
            { skillId: s.id, weight: "high" },
          ],
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call("POST", "/activities", {
          ...base,
          skills: [{ skillId: 999, weight: "low" }],
        })
      ).status,
    ).toBe(400);
  });

  it("filters by status, type and Top Priority", async () => {
    await call("POST", "/activities", {
      name: "A",
      type: "course",
      status: "planned",
    });
    const b = (
      await call("POST", "/activities", {
        name: "B",
        type: "project",
        status: "in_progress",
      })
    ).body;
    await call("PATCH", `/activities/${b.id}`, { topPriority: true });
    const names = async (q: string) =>
      (await call("GET", `/activities${q}`)).body.map(
        (a: { name: string }) => a.name,
      );
    expect(await names("?status=planned")).toEqual(["A"]);
    expect(await names("?type=project")).toEqual(["B"]);
    expect(await names("?topPriority=true")).toEqual(["B"]);
  });
});
