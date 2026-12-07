import { Link, useNavigate, useParams } from 'react-router-dom';
import { STATUS_LABELS, TYPE_LABELS, WEIGHT_LABELS, WEIGHT_POINTS } from '../../shared/domain';
import { useDelete, useSkill } from '../api';
import { LevelBar, PriorityToggle, QueryState } from '../components';

export function SkillDetailPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const { data: skill, isLoading, error } = useSkill(id);
  const del = useDelete();

  if (!skill) return <QueryState isLoading={isLoading} error={error} />;

  const onDelete = () => {
    const linked = skill.activities.length;
    const msg =
      `Delete "${skill.name}"?` +
      (linked
        ? ` Its links to ${linked} ${linked === 1 ? 'activity' : 'activities'} will be removed; the activities stay.`
        : '');
    if (window.confirm(msg))
      del.mutate({ kind: 'skills', id }, { onSuccess: () => navigate('/skills') });
  };

  return (
    <section>
      <div className="page-head">
        <h1>
          <PriorityToggle kind="skills" id={skill.id} on={skill.topPriority} /> {skill.name}
        </h1>
        <div className="actions">
          <Link className="button" to={`/skills/${id}/edit`}>
            Edit
          </Link>
          <button type="button" className="danger" onClick={onDelete} disabled={del.isPending}>
            Delete
          </button>
        </div>
      </div>
      <p className="prose">{skill.description}</p>
      <div className="panel">
        <LevelBar score={skill.score} info={skill.levelInfo} />
        <small className="muted">
          Initial Score {skill.initialScore} + {skill.score - skill.initialScore} from completed
          activities
        </small>
      </div>

      <h2>Activities</h2>
      {skill.activities.length === 0 ? (
        <p className="muted">No activities feed this skill yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Activity</th>
              <th>Type</th>
              <th>Status</th>
              <th>Weight</th>
              <th>Points</th>
            </tr>
          </thead>
          <tbody>
            {skill.activities.map((a) => (
              <tr key={a.id}>
                <td>
                  {a.topPriority && <span className="star-inline">★ </span>}
                  <Link to={`/activities/${a.id}`}>{a.name}</Link>
                </td>
                <td>{TYPE_LABELS[a.type]}</td>
                <td>
                  <span className={`status status-${a.status}`}>{STATUS_LABELS[a.status]}</span>
                </td>
                <td>{WEIGHT_LABELS[a.weight]}</td>
                <td>{a.status === 'completed' ? `+${WEIGHT_POINTS[a.weight]}` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
