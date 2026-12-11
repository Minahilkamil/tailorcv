// @vitest-environment jsdom
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ToastProvider } from './components/Toast';
import { Workspace } from './Workspace';

// The data hooks hit the network; the sign-out flow does not depend on them.
vi.mock('./features/profile/useProfile', async () => {
  const { createSampleProfile } = await import('./data/sampleProfile');
  return {
    useProfile: () => ({
      profile: createSampleProfile(),
      loaded: true,
      loadError: false,
      status: 'saved',
      update: () => {},
      replace: () => {},
      reset: async () => {},
    }),
  };
});
vi.mock('./features/tracker/useApplications', () => ({
  useApplications: () => ({ apps: [], loaded: true, loadError: false, add: () => {}, update: () => {}, setStatus: () => {}, remove: () => {} }),
}));
vi.mock('./features/write/useAnswers', () => ({
  useAnswers: () => ({ answers: [], loaded: true, loadError: false, setAnswers: () => {} }),
}));
vi.mock('./features/cv/useCvs', () => {
  const cv = {
    id: 'cv-1',
    name: 'My CV',
    createdAt: '',
    updatedAt: '',
    jdText: '',
    keywords: null,
    reason: '',
    mode: 'tech',
    bulletIds: null,
    skillOrder: null,
    projectOrder: null,
  };
  return {
    useCvs: () => ({
      loaded: true,
      loadError: false,
      list: [cv],
      active: cv,
      select: () => {},
      create: () => {},
      rename: () => {},
      duplicate: () => {},
      remove: () => {},
      updateActive: () => {},
    }),
  };
});

afterEach(cleanup);

function setup(onLogout = vi.fn()) {
  render(
    <StrictMode>
      <ToastProvider>
        <Workspace email="user@example.com" onLogout={onLogout} />
      </ToastProvider>
    </StrictMode>,
  );
  return { onLogout };
}

describe('sign out flow', () => {
  it('opens the confirmation dialog when Sign out is clicked', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('Cancel closes the dialog', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('Escape closes the dialog', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('confirming signs out and shows the "You have been signed out." toast', async () => {
    const user = userEvent.setup();
    const { onLogout } = setup();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Sign out' }));
    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('You have been signed out.')).toBeTruthy();
  });
});
