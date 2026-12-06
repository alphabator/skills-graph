import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  INITIAL_SCORE_MAX,
  INITIAL_SCORE_MIN,
  levelFor,
  LEVEL_LABELS,
} from "../../shared/domain";
import { useSaveSkill, useSkill } from "../api";
import { QueryState } from "../components";

export function SkillForm() {
  const params = useParams();
  const id = params.id ? Number(params.id) : undefined;
  const navigate = useNavigate();
  const existing = useSkill(id ?? null);
  const save = useSaveSkill();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [initialScore, setInitialScore] = useState("0");

  useEffect(() => {
    if (id && existing.data) {
      setName(existing.data.name);
      setDescription(existing.data.description);
      setInitialScore(String(existing.data.initialScore));
    }
  }, [id, existing.data]);

  if (id && !existing.data)
    return <QueryState isLoading={existing.isLoading} error={existing.error} />;

  const scoreNum = Number(initialScore);
  const scoreValid =
    initialScore !== "" &&
    Number.isInteger(scoreNum) &&
    scoreNum >= INITIAL_SCORE_MIN &&
    scoreNum <= INITIAL_SCORE_MAX;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate(
      { id, input: { name, description, initialScore: scoreNum } },
      { onSuccess: (s) => navigate(`/skills/${s.id}`) },
    );
  };

  return (
    <section>
      <h1>{id ? "Edit skill" : "New skill"}</h1>
      <form onSubmit={onSubmit} className="form">
        <label>
          Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <label>
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            required
          />
        </label>
        <label>
          Initial Score (0–100)
          <input
            type="number"
            min={INITIAL_SCORE_MIN}
            max={INITIAL_SCORE_MAX}
            step={1}
            value={initialScore}
            onChange={(e) => setInitialScore(e.target.value)}
            required
          />
          {scoreValid && (
            <small className="muted">
              Starts at {LEVEL_LABELS[levelFor(scoreNum).level]}
            </small>
          )}
        </label>
        {save.error && <p className="error">{save.error.message}</p>}
        <div className="actions">
          <button
            type="submit"
            className="primary"
            disabled={save.isPending || !scoreValid}
          >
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
