import { type ChangeEvent, type FormEvent, useRef, useState } from 'react';
import {
  createReseller,
  type Reseller,
  type ResellerFailure,
  resellerFailure,
  updateReseller,
} from '../../api/resellers';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Modal, ModalFooter } from '../../components/Modal';
import { SelectField } from '../../components/SelectField';
import { TextField } from '../../components/TextField';
import { formatCpf, formatPhone, maskCpf, maskPhone, onlyDigits } from '../../format/documents';
import {
  CITY_OPTIONS,
  COMMISSION_OPTIONS,
  type FieldErrors,
  FIELD_ORDER,
  INVALID,
  readResellerForm,
  type ResellerField,
  STATE_OPTIONS,
  stateOf,
  STATUS_OPTIONS,
  statusValue,
} from './validation';

const GENERIC_FAILURE = 'Não foi possível salvar o revendedor agora. Tente novamente.';

function rejectedFields(failure: ResellerFailure): FieldErrors {
  switch (failure.kind) {
    case 'name-taken':
      return { name: 'Nome do revendedor já cadastrado' };
    case 'cpf-taken':
      return { cpf: 'CPF já cadastrado' };
    case 'phone-taken':
      return { phone: 'Telefone já cadastrado' };
    case 'email-taken':
      return { email: 'E-mail já cadastrado' };
    case 'invalid':
      return Object.fromEntries(
        Object.entries(INVALID).filter(([field]) => failure.fields.includes(field)),
      );
    default:
      return {};
  }
}

interface ResellerFormModalProps {
  /** Revendedor em edição; sem ele, o modal cadastra um novo. */
  reseller?: Reseller;
  onClose: () => void;
  onSaved: () => void;
  onForbidden: () => void;
  onNotFound: () => void;
}

export function ResellerFormModal({
  reseller,
  onClose,
  onSaved,
  onForbidden,
  onNotFound,
}: ResellerFormModalProps) {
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
    const result = readResellerForm(new FormData(form));
    setFormError(null);
    if (!result.ok) {
      showFieldErrors(form, result.errors);
      return;
    }

    inFlight.current = true;
    setFieldErrors({});
    setSubmitting(true);
    try {
      if (reseller) await updateReseller(reseller.id, result.input);
      else await createReseller(result.input);
      onSaved();
    } catch (error) {
      const failure = resellerFailure(error);
      if (failure.kind === 'forbidden') onForbidden();
      else if (failure.kind === 'not-found' && reseller) onNotFound();
      else if (!showFieldErrors(form, rejectedFields(failure))) setFormError(GENERIC_FAILURE);
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  const clearError = (field: ResellerField) => () =>
    setFieldErrors((errors) => ({ ...errors, [field]: undefined }));

  /** Formata ao digitar no fim; no meio do texto espera a saída do campo, para o cursor não pular. */
  const masked = (field: ResellerField, mask: (value: string) => string) => ({
    onChange: ({ target }: ChangeEvent<HTMLInputElement>) => {
      const caret = target.selectionStart;
      if (caret === target.value.length) target.value = mask(target.value);
      else if (onlyDigits(target.value).length > 11) {
        target.value = mask(target.value);
        target.setSelectionRange(caret, caret);
      }
      clearError(field)();
    },
    onBlur: ({ target }: ChangeEvent<HTMLInputElement>) => {
      // Um valor antigo fora do padrão não muda sozinho só por passar pelo campo.
      if (target.value !== target.defaultValue) target.value = mask(target.value);
    },
  });

  /** Escolher a cidade preenche o estado, que continua editável. */
  function handleCityChange({ target }: ChangeEvent<HTMLSelectElement>) {
    const state = stateOf(target.value);
    const stateField = target.form?.elements.namedItem('state');
    if (state && stateField instanceof HTMLSelectElement) stateField.value = state;
    setFieldErrors((errors) => ({ ...errors, city: undefined, state: undefined }));
  }

  return (
    <Modal
      title={reseller ? 'Editar revendedor' : 'Novo revendedor'}
      description={
        reseller ? 'Altere os dados do revendedor.' : 'Preencha os dados para cadastrar.'
      }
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
            label="Nome completo"
            name="name"
            autoComplete="off"
            placeholder="Ex.: Marcia Almeida"
            required
            defaultValue={reseller?.name}
            error={fieldErrors.name}
            onChange={clearError('name')}
          />
          <div className="grid gap-grid-gap tablet:grid-cols-2">
            <TextField
              compact
              label="CPF"
              name="cpf"
              inputMode="numeric"
              autoComplete="off"
              placeholder="000.000.000-00"
              required
              defaultValue={reseller && formatCpf(reseller.cpf)}
              error={fieldErrors.cpf}
              {...masked('cpf', maskCpf)}
            />
            <TextField
              compact
              label="WhatsApp"
              name="phone"
              type="tel"
              autoComplete="off"
              placeholder="(00) 00000-0000"
              required
              defaultValue={reseller && formatPhone(reseller.phone)}
              error={fieldErrors.phone}
              {...masked('phone', maskPhone)}
            />
          </div>
          <TextField
            compact
            label="E-mail"
            name="email"
            type="email"
            autoComplete="off"
            placeholder="nome@email.com"
            required
            defaultValue={reseller?.email}
            error={fieldErrors.email}
            onChange={clearError('email')}
          />
          <div className="grid gap-grid-gap tablet:grid-cols-2">
            <SelectField
              label="Cidade"
              name="city"
              required
              options={CITY_OPTIONS}
              defaultValue={reseller?.city}
              error={fieldErrors.city}
              onChange={handleCityChange}
            />
            <SelectField
              label="Estado"
              name="state"
              required
              options={STATE_OPTIONS}
              defaultValue={reseller?.state}
              error={fieldErrors.state}
              onChange={clearError('state')}
            />
          </div>
          <TextField
            compact
            label="Endereço"
            name="address"
            autoComplete="off"
            placeholder="Rua, número e bairro"
            required
            defaultValue={reseller?.address}
            error={fieldErrors.address}
            onChange={clearError('address')}
          />
          <div className="grid gap-grid-gap tablet:grid-cols-2">
            <SelectField
              label="Comissão"
              name="commission"
              required
              hint="Aplicada no acerto dos pedidos."
              options={COMMISSION_OPTIONS}
              defaultValue={reseller?.commission}
              error={fieldErrors.commission}
              onChange={clearError('commission')}
            />
            <SelectField
              label="Situação"
              name="status"
              required
              options={STATUS_OPTIONS}
              defaultValue={reseller && statusValue(reseller.status)}
              error={fieldErrors.status}
              onChange={clearError('status')}
            />
          </div>
        </div>
        <ModalFooter>
          <Button compact type="button" variant="secondary" disabled={submitting} onClick={onClose}>
            Cancelar
          </Button>
          <Button compact type="submit" loading={submitting}>
            {submitting ? 'Salvando...' : reseller ? 'Salvar alterações' : 'Salvar revendedor'}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
