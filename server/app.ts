import { asc, eq, inArray } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import {
  ACTIVITY_STATUSES,
  ACTIVITY_TYPES,
  INITIAL_SCORE_MAX,
  INITIAL_SCORE_MIN,
  WEIGHTS,
  computeScore,
  datesAfterStatusChange,
  levelFor,
  todayISO,
  validateDates,
  type ActivityRecord,
  type ActivityStatus,
  type SkillDetail,
  type SkillSummary,
} from '../shared/domain';
import type { Db } from './db/client';
import { activities, activitySkills, skills } from './db/schema';

// ---- Input validation ----

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');

const httpUrl = z
  .string()
  .trim()
  .refine((v) => {
    try {
      return ['http:', 'https:'].includes(new URL(v).protocol);
    } catch {
      return false;
    }
  }, 'Link must be an http(s) URL');

const skillInput = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  description: z.string().trim().min(1, 'Description is required'),
  initialScore: z.number().int().min(INITIAL_SCORE_MIN).max(INITIAL_SCORE_MAX),
  topPriority: z.boolean().optional(),
});

const activityInput = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  type: z.enum(ACTIVITY_TYPES),
  status: z.enum(ACTIVITY_STATUSES),
  description: z.string().trim().optional(),
  outcomes: z.string().optional(),
  link: z.union([httpUrl, z.literal(''), z.null()]).optional(),
  topPriority: z.boolean().optional(),
  // Omit a date to let the status rules set it; send a value or null to set it explicitly.
  startedDate: isoDate.nullable().optional(),
  finishedDate: isoDate.nullable().optional(),
  skills: z
    .array(z.object({ skillId: z.number().int().positive(), weight: z.enum(WEIGHTS) }))
    .default([])
    .refine((l) => new Set(l.map((s) => s.skillId)).size === l.length, {
      message: 'Each skill can be linked only once',
    }),
});

const priorityInput = z.object({ topPriority: z.boolean() });

class HttpError extends Error {
  constructor(
    public status: 400 | 404,
    message: string,
  ) {
    super(message);
  }
}

async function parse<T extends z.ZodType>(schema: T, req: Request): Promise<z.infer<T>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new HttpError(400, 'Request body must be JSON');
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue.path.join('.');
    throw new HttpError(400, path ? `${path}: ${issue.message}` : issue.message);
  }
  return result.data;
}

function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, 'Not found');
  return id;
}

// ---- App ----

const STATUS_ORDER: Record<ActivityStatus, number> = {
  in_progress: 0,
  deferred: 1,
  planned: 2,
  completed: 3,
  abandoned: 4,
};

const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

