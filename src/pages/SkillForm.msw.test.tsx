import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw/http";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect } from "vitest";
import { render } from "vitest-browser-react";
import { test } from "../test/msw-test";
import { SkillForm } from "./SkillForm";

// Same three tests as SkillForm.test.tsx, but the network is MSW instead of a
// stubbed `fetch`. The component and `api.ts` run unmodified against handlers.

async function renderNewSkillForm() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/skills/new"]}>
        <Routes>
          <Route path="/skills/new" element={<SkillForm />} />
          <Route path="/skills/:id" element={<p>Skill page</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

test("saving a new skill posts the form values and opens the new skill", async ({
  skillApi,
}) => {
  const screen = await renderNewSkillForm();

  await expect
    .element(screen.getByRole("heading", { name: "New skill" }))
    .toBeVisible();
  await screen.getByLabelText("Name", { exact: true }).fill("Rust");
  await screen
    .getByLabelText("Description", { exact: true })
    .fill("Systems programming");
  await screen.getByLabelText(/Initial Score/).fill("40");
  await expect.element(screen.getByText("Starts at Beginner")).toBeVisible();

  await screen.getByRole("button", { name: "Save" }).click();

  await expect.element(screen.getByText("Skill page")).toBeVisible();
  // Assert on what the "server" stored, not on how fetch was called.
  expect(skillApi.skills).toHaveLength(1);
  expect(skillApi.skills[0]).toMatchObject({
    name: "Rust",
    description: "Systems programming",
    initialScore: 40,
  });
});

test("Save is disabled while the initial score is outside 0–100", async ({
  skillApi,
}) => {
  const screen = await renderNewSkillForm();

  await screen.getByLabelText("Name", { exact: true }).fill("Rust");
  await screen
    .getByLabelText("Description", { exact: true })
    .fill("Systems programming");
  await screen.getByLabelText(/Initial Score/).fill("101");

  await expect
    .element(screen.getByRole("button", { name: "Save" }))
    .toBeDisabled();
  await expect.element(screen.getByText(/Starts at/)).not.toBeInTheDocument();

  await screen.getByLabelText(/Initial Score/).fill("100");
  await expect
    .element(screen.getByRole("button", { name: "Save" }))
    .toBeEnabled();
  expect(skillApi.skills).toHaveLength(0);
});

test("shows the server error and stays on the form when saving fails", async ({
  worker,
  skillApi,
}) => {
  // Override just this endpoint for this test; it is reset afterwards.
  worker.use(
    http.post("/api/skills", () =>
      HttpResponse.json({ error: "Name is required" }, { status: 400 }),
    ),
  );
  const screen = await renderNewSkillForm();

  await screen.getByLabelText("Name", { exact: true }).fill("Rust");
  await screen
    .getByLabelText("Description", { exact: true })
    .fill("Systems programming");
  await screen.getByRole("button", { name: "Save" }).click();

  await expect.element(screen.getByText("Name is required")).toBeVisible();
  await expect
    .element(screen.getByRole("heading", { name: "New skill" }))
    .toBeVisible();
  expect(skillApi.skills).toHaveLength(0);
});
