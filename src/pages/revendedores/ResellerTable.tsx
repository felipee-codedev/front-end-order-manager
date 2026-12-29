import type { Reseller } from '../../api/resellers';
import { Avatar } from '../../components/Avatar';
import { IconButton } from '../../components/IconButton';
import { DeleteIcon, EditIcon } from '../../components/icons';
import { StatusTag } from '../../components/StatusTag';
import { formatPhone } from '../../format/documents';

const HEAD = 'px-label-gap desktop:px-cell-x pb-cell-x font-semibold';
const CELL = 'px-label-gap desktop:px-cell-x pt-cell-y pb-cell-end';

interface ResellerTableProps {
  resellers: readonly Reseller[];
  /** Revendedor aberto no modal de edição: a linha fica destacada. */
  selectedId?: number;
  onEdit: (reseller: Reseller) => void;
  onDelete: (reseller: Reseller) => void;
}

/** Rola na horizontal dentro do cartão quando não cabe; a página nunca rola. */
export function ResellerTable({ resellers, selectedId, onEdit, onDelete }: ResellerTableProps) {
  return (
    <div
      role="region"
      aria-label="Lista de revendedores"
      tabIndex={0}
      className="relative overflow-x-auto focus-visible:outline focus-visible:outline-focus focus-visible:outline-accent"
    >
      <table className="w-full min-w-table text-left text-label">
        <thead className="border-b border-line text-table-head text-ink-secondary">
          <tr>
            <th scope="col" className={HEAD}>
              Revendedor
            </th>
            <th scope="col" className={HEAD}>
              Cidade
            </th>
            <th scope="col" className={HEAD}>
              WhatsApp
            </th>
            <th scope="col" className={HEAD}>
              Comissão
            </th>
            <th scope="col" className={HEAD}>
              Situação
            </th>
            <th scope="col" className={HEAD}>
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {resellers.map((reseller) => (
            <tr
              key={reseller.id}
              className={`border-b border-line-soft ${reseller.id === selectedId ? 'bg-selection' : ''}`}
            >
              <th scope="row" className={`${CELL} font-semibold`}>
                <div className="flex items-center gap-cell-x">
                  <Avatar name={reseller.name} />
                  <span className="min-w-0 break-words">{reseller.name}</span>
                </div>
              </th>
              <td className={`${CELL} text-ink-secondary`}>
                {reseller.city}, {reseller.state}
              </td>
              <td className={`${CELL} whitespace-nowrap text-ink-secondary`}>
                {formatPhone(reseller.phone)}
              </td>
              <td className={`${CELL} text-ink-secondary`}>{reseller.commission}</td>
              <td className={CELL}>
                <StatusTag tone={reseller.status ? 'positive' : 'negative'}>
                  {reseller.status ? 'Ativo' : 'Inativo'}
                </StatusTag>
              </td>
              <td className={CELL}>
                <div className="flex justify-end gap-label-gap">
                  <IconButton
                    label={`Editar ${reseller.name}`}
                    variant="accent"
                    onClick={() => onEdit(reseller)}
                  >
                    <EditIcon />
                  </IconButton>
                  <IconButton
                    label={`Excluir ${reseller.name}`}
                    variant="danger"
                    onClick={() => onDelete(reseller)}
                  >
                    <DeleteIcon />
                  </IconButton>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
