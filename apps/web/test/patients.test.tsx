import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { beforeEach, expect, test, vi } from 'vitest';

import { Toaster } from '@/components/ui/sonner';
import type { Patient } from '@/patients/patient';
import { PatientDetails } from '@/patients/patient-details';
import { PatientList } from '@/patients/patient-list';
import { PatientWorkspace } from '@/patients/patient-workspace';

const navigation = vi.hoisted(() => ({ path: '/patients', replace: vi.fn() }));
vi.mock('next/navigation', async () => {
  const { useSyncExternalStore } = await import('react');
  const subscribe = (onChange: () => void) => {
    const replaceState = window.history.replaceState.bind(window.history);
    window.history.replaceState = (...args) => {
      replaceState(...args);
      onChange();
    };
    return () => {
      window.history.replaceState = replaceState;
    };
  };
  return {
    useParams: () => {
      const [, , id] = navigation.path.split('/');
      return { id };
    },
    usePathname: () => navigation.path,
    useRouter: () => navigation,
    useSearchParams: () =>
      new URLSearchParams(
        useSyncExternalStore(subscribe, () => window.location.search),
      ),
  };
});

const ada: Patient = {
  id: 'ada',
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  phoneNumber: '+442079460000',
  dob: '1985-12-10',
  version: 3,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const grace = {
  firstName: 'Grace',
  lastName: 'Hopper',
  email: 'grace@example.com',
  phoneNumber: '+442079460001',
  dob: '1990-05-04',
};

let patients: Patient[];
let total: number | undefined;
let listFailure: Response | undefined;
let writes: { method: string; path: string; body?: unknown }[];
let listRequests: URLSearchParams[];
let listIsReady: Promise<void>;
let answerWrite: (status: number, body: unknown) => void;

beforeEach(() => {
  toast.dismiss();
  navigation.path = '/patients';
  window.history.replaceState(null, '', '/patients');
  navigation.replace.mockClear();
  patients = [ada];
  total = undefined;
  listFailure = undefined;
  writes = [];
  listRequests = [];
  listIsReady = Promise.resolve();
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    if (method !== 'GET') {
      const body = init?.body
        ? (JSON.parse(init.body as string) as unknown)
        : undefined;
      writes.push({ method, path, body });
      return new Promise<Response>((resolve) => {
        answerWrite = (status, answer) =>
          resolve(Response.json(answer, { status }));
      });
    }
    const url = new URL(path, 'http://localhost');
    if (url.pathname !== '/api/patients') return Response.json(patients[0]);
    listRequests.push(url.searchParams);
    await listIsReady;
    if (listFailure) return listFailure;
    return Response.json({
      data: patients,
      page: Number(url.searchParams.get('page')),
      limit: Number(url.searchParams.get('limit')),
      total: total ?? patients.length,
    });
  });
});

function renderInWorkspace(page: ReactNode, canEdit = true) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: 0, retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <PatientWorkspace canEdit={canEdit}>
        <main tabIndex={-1}>{page}</main>
      </PatientWorkspace>
      <Toaster />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

async function renderList({ canEdit = true } = {}) {
  const user = renderInWorkspace(<PatientList />, canEdit);
  await screen.findByText('Showing: 1–1 of 1');
  return user;
}

const failure = (statusCode: number, code: string, message: string) =>
  [statusCode, { statusCode, code, message }] as const;

const shownPages = () =>
  [...screen.getByRole('navigation', { name: 'Pages' }).children]
    .map((item) => item.textContent)
    .filter(Boolean)
    .join(' ');

async function addGrace(user: UserEvent) {
  await user.click(screen.getByRole('button', { name: 'Add patient' }));
  const form = await screen.findByRole('dialog');
  await user.type(within(form).getByLabelText('First name'), 'Grace');
  await user.type(within(form).getByLabelText('Last name'), 'Hopper');
  await user.type(within(form).getByLabelText('Email'), 'grace@example.com');
  await user.type(within(form).getByLabelText('Phone'), '+44 20 7946 0001');
  await user.type(within(form).getByLabelText('Date of birth'), '1990-05-04');
  await user.click(within(form).getByRole('button', { name: 'Add patient' }));
}

