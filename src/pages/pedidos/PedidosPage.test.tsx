import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import { App, createQueryClient } from '../../App';
import { json, stubApi } from '../../test/api';

const LOGOUT = '/api/v1/auth/logout';

function open() {
  render(
    <MemoryRouter initialEntries={['/pedidos']}>
      <App queryClient={createQueryClient()} />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

test('Sair encerra a sessão na API e volta ao login', async () => {
  const api = stubApi({ loggedIn: true });
  const user = open();
  await user.click(await screen.findByRole('button', { name: 'Sair' }));

  expect(await screen.findByRole('heading', { name: 'Entrar na sua conta' })).toBeVisible();
  expect(api.calls(LOGOUT)).toHaveLength(1);
  expect(api.calls(LOGOUT)[0]?.[1]).toMatchObject({ method: 'POST', credentials: 'include' });
});

test.each([
  ['500', () => json(500)],
  ['sem rede', () => Promise.reject(new TypeError('Failed to fetch'))],
])('falha ao sair (%s) avisa e mantém a pessoa na página', async (_name, logout) => {
  stubApi({ loggedIn: true, logout });
  const user = open();
  await user.click(await screen.findByRole('button', { name: 'Sair' }));

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Não foi possível sair agora. Tente novamente.',
  );
  expect(screen.getByRole('button', { name: 'Sair' })).toBeEnabled();
});
