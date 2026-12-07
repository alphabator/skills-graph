import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ACTIVITY_STATUSES,
  ACTIVITY_TYPES,
  STATUS_LABELS,
  TYPE_LABELS,
  WEIGHTS,
  WEIGHT_LABELS,
  datesAfterStatusChange,
  isFinishedStatus,
  todayISO,
  validateDates,
  type ActivityDates,
  type ActivityStatus,
  type ActivityType,
  type Weight,
} from '../../shared/domain';
import { useActivity, useDelete, useSaveActivity, useSkills } from '../api';
import { PriorityToggle, QueryState } from '../components';

interface LinkRow {
  skillId: number;
  weight: Weight;
}

const NO_DATES: ActivityDates = { startedDate: null, finishedDate: null };

export function ActivityForm() {
  const params = useParams();
  const id = params.id ? Number(params.id) : null;
  const navigate = useNavigate();
  const existing = useActivity(id);
  const skills = useSkills();
  const save = useSaveActivity();
  const del = useDelete();

  const [name, setName] = useState('');
  const [type, setType] = useState<ActivityType>('course');
  const [status, setStatus] = useState<ActivityStatus>('planned');
  const [description, setDescription] = useState('');
  const [outcomes, setOutcomes] = useState('');
  const [link, setLink] = useState('');
  const [dates, setDates] = useState<ActivityDates>(NO_DATES);
  const [links, setLinks] = useState<LinkRow[]>([]);

  const saved = existing.data;
  useEffect(() => {
    if (!saved) return;
    setName(saved.name);
    setType(saved.type);
    setStatus(saved.status);
    setDescription(saved.description);
    setOutcomes(saved.outcomes);
    setLink(saved.link ?? '');
    setDates({ startedDate: saved.startedDate, finishedDate: saved.finishedDate });
    setLinks(saved.skills.map((s) => ({ skillId: s.skillId, weight: s.weight })));
  }, [saved]);

  if (id && !saved) return <QueryState isLoading={existing.isLoading} error={existing.error} />;

  // Dates follow the status rules relative to what is saved, so flipping status back and forth
  // in the form restores the saved dates rather than resetting them to today.
  const onStatusChange = (next: ActivityStatus) => {
    const from = saved?.status ?? 'planned';
    const base = saved
      ? { startedDate: saved.startedDate, finishedDate: saved.finishedDate }
      : NO_DATES;
    setStatus(next);
    setDates(datesAfterStatusChange(from, next, base, todayISO()));
  };

  const dateError = validateDates(status, dates);
  const allSkills = skills.data ?? [];
  const unlinked = allSkills.filter((s) => !links.some((l) => l.skillId === s.id));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate(
      {
        id: id ?? undefined,
        input: { name, type, status, description, outcomes, link, ...dates, skills: links },
      },
      { onSuccess: (a) => navigate(id ? '/activities' : `/activities/${a.id}`, { replace: !id }) },
    );
  };

  const onDelete = () => {
    if (
      id &&
      window.confirm(`Delete "${saved?.name}"? Linked skills lose any points it gave them.`)
    ) {
      del.mutate({ kind: 'activities', id }, { onSuccess: () => navigate('/activities') });
    }
  };

  return (
    <section>
      <div className="page-head">
        <h1>
          {saved && <PriorityToggle kind="activities" id={saved.id} on={saved.topPriority} />}{' '}
          {id ? saved?.name : 'New activity'}
        </h1>
        {id && (
          <button type="button" className="danger" onClick={onDelete} disabled={del.isPending}>
            Delete
          </button>
        )}
      </div>

      <form onSubmit={onSubmit} className="form">
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <div className="row">
          <label>
            Type
            <select value={type} onChange={(e) => setType(e.target.value as ActivityType)}>
              {ACTIVITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select
              value={status}
              onChange={(e) => onStatusChange(e.target.value as ActivityStatus)}
            >
              {ACTIVITY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </label>
          {status !== 'planned' && (
            <label>
              Started
              <input
                type="date"
                value={dates.startedDate ?? ''}
                onChange={(e) => setDates({ ...dates, startedDate: e.target.value || null })}
                required
              />
            </label>
          )}
          {isFinishedStatus(status) && (
            <label>
              Finished
              <input
                type="date"
                value={dates.finishedDate ?? ''}
                onChange={(e) => setDates({ ...dates, finishedDate: e.target.value || null })}
                required
              />
            </label>
          )}
        </div>
        {dateError && status !== 'planned' && <p className="error">{dateError}</p>}

        <label>
          Description
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
        </label>
        <label>
          Outcomes
          <textarea
            value={outcomes}
            onChange={(e) => setOutcomes(e.target.value)}
            rows={5}
            placeholder="What you expect to gain, and what you took away"
          />
        </label>
        <label>
          Link
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://"
          />
          {saved?.link && (
            <a href={saved.link} target="_blank" rel="noopener noreferrer">
              Open link ↗
            </a>
          )}
        </label>

        <fieldset>
          <legend>Skills this builds</legend>
          {links.length === 0 && <p className="warn">This activity feeds no skills yet.</p>}
          {links.map((l, i) => (
            <div className="row link-row" key={l.skillId}>
              <select
                aria-label="Skill"
                value={l.skillId}
                onChange={(e) =>
                  setLinks(
                    links.map((x, j) => (j === i ? { ...x, skillId: Number(e.target.value) } : x)),
                  )
                }
              >
                {allSkills
                  .filter((s) => s.id === l.skillId || !links.some((x) => x.skillId === s.id))
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
              <select
                aria-label="Weight"
                value={l.weight}
                onChange={(e) =>
                  setLinks(
                    links.map((x, j) => (j === i ? { ...x, weight: e.target.value as Weight } : x)),
                  )
                }
              >
                {WEIGHTS.map((w) => (
                  <option key={w} value={w}>
                    {WEIGHT_LABELS[w]}
                  </option>
                ))}
              </select>
              <button type="button" onClick={() => setLinks(links.filter((_, j) => j !== i))}>
                Remove
              </button>
            </div>
          ))}
          {unlinked.length > 0 ? (
            <button
              type="button"
              onClick={() => setLinks([...links, { skillId: unlinked[0].id, weight: 'medium' }])}
            >
              + Link a skill
            </button>
          ) : (
            allSkills.length === 0 && (
              <p className="muted">
                No skills exist yet. <Link to="/skills/new">Create one</Link> first.
              </p>
            )
          )}
          <small className="muted">
            Weights add to a skill's Score only when the activity is Completed.
          </small>
        </fieldset>

        {save.error && <p className="error">{save.error.message}</p>}
        <div className="actions">
          <button type="submit" className="primary" disabled={save.isPending || dateError !== null}>
            Save
          </button>
          <button type="button" onClick={() => navigate(-1)}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