async function changeFirstName(
  user: ReturnType<typeof userEvent.setup>,
  name: string,
) {
  await user.click(screen.getByRole('button', { name: 'Edit Ada Lovelace' }));
  const field = await screen.findByLabelText('First name');
  await user.clear(field);
  await user.type(field, name);
  await user.click(screen.getByRole('button', { name: 'Save changes' }));
}

test('shows an edit at once, then puts the old row back if saving fails', async () => {
  const user = await renderList();
  await changeFirstName(user, 'Augusta');

  expect(await screen.findByRole('cell', { name: 'Augusta' })).toBeTruthy();
  expect(writes).toMatchObject([
    {
      method: 'PUT',
      path: '/api/patients/ada',
      body: { firstName: 'Augusta', version: 3 },
    },
  ]);

  answerWrite(...failure(503, 'SIMULATED_FAILURE', 'Please try again'));

  const form = await screen.findByRole('dialog');
  expect(within(form).getByRole('alert').textContent).toContain('Not saved');
  expect(
    within(form).getByLabelText<HTMLInputElement>('First name').value,
  ).toBe('Augusta');
  expect(screen.getByText('Ada', { selector: 'tbody *' })).toBeTruthy();
  expect(screen.queryByText('Augusta', { selector: 'tbody *' })).toBeNull();
});

test('turns on Save changes only while something is different', async () => {
  const user = await renderList();
  await user.click(screen.getByRole('button', { name: 'Edit Ada Lovelace' }));
  const field = await screen.findByLabelText('First name');
  const save = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Save changes',
  });

  expect(save.disabled).toBe(true);
  await user.type(field, ' ');
  expect(save.disabled).toBe(true);
  await user.type(field, 'm');
  expect(save.disabled).toBe(false);
  await user.type(field, '{Backspace}{Enter}');
  expect(save.disabled).toBe(true);
  expect(writes).toEqual([]);
});

test('sends a failed edit again with the same details', async () => {
  const user = await renderList();
  await changeFirstName(user, 'Augusta');
  answerWrite(...failure(503, 'SIMULATED_FAILURE', 'Please try again'));

  await screen.findByRole('dialog');
  await user.click(screen.getByRole('button', { name: 'Save changes' }));
  await waitFor(() => expect(writes).toHaveLength(2));
  expect(writes[1]).toEqual(writes[0]);

  patients = [{ ...ada, firstName: 'Augusta', version: 4 }];
  answerWrite(200, patients[0]);
  expect(await screen.findByText('Augusta Lovelace updated')).toBeTruthy();
});

