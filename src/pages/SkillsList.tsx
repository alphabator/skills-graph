import { Link } from "react-router-dom";
import { useSkills } from "../api";
import { LevelBar, PriorityToggle, QueryState } from "../components";

export function SkillsList() {
  const { data, isLoading, error } = useSkills();
  return (
    <section>
      <div className="page-head">
        <h1>Skills</h1>
        <Link className="button primary" to="/skills/new">
          New skill
        </Link>
      </div>
      <QueryState isLoading={isLoading} error={error} />
      {data?.length === 0 && (
        <p className="muted">No skills yet. Add the first one.</p>
      )}
      <ul className="cards">
        {data?.map((s) => (
          <li key={s.id}>
            <div className="card">
              <div className="card-title">
                <PriorityToggle kind="skills" id={s.id} on={s.topPriority} />
                <Link to={`/skills/${s.id}`} className="card-link">
                  {s.name}
                </Link>
              </div>
              <LevelBar score={s.score} info={s.levelInfo} />
              <small className="muted">
                {s.activityCount}{" "}
                {s.activityCount === 1 ? "activity" : "activities"}
              </small>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
