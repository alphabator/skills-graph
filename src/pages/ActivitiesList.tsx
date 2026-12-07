import { Link, useSearchParams } from 'react-router-dom';
import { ACTIVITY_STATUSES, ACTIVITY_TYPES, STATUS_LABELS, TYPE_LABELS } from '../../shared/domain';
import { useActivities } from '../api';
import { PriorityToggle, QueryState } from '../components';

export function ActivitiesList() {
  const [params, setParams] = useSearchParams();
  const filters = {
    status: params.get('status') ?? '',
    type: params.get('type') ?? '',
    topPriority: params.get('topPriority') ?? '',
  };
  const { data, isLoading, error } = useActivities(filters);

  const setFilter = (key: keyof typeof filters, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <section>
      <div className="page-head">
        <h1>Activities</h1>
        <Link className="button primary" to="/activities/new">
          New activity
        </Link>
      </div>

      <div className="filters">
        <select
          value={filters.status}
          onChange={(e) => setFilter('status', e.target.value)}
          aria-label="Status"
        >
          <option value="">All statuses</option>
          {ACTIVITY_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <select
          value={filters.type}
          onChange={(e) => setFilter('type', e.target.value)}
          aria-label="Type"
        >
          <option value="">All types</option>
          {ACTIVITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABELS[t]}
            </option>
          ))}
        </select>
        <label className="inline">
          <input
            type="checkbox"
            checked={filters.topPriority === 'true'}
            onChange={(e) => setFilter('topPriority', e.target.checked ? 'true' : '')}
          />
          Top Priority only
        </label>
      </div>

      <QueryState isLoading={isLoading} error={error} />
      {data?.length === 0 && <p className="muted">No activities match.</p>}
      {data && data.length > 0 && (
        <table>
          <thead>
            <tr>
              <th aria-label="Top Priority" />
              <th>Activity</th>
              <th>Type</th>
              <th>Status</th>
              <th>Skills</th>
              <th>Dates</th>
            </tr>
          </thead>
          <tbody>
            {data.map((a) => (
              <tr key={a.id}>
                <td>
                  <PriorityToggle kind="activities" id={a.id} on={a.topPriority} />
                </td>
                <td>
                  <Link to={`/activities/${a.id}`}>{a.name}</Link>
                </td>
                <td>{TYPE_LABELS[a.type]}</td>
                <td>
                  <span className={`status status-${a.status}`}>{STATUS_LABELS[a.status]}</span>
                </td>
                <td>
                  {a.skills.length === 0 ? (
                    <span className="warn">Feeds no skills</span>
                  ) : (
                    a.skills.map((s) => s.skillName).join(', ')
                  )}
                </td>
                <td className="muted">
                  {a.startedDate ?? ''}
                  {a.finishedDate ? ` → ${a.finishedDate}` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
