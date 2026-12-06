import { sql } from 'drizzle-orm';
import { check, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { ACTIVITY_STATUSES, ACTIVITY_TYPES, WEIGHTS } from '../../shared/domain';

// Score is deliberately absent: it is derived (docs/adr/0001-score-is-derived.md).
export const skills = sqliteTable(
  'skills',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    description: text('description').notNull(),
    initialScore: integer('initial_score').notNull(),
    topPriority: integer('top_priority', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (t) => [check('initial_score_range', sql`${t.initialScore} BETWEEN 0 AND 100`)],
);

export const activities = sqliteTable('activities', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  type: text('type', { enum: ACTIVITY_TYPES }).notNull(),
  status: text('status', { enum: ACTIVITY_STATUSES }).notNull(),
  description: text('description').notNull().default(''),
  outcomes: text('outcomes').notNull().default(''),
  link: text('link'),
  topPriority: integer('top_priority', { mode: 'boolean' }).notNull().default(false),
  startedDate: text('started_date'),
  finishedDate: text('finished_date'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const activitySkills = sqliteTable(
  'activity_skills',
  {
    activityId: integer('activity_id')
      .notNull()
      .references(() => activities.id, { onDelete: 'cascade' }),
    skillId: integer('skill_id')
      .notNull()
      .references(() => skills.id, { onDelete: 'cascade' }),
    weight: text('weight', { enum: WEIGHTS }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.activityId, t.skillId] })],
);
