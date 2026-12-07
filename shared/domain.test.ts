import { describe, expect, it } from 'vitest';
import { computeScore, datesAfterStatusChange, levelFor, validateDates } from './domain';

describe('computeScore', () => {
  it('adds only Completed activity weights to the initial score', () => {
    expect(
      computeScore(20, [
        { weight: 'high', status: 'completed' },
        { weight: 'medium', status: 'completed' },
        { weight: 'low', status: 'completed' },
        { weight: 'high', status: 'in_progress' },
        { weight: 'high', status: 'abandoned' },
        { weight: 'high', status: 'deferred' },
        { weight: 'high', status: 'planned' },
      ]),
    ).toBe(20 + 18 + 12 + 6);
  });
});

describe('levelFor', () => {
  it.each([
    [0, 'beginner'],
    [50, 'beginner'],
    [51, 'intermediate'],
    [80, 'intermediate'],
    [81, 'advanced'],
    [100, 'advanced'],
    [101, 'expert'],
    [250, 'expert'],
  ])('score %i is %s', (score, level) => {
    expect(levelFor(score).level).toBe(level);
  });

  it('reports progress and points to the next level', () => {
    expect(levelFor(0)).toEqual({ level: 'beginner', progress: 0, pointsToNext: 51 });
    expect(levelFor(66).pointsToNext).toBe(15);
    expect(levelFor(120)).toEqual({ level: 'expert', progress: 1, pointsToNext: null });
  });
});

describe('datesAfterStatusChange', () => {
  const T = '2025-06-01';
  const none = { startedDate: null, finishedDate: null };

  it('sets Started Date on first leaving Planned', () => {
    expect(datesAfterStatusChange('planned', 'in_progress', none, T)).toEqual({
      startedDate: T,
      finishedDate: null,
    });
  });

  it('keeps Started Date through Deferred and back', () => {
    const d = { startedDate: '2025-01-01', finishedDate: null };
    expect(datesAfterStatusChange('in_progress', 'deferred', d, T)).toEqual(d);
    expect(datesAfterStatusChange('deferred', 'in_progress', d, T)).toEqual(d);
  });

  it('sets both dates when jumping from Planned to Completed or Abandoned', () => {
    expect(datesAfterStatusChange('planned', 'completed', none, T)).toEqual({
      startedDate: T,
      finishedDate: T,
    });
    expect(datesAfterStatusChange('planned', 'abandoned', none, T)).toEqual({
      startedDate: T,
      finishedDate: T,
    });
  });

  it('clears Finished Date when reopening, keeps Started Date', () => {
    const d = { startedDate: '2025-01-01', finishedDate: '2025-03-01' };
    expect(datesAfterStatusChange('completed', 'in_progress', d, T)).toEqual({
      startedDate: '2025-01-01',
      finishedDate: null,
    });
    expect(datesAfterStatusChange('abandoned', 'deferred', d, T).finishedDate).toBeNull();
  });

  it('keeps Finished Date moving between Completed and Abandoned', () => {
    const d = { startedDate: '2025-01-01', finishedDate: '2025-03-01' };
    expect(datesAfterStatusChange('completed', 'abandoned', d, T)).toEqual(d);
  });

  it('clears both dates on returning to Planned', () => {
    const d = { startedDate: '2025-01-01', finishedDate: '2025-03-01' };
    expect(datesAfterStatusChange('completed', 'planned', d, T)).toEqual(none);
  });
});

describe('validateDates', () => {
  it('enforces dates per status', () => {
    expect(validateDates('planned', { startedDate: null, finishedDate: null })).toBeNull();
    expect(
      validateDates('planned', { startedDate: '2025-01-01', finishedDate: null }),
    ).not.toBeNull();
    expect(validateDates('in_progress', { startedDate: null, finishedDate: null })).not.toBeNull();
    expect(
      validateDates('deferred', { startedDate: '2025-01-01', finishedDate: '2025-02-01' }),
    ).not.toBeNull();
    expect(
      validateDates('completed', { startedDate: '2025-01-01', finishedDate: null }),
    ).not.toBeNull();
    expect(
      validateDates('completed', { startedDate: '2025-02-01', finishedDate: '2025-01-01' }),
    ).not.toBeNull();
    expect(
      validateDates('abandoned', { startedDate: '2025-01-01', finishedDate: '2025-02-01' }),
    ).toBeNull();
  });
});
