import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { listProducts, type Product, productFailure } from '../../api/products';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { NoAccess } from '../../components/NoAccess';
import { SuccessNotice } from '../../components/SuccessNotice';
import { TextField } from '../../components/TextField';
import { DeleteProductModal } from './DeleteProductModal';
import { ProductFormModal } from './ProductFormModal';
import { ProductTable } from './ProductTable';

const PRODUCTS_KEY = 'products';
const SEARCH_DELAY_MS = 300;

type Dialog =
  { kind: 'create' } | { kind: 'edit'; product: Product } | { kind: 'delete'; product: Product };

export function ProdutosPage() {
  const queryClient = useQueryClient();
  const headingRef = useRef<HTMLHeadingElement>(null);

  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const clearSuccess = useCallback(() => setSuccess(null), []);
  const [notFound, setNotFound] = useState(false);
  const [forbidden, setForbidden] = useState(false);

  const list = useQuery({
    queryKey: [PRODUCTS_KEY, search, page],
    queryFn: ({ signal }) => listProducts(search, page, signal),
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

  const reload = () => void queryClient.invalidateQueries({ queryKey: [PRODUCTS_KEY] });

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
    setSuccess('Produto excluído com sucesso');
    if (list.data?.products.length === 1 && page > 0) setPage(page - 1);
    reload();
  }

  function handleNotFound() {
    setDialog(null);
    setNotFound(true);
    reload();
  }

  function handleForbidden() {
    setDialog(null);
    setForbidden(true);
  }

  if (forbidden) {
    return (
      <NoAccess>
        <Button compact type="button" variant="secondary" onClick={() => setForbidden(false)}>
          Voltar para produtos
        </Button>
      </NoAccess>
    );
  }
  if (list.isError && productFailure(list.error).kind === 'forbidden') return <NoAccess />;

  return (
    <>
      <header className="flex flex-col gap-grid-gap tablet:flex-row tablet:items-start tablet:justify-between">
        <div className="flex flex-col gap-title-gap">
          <h1 ref={headingRef} tabIndex={-1} className="text-page-title font-bold outline-none">
            Produtos
          </h1>
          <p className="text-label text-ink-secondary">
            Catálogo dos produtos disponíveis para revenda
          </p>
        </div>
        <Button compact type="button" onClick={() => open({ kind: 'create' })}>
          + Cadastrar produto
        </Button>
      </header>

      {notFound && <Alert>Produto não encontrado</Alert>}

      <div className="w-full tablet:ml-auto tablet:w-search">
        <TextField
          compact
          hideLabel
          type="search"
          label="Buscar por nome ou código"
          placeholder="Buscar por nome ou código"
          autoComplete="off"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
      </div>

      <section
        aria-label="Produtos"
        aria-busy={list.isFetching}
        className="rounded-card border border-line p-card-pad"
      >
        {list.isError && !list.isFetching ? (
          <div className="flex flex-col items-start gap-grid-gap">
            <Alert>Não foi possível carregar os produtos. Tente novamente.</Alert>
            <Button compact type="button" onClick={() => void list.refetch()}>
              Tentar novamente
            </Button>
          </div>
        ) : !list.data ? (
          <p role="status" className="text-label text-ink-secondary">
            Carregando...
          </p>
        ) : list.data.products.length === 0 ? (
          <p role="status" className="text-label text-ink-secondary">
            {search
              ? 'Nenhum produto encontrado para esta busca.'
              : page > 0
                ? 'Não há mais produtos nesta página.'
                : 'Nenhum produto cadastrado.'}
          </p>
        ) : (
          <ProductTable
            products={list.data.products}
            selectedId={dialog?.kind === 'edit' ? dialog.product.id : undefined}
            onEdit={(product) => open({ kind: 'edit', product })}
            onDelete={(product) => open({ kind: 'delete', product })}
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
        <ProductFormModal
          product={dialog.kind === 'edit' ? dialog.product : undefined}
          onClose={() => setDialog(null)}
          onSaved={() =>
            handleSaved(
              dialog.kind === 'edit'
                ? 'Produto alterado com sucesso'
                : 'Produto cadastrado com sucesso',
            )
          }
          onForbidden={handleForbidden}
          onNotFound={handleNotFound}
        />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteProductModal
          product={dialog.product}
          onClose={() => setDialog(null)}
          onDeleted={handleDeleted}
          onForbidden={handleForbidden}
          onNotFound={handleNotFound}
        />
      )}
    </>
  );
}
