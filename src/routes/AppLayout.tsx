import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Alert } from '../components/Alert';
import { Avatar } from '../components/Avatar';
import { OrdersIcon, ProductsIcon, ResellersIcon, SignOutIcon } from '../components/icons';
import { useSession, useSignOut } from '../session/session';
import { HOME_PATH } from './safeNextPath';

export const PRODUCTS_PATH = '/produtos';
export const RESELLERS_PATH = '/revendedores';

const LINKS = [
  { to: HOME_PATH, label: 'Pedidos', Icon: OrdersIcon },
  { to: RESELLERS_PATH, label: 'Revendedores', Icon: ResellersIcon },
  { to: PRODUCTS_PATH, label: 'Produtos', Icon: ProductsIcon },
];

const ITEM =
  'flex min-h-control-compact min-w-touch shrink-0 items-center justify-center gap-cell-x rounded-control px-field-gap text-label focus-visible:outline focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-accent tablet:justify-start tablet:px-cell-x';
/** No tablet o menu é uma faixa só de ícones; o nome continua para leitores de tela. */
const ITEM_LABEL = 'tablet:sr-only desktop:not-sr-only';
const ITEM_ICON = 'hidden tablet:block';

/** Menu e área de conteúdo das telas internas. */
export function AppLayout() {
  const { data: user } = useSession();
  const signOut = useSignOut();
  const [leaving, setLeaving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleSignOut() {
    setFailed(false);
    setLeaving(true);
    try {
      await signOut();
    } catch {
      setFailed(true);
    } finally {
      setLeaving(false);
    }
  }

  return (
    <div className="min-h-screen tablet:flex">
      <aside className="sticky top-0 z-nav flex items-center gap-label-gap border-b border-line bg-surface px-cell-x py-label-gap tablet:h-screen tablet:w-nav-strip tablet:shrink-0 tablet:flex-col tablet:items-stretch tablet:gap-modal-pad tablet:overflow-y-auto tablet:border-b-0 tablet:border-r tablet:px-nav-strip-pad tablet:pb-page-x tablet:pt-modal-pad desktop:w-nav desktop:px-nav-pad">
        <p className="text-nav-logo font-bold text-accent tablet:text-center desktop:px-label-gap desktop:text-left">
          <span className="tablet:hidden desktop:inline">Pedix</span>
          <span aria-hidden="true" className="hidden tablet:inline desktop:hidden">
            P
          </span>
        </p>
        {/* No celular, os links que não couberem rolam dentro do menu; a página nunca rola.
            A folga em volta evita cortar o contorno de foco. */}
        <nav
          aria-label="Menu principal"
          className="-m-title-gap flex min-w-0 overflow-x-auto p-title-gap tablet:m-0 tablet:flex-col tablet:gap-title-gap tablet:overflow-x-visible tablet:p-0"
        >
          {LINKS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={label}
              className={({ isActive }) =>
                `${ITEM} ${isActive ? 'bg-selection font-semibold text-accent' : 'text-ink-panel'}`
              }
            >
              <span className={ITEM_ICON}>
                <Icon />
              </span>
              <span className={ITEM_LABEL}>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex flex-col gap-grid-gap tablet:ml-0 tablet:mt-auto">
          <button
            type="button"
            title="Sair"
            disabled={leaving}
            aria-busy={leaving}
            onClick={() => void handleSignOut()}
            className={`${ITEM} text-ink-panel disabled:cursor-not-allowed`}
          >
            <span className={ITEM_ICON}>
              <SignOutIcon />
            </span>
            <span className={ITEM_LABEL}>{leaving ? 'Saindo...' : 'Sair'}</span>
          </button>
          {user && (
            <div className="hidden items-center gap-cell-x tablet:flex tablet:justify-center desktop:justify-start desktop:px-label-gap">
              <Avatar name={user.username} />
              <span className="min-w-0 truncate text-caption font-semibold tablet:sr-only desktop:not-sr-only">
                {user.username}
              </span>
            </div>
          )}
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-modal-pad px-page-mobile-x py-modal-pad tablet:p-page-x">
        {failed && <Alert>Não foi possível sair agora. Tente novamente.</Alert>}
        <Outlet />
      </main>
    </div>
  );
}
