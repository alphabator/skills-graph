import { LEVEL_LABELS, type LevelInfo } from '../shared/domain';
import { useSetPriority } from './api';

export function PriorityToggle(props: { kind: 'skills' | 'activities'; id: number; on: boolean }) {
  const setPriority = useSetPriority();
  const label = props.on ? 'Remove Top Priority' : 'Mark as Top Priority';
  return (
    <button
      type="button"
      className={`priority ${props.on ? 'on' : ''}`}
      title={label}
      aria-label={label}
      aria-pressed={props.on}
      disabled={setPriority.isPending}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setPriority.mutate({ kind: props.kind, id: props.id, topPriority: !props.on });
      }}
    >
      {props.on ? '★' : '☆'}
    </button>
  );
}

export function LevelBar({ score, info }: { score: number; info: LevelInfo }) {
  return (
    <div className="level">
      <div className="level-head">
        <span className={`badge level-${info.level}`}>{LEVEL_LABELS[info.level]}</span>
        <span className="score">{score}</span>
      </div>
      <div
        className="bar"
        role="progressbar"
        aria-valuenow={Math.round(info.progress * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={`fill level-${info.level}`} style={{ width: `${info.progress * 100}%` }} />
      </div>
      <small className="muted">
        {info.pointsToNext === null ? 'Top level reached' : `${info.pointsToNext} to next level`}
      </small>
    </div>
  );
}

export function QueryState({ isLoading, error }: { isLoading: boolean; error: Error | null }) {
  if (isLoading) return <p className="muted">Loading…</p>;
  if (error) return <p className="error">{error.message}</p>;
  return null;
}
