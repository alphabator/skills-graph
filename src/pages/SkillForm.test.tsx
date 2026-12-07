import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { SkillForm } from './SkillForm';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

async function renderNewSkillForm() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/skills/new']}>
        <Routes>
          <Route path="/skills/new" element={<SkillForm />} />
          <Route path="/skills/:id" element={<p>Skill page</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

test('saving a new skill posts the form values and opens the new skill', async () => {
  const fetchMock = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => json(201, { id: 7, name: 'Rust', initialScore: 40 }));
  const screen = await renderNewSkillForm();

  await expect.element(screen.getByRole('heading', { name: 'New skill' })).toBeVisible();
  await screen.getByLabelText('Name', { exact: true }).fill('Rust');
  await screen.getByLabelText('Description', { exact: true }).fill('Systems programming');
  await screen.getByLabelText(/Initial Score/).fill('40');
  await expect.element(screen.getByText('Starts at Beginner')).toBeVisible();

  await screen.getByRole('button', { name: 'Save' }).click();

  await expect.element(screen.getByText('Skill page')).toBeVisible();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe('/api/skills');
  expect(init?.method).toBe('POST');
  expect(JSON.parse(String(init?.body))).toEqual({
    name: 'Rust',
    description: 'Systems programming',
    initialScore: 40,
  });
});

test('Save is disabled while the initial score is outside 0–100', async () => {
  const fetchMock = vi.spyOn(globalThis, 'fetch');
  const screen = await renderNewSkillForm();

  await screen.getByLabelText('Name', { exact: true }).fill('Rust');
  await screen.getByLabelText('Description', { exact: true }).fill('Systems programming');
  await screen.getByLabelText(/Initial Score/).fill('101');

  await expect.element(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  await expect.element(screen.getByText(/Starts at/)).not.toBeInTheDocument();

  await screen.getByLabelText(/Initial Score/).fill('100');
  await expect.element(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  expect(fetchMock).not.toHaveBeenCalled();
});

test('shows the server error and stays on the form when saving fails', async () => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
    json(400, { error: 'Name is required' }),
  );
  const screen = await renderNewSkillForm();

  await screen.getByLabelText('Name', { exact: true }).fill('Rust');
  await screen.getByLabelText('Description', { exact: true }).fill('Systems programming');
  await screen.getByRole('button', { name: 'Save' }).click();

  await expect.element(screen.getByText('Name is required')).toBeVisible();
  await expect.element(screen.getByRole('heading', { name: 'New skill' })).toBeVisible();
});