test('opens one form when Add patient is clicked twice', async () => {
  const user = await renderList();
  const add = screen.getByRole('button', { name: 'Add patient' });
  fireEvent.click(add);
  fireEvent.click(add);

  await user.click(await screen.findByRole('button', { name: 'Cancel' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test('reopens a failed edit after the window opened since then is closed', async () => {
  const user = await renderList();
  await changeFirstName(user, 'Augusta');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await user.click(screen.getByRole('button', { name: 'Add patient' }));
  await screen.findByRole('dialog', { name: 'Add patient' });

  answerWrite(...failure(503, 'SIMULATED_FAILURE', 'Please try again'));
  await screen.findByText('Ada', { selector: 'tbody *' });
  expect(screen.queryByText(/Not saved/)).toBeNull();

  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  const form = await screen.findByRole('dialog', { name: 'Edit Ada Lovelace' });
  expect(within(form).getByRole('alert').textContent).toContain('Not saved');
});

test('loads the latest details after someone else changed the patient', async () => {
  const user = await renderList();
  await changeFirstName(user, 'Augusta');
  patients = [{ ...ada, firstName: 'Adeline', version: 4 }];
  answerWrite(...failure(409, 'PATIENT_CHANGED', 'Someone changed this'));

  await user.click(
    await screen.findByRole('button', { name: 'Load latest details' }),
  );
  const field = await screen.findByDisplayValue('Adeline');
  await user.type(field, 'e');
  await user.click(screen.getByRole('button', { name: 'Save changes' }));
  await waitFor(() =>
    expect(writes[1]?.body).toMatchObject({
      firstName: 'Adelinee',
      version: 4,
    }),
  );
});

test('removes a deleted patient at once, then brings it back if deleting fails', async () => {
  const user = await renderList();
  await user.click(screen.getByRole('button', { name: 'Delete Ada Lovelace' }));
  await user.click(await screen.findByRole('button', { name: 'Delete' }));

  expect(await screen.findByText('No patients yet')).toBeTruthy();
  answerWrite(...failure(503, 'SIMULATED_FAILURE', 'Please try again'));

  expect(await screen.findByText(/Ada Lovelace was not deleted/)).toBeTruthy();
  expect(screen.getByText('Showing: 1–1 of 1')).toBeTruthy();
});

test('shows the latest details when a delete is refused, then deletes that version', async () => {
  const user = await renderList();
  await user.click(screen.getByRole('button', { name: 'Delete Ada Lovelace' }));
  await user.click(await screen.findByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(writes).toHaveLength(1));

  patients = [{ ...ada, firstName: 'Adeline', version: 4 }];
  answerWrite(...failure(409, 'PATIENT_CHANGED', 'Someone changed this'));
  await user.click(
    await screen.findByRole('button', { name: 'Delete Adeline Lovelace' }),
  );
  await user.click(await screen.findByRole('button', { name: 'Delete' }));

  await waitFor(() =>
    expect(writes.map(({ path }) => path)).toEqual([
      '/api/patients/ada?version=3',
      '/api/patients/ada?version=4',
    ]),
  );
});

test('puts a taken email error on the email field of a new patient', async () => {
  const user = await renderList();
  await user.click(screen.getByRole('button', { name: 'Add patient' }));
  const form = await screen.findByRole('dialog');
  const submit = within(form).getByRole('button', { name: 'Add patient' });

  await user.click(submit);
  expect(await within(form).findByText('Enter a first name')).toBeTruthy();
  expect(writes).toHaveLength(0);

  await user.type(within(form).getByLabelText('First name'), 'Grace');
  await user.type(within(form).getByLabelText('Last name'), 'Hopper');
  await user.type(within(form).getByLabelText('Email'), 'taken@example.com');
  await user.type(within(form).getByLabelText('Phone'), '+44 20 7946 0001');
  await user.type(within(form).getByLabelText('Date of birth'), '1990-05-04');
  await user.dblClick(submit);

  expect(await screen.findByText('Showing: 1–2 of 2')).toBeTruthy();
  expect(writes).toHaveLength(1);

  answerWrite(...failure(409, 'EMAIL_TAKEN', 'This email is already used'));
  const email = await screen.findByLabelText('Email');
  expect(email.getAttribute('aria-invalid')).toBe('true');
  await waitFor(() => expect(document.activeElement).toBe(email));
  expect(screen.getByText('This email is already used')).toBeTruthy();
});

test('hides changes from people who can only view', async () => {
  await renderList({ canEdit: false });
  expect(
    screen
      .getByRole('link', { name: 'View Ada Lovelace' })
      .getAttribute('href'),
  ).toBe('/patients/ada');
  renderInWorkspace(<PatientDetails id="ada" />, false);
  await screen.findByRole('heading', { name: 'Ada Lovelace' });
  expect(
    screen.queryByRole('button', { name: /^(add |edit|delete)/i }),
  ).toBeNull();
});

test('changes the number of rows per page and goes back to page 1', async () => {
  const user = await renderList();
  await user.click(screen.getByRole('button', { name: 'Rows per page: 10' }));
  await user.click(await screen.findByRole('menuitemradio', { name: '50' }));
  await waitFor(() =>
    expect(listRequests.at(-1)?.toString()).toContain('page=1&limit=50'),
  );
});

test('shows the newest patients first by default', async () => {
  window.history.replaceState(null, '', '/patients');
  await renderList();
  expect(Object.fromEntries(listRequests[0]!)).toMatchObject({
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
});

test('opens the page, size and order given in the address', async () => {
  window.history.replaceState(
    null,
    '',
    '/patients?page=abc&limit=25&sortBy=dob&sortOrder=desc',
  );
  await renderList();
  expect(Object.fromEntries(listRequests[0]!)).toEqual({
    search: '',
    page: '1',
    limit: '25',
    sortBy: 'dob',
    sortOrder: 'desc',
  });
});

test('keeps the page buttons, turned off, when everything fits on one page', async () => {
  await renderList();
  expect(shownPages()).toBe('1');
  for (const name of ['Previous page', 'Next page']) {
    const button = screen.getByRole('button', { name });
    expect(button.getAttribute('aria-disabled')).toBe('true');
  }
});

test.each([
  { page: 1, pages: '1 2 3 … 10' },
  { page: 5, pages: '1 … 5 … 10' },
  { page: 9, pages: '1 … 8 9 10' },
])('shows pages $pages when page $page is open', async ({ page, pages }) => {
  total = 96;
  window.history.replaceState(null, '', `/patients?page=${page}`);
  renderInWorkspace(<PatientList />);
  await screen.findByText(/of 96$/);

  expect(shownPages()).toBe(pages);
  expect(screen.getByRole('button', { current: 'page' }).textContent).toBe(
    String(page),
  );
});

test('opens the page whose number is clicked', async () => {
  total = 96;
  const user = renderInWorkspace(<PatientList />);
  await screen.findByText(/of 96$/);
  await user.click(screen.getByRole('button', { name: 'Page 10' }));
  await waitFor(() => expect(listRequests.at(-1)?.get('page')).toBe('10'));
});

test('moves back a page after the last row on it is deleted', async () => {
  total = 11;
  window.history.replaceState(null, '', '/patients?page=2');
  const user = renderInWorkspace(<PatientList />);
  await screen.findByText('Showing: 11–11 of 11');

  await user.click(screen.getByRole('button', { name: 'Delete Ada Lovelace' }));
  await user.click(await screen.findByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(writes).toHaveLength(1));
  patients = [];
  total = 10;
  answerWrite(200, { ok: true });

  await waitFor(() => expect(listRequests.at(-1)?.get('page')).toBe('1'));
  expect(window.location.search).toContain('page=1');
});

test('explains that the list could not load, then loads it on a second try', async () => {
  const [status, body] = failure(
    503,
    'SERVICE_UNAVAILABLE',
    'Please try again',
  );
  listFailure = Response.json(body, { status });
  const user = renderInWorkspace(<PatientList />);
  expect(await screen.findByText("Couldn't load patients")).toBeTruthy();

  listFailure = undefined;
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Showing: 1–1 of 1')).toBeTruthy();
});

test('shows loading, not an empty list, after clearing a search', async () => {
  const user = await renderList();
  patients = [];
  await user.type(screen.getByLabelText('Search patients'), 'nobody');
  const clear = await screen.findByRole('button', { name: 'Clear search' });

  let finishLoading = () => {};
  listIsReady = new Promise((resolve) => {
    finishLoading = resolve;
  });
  patients = [ada];
  await user.click(clear);

  expect(await screen.findByText('Loading patients…')).toBeTruthy();
  expect(screen.queryByText('No patients yet')).toBeNull();
  finishLoading();
  expect(await screen.findByText('Showing: 1–1 of 1')).toBeTruthy();
});

test('keeps an unsaved new patient in the list when another change reloads it', async () => {
  const user = await renderList();
  await addGrace(user);
  expect(await screen.findByText('Hopper')).toBeTruthy();

  await changeFirstName(user, 'Augusta');
  await waitFor(() => expect(writes).toHaveLength(2));
  patients = [{ ...ada, firstName: 'Augusta', version: 4 }];
  const loadsBefore = listRequests.length;
  answerWrite(200, patients[0]);

  await waitFor(() => expect(listRequests.length).toBeGreaterThan(loadsBefore));
  expect(await screen.findByText('Augusta')).toBeTruthy();
  expect(screen.getByText('Hopper')).toBeTruthy();
  expect(screen.getByText('Showing: 1–2 of 2')).toBeTruthy();
});

test.each([
  { view: 'a search', address: '/patients', search: 'love' },
  { view: 'another order', address: '/patients?sortBy=lastName&sortOrder=asc' },
  { view: 'another page', address: '/patients?page=2' },
])(
  'leaves a new patient out of $view until the list reloads',
  async ({ address, search }) => {
    total = 11;
    window.history.replaceState(null, '', address);
    const user = renderInWorkspace(<PatientList />);
    await screen.findByText(/of 11$/);
    if (search) {
      await user.type(screen.getByLabelText('Search patients'), search);
      await waitFor(() =>
        expect(listRequests.at(-1)?.get('search')).toBe(search),
      );
    }

    await addGrace(user);
    await waitFor(() => expect(writes).toHaveLength(1));
    expect(screen.queryByText('Hopper')).toBeNull();

    listIsReady = new Promise(() => {});
    answerWrite(201, { ...ada, ...grace, id: 'grace', version: 1 });
    expect(await screen.findByText('Grace Hopper added')).toBeTruthy();
    expect(screen.queryByText('Hopper')).toBeNull();
    expect(screen.getByText('Lovelace')).toBeTruthy();
  },
);

test('keeps to the page size when a new patient is added', async () => {
  patients = Array.from({ length: 10 }, (_, index) => ({
    ...ada,
    id: `patient-${index}`,
    lastName: `Lovelace ${index}`,
    email: `ada${index}@example.com`,
  }));
  const user = renderInWorkspace(<PatientList />);
  await screen.findByText('Showing: 1–10 of 10');
  await addGrace(user);

  expect(await screen.findByText('Showing: 1–10 of 11')).toBeTruthy();
  expect(screen.getByText('Hopper')).toBeTruthy();
  expect(screen.queryByText('Lovelace 9')).toBeNull();

  listIsReady = new Promise(() => {});
  answerWrite(201, { ...ada, ...grace, id: 'grace', version: 1 });
  expect(await screen.findByText('Grace Hopper added')).toBeTruthy();
  expect(screen.getByText('Showing: 1–10 of 11')).toBeTruthy();
});

test('undoes a failed edit on the details page', async () => {
  const user = renderInWorkspace(<PatientDetails id="ada" />);
  await user.click(await screen.findByRole('button', { name: 'Edit' }));
  const field = await screen.findByLabelText('First name');
  await user.clear(field);
  await user.type(field, 'Augusta');
  await user.click(screen.getByRole('button', { name: 'Save changes' }));
  expect(await screen.findByText('Augusta Lovelace')).toBeTruthy();

  answerWrite(...failure(503, 'SIMULATED_FAILURE', 'Please try again'));
  expect(await screen.findByRole('dialog')).toBeTruthy();
  expect(screen.getByText('Ada Lovelace')).toBeTruthy();
});

test('returns to the list after deleting from the details page', async () => {
  navigation.path = '/patients/ada';
  const user = renderInWorkspace(<PatientDetails id="ada" />);
  await user.click(await screen.findByRole('button', { name: 'Delete' }));
  const dialog = await screen.findByRole('alertdialog');
  await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

  expect(navigation.replace).toHaveBeenCalledWith('/patients');
  expect(writes).toMatchObject([
    { method: 'DELETE', path: '/api/patients/ada?version=3' },
  ]);
});