export function createApp(db: Db) {
  const app = new Hono().basePath('/api');

  app.onError((err, c) => {
    if (err instanceof HttpError) return c.json({ error: err.message }, err.status);
    console.error(err);
    return c.json({ error: 'Internal server error' }, 500);
  });

  // ---- Skill read models ----

  function skillSummaries(ids?: number[]): SkillSummary[] {
    const rows = ids
      ? db.select().from(skills).where(inArray(skills.id, ids)).all()
      : db.select().from(skills).all();
    const links = db
      .select({
        skillId: activitySkills.skillId,
        weight: activitySkills.weight,
        status: activities.status,
      })
      .from(activitySkills)
      .innerJoin(activities, eq(activities.id, activitySkills.activityId))
      .all();
    return rows.map((s) => {
      const own = links.filter((l) => l.skillId === s.id);
      const score = computeScore(s.initialScore, own);
      return {
        id: s.id,
        name: s.name,
        description: s.description,
        initialScore: s.initialScore,
        topPriority: s.topPriority,
        score,
        levelInfo: levelFor(score),
        activityCount: own.length,
      };
    });
  }

  function getSkill(id: number): SkillDetail {
    const [summary] = skillSummaries([id]);
    if (!summary) throw new HttpError(404, 'Skill not found');
    const linked = db
      .select({
        id: activities.id,
        name: activities.name,
        type: activities.type,
        status: activities.status,
        topPriority: activities.topPriority,
        weight: activitySkills.weight,
      })
      .from(activitySkills)
      .innerJoin(activities, eq(activities.id, activitySkills.activityId))
      .where(eq(activitySkills.skillId, id))
      .all()
      .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || byName(a, b));
    return { ...summary, activities: linked };
  }

  // ---- Skill routes ----

  app.get('/skills', (c) => {
    const list = skillSummaries().sort(
      (a, b) => Number(b.topPriority) - Number(a.topPriority) || byName(a, b),
    );
    return c.json(list);
  });

  app.get('/skills/:id', (c) => c.json(getSkill(parseId(c.req.param('id')))));

  app.post('/skills', async (c) => {
    const input = await parse(skillInput, c.req.raw);
    const row = db
      .insert(skills)
      .values({ ...input, topPriority: input.topPriority ?? false })
      .returning({ id: skills.id })
      .get();
    return c.json(getSkill(row.id), 201);
  });

  app.put('/skills/:id', async (c) => {
    const id = parseId(c.req.param('id'));
    const input = await parse(skillInput, c.req.raw);
    const res = db.update(skills).set(input).where(eq(skills.id, id)).run();
    if (res.changes === 0) throw new HttpError(404, 'Skill not found');
    return c.json(getSkill(id));
  });

  app.patch('/skills/:id', async (c) => {
    const id = parseId(c.req.param('id'));
    const input = await parse(priorityInput, c.req.raw);
    const res = db.update(skills).set(input).where(eq(skills.id, id)).run();
    if (res.changes === 0) throw new HttpError(404, 'Skill not found');
    return c.json(getSkill(id));
  });

  app.delete('/skills/:id', (c) => {
    const id = parseId(c.req.param('id'));
    const res = db.delete(skills).where(eq(skills.id, id)).run();
    if (res.changes === 0) throw new HttpError(404, 'Skill not found');
    return c.body(null, 204);
  });

  // ---- Activity read models ----

  function activityRecords(where?: number): ActivityRecord[] {
    const rows = where
      ? db.select().from(activities).where(eq(activities.id, where)).all()
      : db.select().from(activities).all();
    const links = db
      .select({
        activityId: activitySkills.activityId,
        skillId: activitySkills.skillId,
        skillName: skills.name,
        weight: activitySkills.weight,
      })
      .from(activitySkills)
      .innerJoin(skills, eq(skills.id, activitySkills.skillId))
      .orderBy(asc(skills.name))
      .all();
    return rows.map(({ createdAt: _createdAt, ...a }) => ({
      ...a,
      skills: links
        .filter((l) => l.activityId === a.id)
        .map(({ skillId, skillName, weight }) => ({ skillId, skillName, weight })),
    }));
  }

  function getActivity(id: number): ActivityRecord {
    const [record] = activityRecords(id);
    if (!record) throw new HttpError(404, 'Activity not found');
    return record;
  }

  function saveActivity(input: z.infer<typeof activityInput>, existing?: ActivityRecord): number {
    const from = existing?.status ?? 'planned';
    const current = existing ?? { startedDate: null, finishedDate: null };
    const ruleDates = datesAfterStatusChange(from, input.status, current, todayISO());
    const dates = {
      startedDate: input.startedDate !== undefined ? input.startedDate : ruleDates.startedDate,
      finishedDate: input.finishedDate !== undefined ? input.finishedDate : ruleDates.finishedDate,
    };
    const dateError = validateDates(input.status, dates);
    if (dateError) throw new HttpError(400, dateError);

    const skillIds = input.skills.map((s) => s.skillId);
    if (skillIds.length) {
      const found = db
        .select({ id: skills.id })
        .from(skills)
        .where(inArray(skills.id, skillIds))
        .all();
      if (found.length !== skillIds.length) throw new HttpError(400, 'Unknown skill in links');
    }

    const values = {
      name: input.name,
      type: input.type,
      status: input.status,
      description: input.description ?? '',
      outcomes: input.outcomes ?? '',
      link: input.link || null,
      topPriority: input.topPriority ?? existing?.topPriority ?? false,
      ...dates,
    };

    return db.transaction((tx) => {
      let id: number;
      if (existing) {
        id = existing.id;
        tx.update(activities).set(values).where(eq(activities.id, id)).run();
        tx.delete(activitySkills).where(eq(activitySkills.activityId, id)).run();
      } else {
        id = tx.insert(activities).values(values).returning({ id: activities.id }).get().id;
      }
      if (input.skills.length) {
        tx.insert(activitySkills)
          .values(
            input.skills.map((s) => ({ activityId: id, skillId: s.skillId, weight: s.weight })),
          )
          .run();
      }
      return id;
    });
  }

  // ---- Activity routes ----

  app.get('/activities', (c) => {
    const { status, type, topPriority } = c.req.query();
    const list = activityRecords()
      .filter((a) => !status || a.status === status)
      .filter((a) => !type || a.type === type)
      .filter((a) => topPriority !== 'true' || a.topPriority)
      .sort(
        (a, b) =>
          Number(b.topPriority) - Number(a.topPriority) ||
          STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
          byName(a, b),
      );
    return c.json(list);
  });

  app.get('/activities/:id', (c) => c.json(getActivity(parseId(c.req.param('id')))));

  app.post('/activities', async (c) => {
    const input = await parse(activityInput, c.req.raw);
    return c.json(getActivity(saveActivity(input)), 201);
  });

  app.put('/activities/:id', async (c) => {
    const existing = getActivity(parseId(c.req.param('id')));
    const input = await parse(activityInput, c.req.raw);
    return c.json(getActivity(saveActivity(input, existing)));
  });

  app.patch('/activities/:id', async (c) => {
    const id = parseId(c.req.param('id'));
    const input = await parse(priorityInput, c.req.raw);
    const res = db.update(activities).set(input).where(eq(activities.id, id)).run();
    if (res.changes === 0) throw new HttpError(404, 'Activity not found');
    return c.json(getActivity(id));
  });

  app.delete('/activities/:id', (c) => {
    const id = parseId(c.req.param('id'));
    const res = db.delete(activities).where(eq(activities.id, id)).run();
    if (res.changes === 0) throw new HttpError(404, 'Activity not found');
    return c.body(null, 204);
  });

  return app;
}
