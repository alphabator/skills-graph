import { http, HttpResponse } from "msw/http";
import { levelFor, type SkillDetail } from "../../shared/domain";
import type { SkillInput } from "../api";

/**
 * In-memory stand-in for the Skills API, as MSW handlers.
 *
 * Create one per test so state never leaks between tests. `skills` is what the
 * "server" has stored, so tests can assert on it directly instead of on
 * `fetch` call arguments. Input validation is the real server's job and is
 * covered in server/app.test.ts, so these handlers trust the body.
 */
export function createSkillApi() {
  const skills: SkillDetail[] = [];
  let nextId = 1;

  const handlers = [
    http.get("/api/skills", () =>
      HttpResponse.json(
        skills.map(({ activities: _activities, ...summary }) => summary),
      ),
    ),

    http.get("/api/skills/:id", ({ params }) => {
      const skill = skills.find((s) => s.id === Number(params.id));
      return skill
        ? HttpResponse.json(skill)
        : HttpResponse.json({ error: "Skill not found" }, { status: 404 });
    }),

    http.post("/api/skills", async ({ request }) => {
      const input = (await request.json()) as SkillInput;
      const skill: SkillDetail = {
        id: nextId++,
        ...input,
        topPriority: false,
        score: input.initialScore,
        levelInfo: levelFor(input.initialScore),
        activityCount: 0,
        activities: [],
      };
      skills.push(skill);
      return HttpResponse.json(skill, { status: 201 });
    }),
  ];

  return { skills, handlers };
}
