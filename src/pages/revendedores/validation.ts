import type {
  ResellerCity,
  ResellerCommission,
  ResellerInput,
  ResellerState,
} from '../../api/resellers';
import { isCpf, isPhone, isValidCpf, onlyDigits } from '../../format/documents';

export type ResellerField = keyof ResellerInput;
export type FieldErrors = Partial<Record<ResellerField, string>>;

/** Únicas cidades que a API aceita, cada uma com o seu estado. */
const STATE_BY_CITY = new Map<ResellerCity, ResellerState>([
  ['São Paulo', 'SP'],
  ['Rio de Janeiro', 'RJ'],
  ['Belo Horizonte', 'MG'],
  ['Porto Alegre', 'RS'],
  ['Curitiba', 'PR'],
  ['Salvador', 'BA'],
  ['Fortaleza', 'CE'],
  ['Brasília', 'DF'],
  ['Recife', 'PE'],
  ['Manaus', 'AM'],
]);
const CITIES = [...STATE_BY_CITY.keys()];
const STATES = [...STATE_BY_CITY.values()];
export const stateOf = (city: string): ResellerState | undefined =>
  STATE_BY_CITY.get(city as ResellerCity);

const COMMISSIONS: readonly ResellerCommission[] = ['30%', '40%'];

const toOptions = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

/** Começa sem cidade, para ninguém salvar a primeira da lista por engano. */
export const CITY_OPTIONS = [{ value: '', label: 'Selecione a cidade' }, ...toOptions(CITIES)];
export const STATE_OPTIONS = toOptions(STATES);
export const COMMISSION_OPTIONS = toOptions(COMMISSIONS);

const ACTIVE = 'ativo';
const INACTIVE = 'inativo';
export const STATUS_OPTIONS = [
  { value: ACTIVE, label: 'Ativo' },
  { value: INACTIVE, label: 'Inativo' },
];
export const statusValue = (active: boolean): string => (active ? ACTIVE : INACTIVE);

/** Ordem dos campos na tela: o foco vai para o primeiro com erro. */
export const FIELD_ORDER: readonly ResellerField[] = [
  'name',
  'cpf',
  'phone',
  'email',
  'city',
  'state',
  'address',
  'commission',
  'status',
];

/** Mensagens para campos recusados aqui ou pela API (422). */
export const INVALID: Record<ResellerField, string> = {
  name: 'Informe um nome válido.',
  cpf: 'Informe um CPF com 11 números.',
  phone: 'Informe o DDD e o número, como (11) 90000-0000.',
  email: 'Informe um e-mail válido.',
  city: 'Escolha uma cidade.',
  state: 'Escolha um estado.',
  address: 'Informe um endereço válido.',
  commission: 'Escolha uma comissão.',
  status: 'Escolha uma situação.',
};

/** Só ajuda a pessoa; o back end valida de novo. */
export function readResellerForm(
  form: FormData,
): { ok: true; input: ResellerInput } | { ok: false; errors: FieldErrors } {
  const text = (field: ResellerField) => String(form.get(field) ?? '').trim();
  const name = text('name');
  const cpf = text('cpf');
  const phone = text('phone');
  const email = text('email');
  const address = text('address');
  const city = CITIES.find((value) => value === text('city'));
  const state = STATES.find((value) => value === text('state'));
  const commission = COMMISSIONS.find((value) => value === text('commission'));

  const errors: FieldErrors = {};
  if (!name) errors.name = 'Informe o nome completo.';
  if (!cpf) errors.cpf = 'Informe o CPF.';
  else if (!isCpf(cpf)) errors.cpf = INVALID.cpf;
  else if (!isValidCpf(cpf)) errors.cpf = 'CPF inválido. Confira os números.';
  if (!phone) errors.phone = 'Informe o WhatsApp.';
  else if (!isPhone(phone)) errors.phone = INVALID.phone;
  if (!email) errors.email = 'Informe o e-mail.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = INVALID.email;
  if (!city) errors.city = INVALID.city;
  if (!state) errors.state = INVALID.state;
  if (!address) errors.address = 'Informe o endereço.';
  if (!commission) errors.commission = INVALID.commission;

  if (Object.keys(errors).length > 0 || !city || !state || !commission) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    input: {
      name,
      cpf: onlyDigits(cpf),
      phone: onlyDigits(phone),
      email,
      city,
      state,
      address,
      status: text('status') === ACTIVE,
      commission,
    },
  };
}
