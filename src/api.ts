import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ActivityRecord,
  ActivityStatus,
  ActivityType,
  SkillDetail,
  SkillSummary,
  Weight,
} from "../shared/domain";

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers:
      body === undefined ? undefined : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}

export interface SkillInput {
  name: string;
  description: string;
  initialScore: number;
}

export interface ActivityInput {
  name: string;
  type: ActivityType;
  status: ActivityStatus;
  description: string;
  outcomes: string;
  link: string;
  startedDate: string | null;
  finishedDate: string | null;
  skills: { skillId: number; weight: Weight }[];
}

export interface ActivityFilters {
  status?: string;
  type?: string;
  topPriority?: string;
}

export const useSkills = () =>
  useQuery({
    queryKey: ["skills"],
    queryFn: () => request<SkillSummary[]>("GET", "/skills"),
  });

export const useSkill = (id: number | null) =>
  useQuery({
    queryKey: ["skill", id],
    queryFn: () => request<SkillDetail>("GET", `/skills/${id}`),
    enabled: id !== null,
  });

export const useActivities = (filters: ActivityFilters) => {
  const qs = new URLSearchParams(
    Object.entries(filters).filter((e): e is [string, string] => Boolean(e[1])),
  ).toString();
  return useQuery({
    queryKey: ["activities", qs],
    queryFn: () =>
      request<ActivityRecord[]>("GET", `/activities${qs ? `?${qs}` : ""}`),
  });
};

export const useActivity = (id: number | null) =>
  useQuery({
    queryKey: ["activity", id],
    queryFn: () => request<ActivityRecord>("GET", `/activities/${id}`),
    enabled: id !== null,
  });

/** Any write can change Scores elsewhere, so every mutation refreshes all cached data. */
function useWrite<TArgs, TResult>(fn: (args: TArgs) => Promise<TResult>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries(),
  });
}

export const useSaveSkill = () =>
  useWrite(({ id, input }: { id?: number; input: SkillInput }) =>
    id
      ? request<SkillDetail>("PUT", `/skills/${id}`, input)
      : request<SkillDetail>("POST", "/skills", input),
  );

export const useSaveActivity = () =>
  useWrite(({ id, input }: { id?: number; input: ActivityInput }) =>
    id
      ? request<ActivityRecord>("PUT", `/activities/${id}`, input)
      : request<ActivityRecord>("POST", "/activities", input),
  );

export const useSetPriority = () =>
  useWrite(
    ({
      kind,
      id,
      topPriority,
    }: {
      kind: "skills" | "activities";
      id: number;
      topPriority: boolean;
    }) => request("PATCH", `/${kind}/${id}`, { topPriority }),
  );

export const useDelete = () =>
  useWrite(({ kind, id }: { kind: "skills" | "activities"; id: number }) =>
    request<void>("DELETE", `/${kind}/${id}`),
  );
