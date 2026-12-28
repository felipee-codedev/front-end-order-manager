import { type FormEvent, useRef, useState } from 'react';
import {
  createProduct,
  type Product,
  type ProductFailure,
  productFailure,
  updateProduct,
} from '../../api/products';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Modal, ModalFooter } from '../../components/Modal';
import { SelectField } from '../../components/SelectField';
import { TextArea } from '../../components/TextArea';
import { TextField } from '../../components/TextField';
import { centsToInput } from '../../format/money';
import {
  CATEGORIES,
  type FieldErrors,
  FIELD_ORDER,
  INVALID,
  type ProductField,
  readProductForm,
} from './validation';

const GENERIC_FAILURE = 'Não foi possível salvar o produto agora. Tente novamente.';

function rejectedFields(failure: ProductFailure): FieldErrors {
  if (failure.kind === 'name-taken') return { name: 'Nome do produto já cadastrado' };
  if (failure.kind === 'code-taken') return { code: 'Código do produto já cadastrado' };
  if (failure.kind !== 'invalid') return {};
  return Object.fromEntries(
    Object.entries(INVALID).filter(([field]) => failure.fields.includes(field as ProductField)),
  );
}

interface ProductFormModalProps {
  /** Produto em edição; sem ele, o modal cadastra um novo. */
  product?: Product;
  onClose: () => void;
  onSaved: () => void;
  onForbidden: () => void;
  onNotFound: () => void;
}

export function ProductFormModal({
  product,
  onClose,
  onSaved,
  onForbidden,
  onNotFound,
}: ProductFormModalProps) {
  const inFlight = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  function showFieldErrors(form: HTMLFormElement, errors: FieldErrors): boolean {
    setFieldErrors(errors);
    const invalid = new Map(Object.entries(errors));
    const first = FIELD_ORDER.find((field) => invalid.has(field));
    if (!first) return false;
    form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    return true;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;

    const form = event.currentTarget;
    const result = readProductForm(new FormData(form));
    setFormError(null);
    if (!result.ok) {
      showFieldErrors(form, result.errors);
      return;
    }

    inFlight.current = true;
    setFieldErrors({});
    setSubmitting(true);
    try {
      if (product) await updateProduct(product.id, result.input);
      else await createProduct(result.input);
      onSaved();
    } catch (error) {
      const failure = productFailure(error);
      if (failure.kind === 'forbidden') onForbidden();
      else if (failure.kind === 'not-found' && product) onNotFound();
      else if (!showFieldErrors(form, rejectedFields(failure))) setFormError(GENERIC_FAILURE);
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  const clearError = (field: ProductField) => () =>
    setFieldErrors((errors) => ({ ...errors, [field]: undefined }));

  return (
    <Modal
      title={product ? 'Editar produto' : 'Novo produto'}
      description={product ? 'Altere os dados do produto.' : 'Adicione um produto ao catálogo.'}
      busy={submitting}
      onClose={onClose}
    >
      <form
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
        className="flex min-h-0 flex-col"
      >
        <div className="flex flex-col gap-grid-gap overflow-y-auto px-modal-pad pb-card-pad pt-modal-pad">
          {formError && <Alert>{formError}</Alert>}
          <TextField
            compact
            data-initial-focus
            label="Nome do produto"
            name="name"
            autoComplete="off"
            required
            defaultValue={product?.name}
            error={fieldErrors.name}
            onChange={clearError('name')}
          />
          <div className="grid gap-grid-gap tablet:grid-cols-2">
            <TextField
              compact
              label="Código (SKU)"
              name="code"
              autoComplete="off"
              required
              defaultValue={product?.code}
              error={fieldErrors.code}
              onChange={clearError('code')}
            />
            <SelectField
              label="Categoria"
              name="type"
              required
              options={CATEGORIES}
              defaultValue={product?.type}
              error={fieldErrors.type}
              onChange={clearError('type')}
            />
            <TextField
              compact
              label="Preço de revenda (R$)"
              name="priceCents"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              required
              defaultValue={product && centsToInput(product.priceCents)}
              error={fieldErrors.priceCents}
              onChange={clearError('priceCents')}
            />
            <TextField
              compact
              label="Estoque disponível"
              name="amount"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              required
              defaultValue={product?.amount}
              error={fieldErrors.amount}
              onChange={clearError('amount')}
            />
          </div>
          <TextArea
            label="Descrição"
            name="description"
            placeholder="Detalhes que ajudam a revendedora na venda"
            defaultValue={product?.description ?? undefined}
            error={fieldErrors.description}
            onChange={clearError('description')}
          />
        </div>
        <ModalFooter>
          <Button compact type="button" variant="secondary" disabled={submitting} onClick={onClose}>
            Cancelar
          </Button>
          <Button compact type="submit" loading={submitting}>
            {submitting ? 'Salvando...' : product ? 'Salvar alterações' : 'Salvar produto'}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
