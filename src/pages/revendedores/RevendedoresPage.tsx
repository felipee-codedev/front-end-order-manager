import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { listResellers, type Reseller, resellerFailure } from '../../api/resellers';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { FilterPills } from '../../components/FilterPills';
import { NoAccess } from '../../components/NoAccess';
import { SuccessNotice } from '../../components/SuccessNotice';
import { TextField } from '../../components/TextField';
import { DeleteResellerModal } from './DeleteResellerModal';
import { ResellerFormModal } from './ResellerFormModal';
import { ResellerTable } from './ResellerTable';

const RESELLERS_KEY = 'resellers';
const SEARCH_DELAY_MS = 300;

type StatusFilter = 'todos' | 'ativos' | 'inativos';

const STATUS_FILTERS: readonly { value: StatusFilter; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'ativos', label: 'Ativos' },
  { value: 'inativos', label: 'Inativos' },
];

/** Mensagem do 403 de cada ação. */
const FORBIDDEN = {
  create: 'Sem permissão para cadastrar revendedor',
  edit: 'Sem permissão para editar revendedor',
  delete: 'Sem permissão para excluir',
};

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; reseller: Reseller }
  | { kind: 'delete'; reseller: Reseller };

export function RevendedoresPage() {
  const queryClient = useQueryClient();
  const headingRef = useRef<HTMLHeadingElement>(null);

  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('todos');
  const [page, setPage] = useState(0);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const clearSuccess = useCallback(() => setSuccess(null), []);
  const [notFound, setNotFound] = useState(false);
  const [forbidden, setForbidden] = useState<string | null>(null);

  const list = useQuery({
    queryKey: [RESELLERS_KEY, search, status, page],
    queryFn: ({ signal }) =>
      listResellers(
        { search, active: status === 'todos' ? null : status === 'ativos' },
        page,
        signal,
      ),
    placeholderData: keepPreviousData,
  });

  // Espera a pessoa parar de digitar antes de consultar a API.
  useEffect(() => {
    const next = searchText.trim();
    if (next === search) return;
    const timer = setTimeout(() => {
      setSearch(next);
      setPage(0);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchText, search]);

  const reload = () => void queryClient.invalidateQueries({ queryKey: [RESELLERS_KEY] });

  function open(next: Dialog) {
    setNotFound(false);
    setSuccess(null);
    setDialog(next);
  }

  function handleSaved(message: string) {
    setDialog(null);
    setSuccess(message);
    reload();
  }

  function handleDeleted() {
    // O botão de origem some com a linha: o foco vai para o título.
    flushSync(() => setDialog(null));
    headingRef.current?.focus();
    setSuccess('Revendedor excluído com sucesso');
    if (list.data?.resellers.length === 1 && page > 0) setPage(page - 1);
    reload();
  }

  function handleNotFound() {
    setDialog(null);
    setNotFound(true);
    reload();
  }

  function handleForbidden(message: string) {
    setDialog(null);
    setForbidden(message);
  }

  if (forbidden) {
    return (
      <NoAccess message={forbidden}>
        <Button compact type="button" variant="secondary" onClick={() => setForbidden(null)}>
          Voltar para revendedores
        </Button>
      </NoAccess>
    );
  }
  if (list.isError && resellerFailure(list.error).kind === 'forbidden') return <NoAccess />;

  return (
    <>
      <header className="flex flex-col gap-grid-gap tablet:flex-row tablet:items-start tablet:justify-between">
        <div className="flex flex-col gap-title-gap">
          <h1 ref={headingRef} tabIndex={-1} className="text-page-title font-bold outline-none">
            Revendedores
          </h1>
          <p className="text-label text-ink-secondary">
            Cadastre e gerencie quem revende seus produtos
          </p>
        </div>
        <Button compact type="button" onClick={() => open({ kind: 'create' })}>
          + Cadastrar revendedor
        </Button>
      </header>

      {notFound && <Alert>Revendedor inexistente</Alert>}

      <div className="flex flex-col gap-grid-gap tablet:flex-row tablet:items-start tablet:justify-between">
        <FilterPills
          label="Filtrar por situação"
          options={STATUS_FILTERS}
          value={status}
          onChange={(next) => {
            setStatus(next);
            setPage(0);
          }}
        />
        <div className="w-full tablet:w-search">
          <TextField
            compact
            hideLabel
            type="search"
            label="Buscar por nome"
            placeholder="Buscar por nome"
            autoComplete="off"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </div>
      </div>

      <section
        aria-label="Revendedores"
        aria-busy={list.isFetching}
        className="rounded-card border border-line p-card-pad"
      >
        {list.isError && !list.isFetching ? (
          <div className="flex flex-col items-start gap-grid-gap">
            <Alert>Não foi possível carregar os revendedores. Tente novamente.</Alert>
            <Button compact type="button" onClick={() => void list.refetch()}>
              Tentar novamente
            </Button>
          </div>
        ) : !list.data ? (
          <p role="status" className="text-label text-ink-secondary">
            Carregando...
          </p>
        ) : list.data.resellers.length === 0 ? (
          <p role="status" className="text-label text-ink-secondary">
            {page > 0
              ? 'Não há mais revendedores nesta página.'
              : search || status !== 'todos'
                ? 'Nenhum revendedor encontrado.'
                : 'Nenhum revendedor cadastrado.'}
          </p>
        ) : (
          <ResellerTable
            resellers={list.data.resellers}
            selectedId={dialog?.kind === 'edit' ? dialog.reseller.id : undefined}
            onEdit={(reseller) => open({ kind: 'edit', reseller })}
            onDelete={(reseller) => open({ kind: 'delete', reseller })}
          />
        )}
      </section>

      {list.data && (page > 0 || list.data.hasNext) && (
        <nav aria-label="Páginas" className="flex gap-cell-x tablet:justify-end">
          <Button
            compact
            type="button"
            variant="secondary"
            disabled={page === 0 || list.isPlaceholderData}
            onClick={() => setPage(page - 1)}
          >
            Anterior
          </Button>
          <Button
            compact
            type="button"
            variant="secondary"
            disabled={!list.data.hasNext || list.isPlaceholderData}
            onClick={() => setPage(page + 1)}
          >
            Próxima
          </Button>
        </nav>
      )}

      <SuccessNotice message={success} onExpire={clearSuccess} />

      {(dialog?.kind === 'create' || dialog?.kind === 'edit') && (
        <ResellerFormModal
          reseller={dialog.kind === 'edit' ? dialog.reseller : undefined}
          onClose={() => setDialog(null)}
          onSaved={() =>
            handleSaved(
              dialog.kind === 'edit'
                ? 'Revendedor alterado com sucesso'
                : 'Revendedor cadastrado com sucesso',
            )
          }
          onForbidden={() => handleForbidden(FORBIDDEN[dialog.kind])}
          onNotFound={handleNotFound}
        />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteResellerModal
          reseller={dialog.reseller}
          onClose={() => setDialog(null)}
          onDeleted={handleDeleted}
          onForbidden={() => handleForbidden(FORBIDDEN.delete)}
          onNotFound={handleNotFound}
        />
      )}
    </>
  );
}
