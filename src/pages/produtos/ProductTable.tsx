import type { Product } from '../../api/products';
import { IconButton } from '../../components/IconButton';
import { DeleteIcon, EditIcon } from '../../components/icons';
import { formatCents } from '../../format/money';
import { categoryLabel } from './validation';

const HEAD = 'px-cell-x pb-cell-x font-semibold';
const CELL = 'px-cell-x pt-cell-y pb-cell-end';

interface ProductTableProps {
  products: readonly Product[];
  /** Produto aberto no modal de edição: a linha fica destacada. */
  selectedId?: number;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

/** Rola na horizontal dentro do cartão quando não cabe; a página nunca rola. */
export function ProductTable({ products, selectedId, onEdit, onDelete }: ProductTableProps) {
  return (
    <div
      role="region"
      aria-label="Lista de produtos"
      tabIndex={0}
      className="relative overflow-x-auto focus-visible:outline focus-visible:outline-focus focus-visible:outline-accent"
    >
      <table className="w-full min-w-table text-left text-label">
        <thead className="border-b border-line text-table-head text-ink-secondary">
          <tr>
            <th scope="col" className={HEAD}>
              Produto
            </th>
            <th scope="col" className={HEAD}>
              Código
            </th>
            <th scope="col" className={HEAD}>
              Categoria
            </th>
            <th scope="col" className={`${HEAD} text-right`}>
              Preço de revenda
            </th>
            <th scope="col" className={`${HEAD} text-right`}>
              Estoque
            </th>
            <th scope="col" className={HEAD}>
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr
              key={product.id}
              className={`border-b border-line-soft ${product.id === selectedId ? 'bg-selection' : ''}`}
            >
              <th scope="row" className={`${CELL} break-words font-semibold`}>
                {product.name}
              </th>
              <td className={`${CELL} whitespace-nowrap text-ink-secondary`}>{product.code}</td>
              <td className={`${CELL} whitespace-nowrap text-ink-secondary`}>
                {categoryLabel(product.type)}
              </td>
              <td className={`${CELL} whitespace-nowrap text-right`}>
                {formatCents(product.priceCents)}
              </td>
              <td className={`${CELL} text-right`}>{product.amount}</td>
              <td className={CELL}>
                <div className="flex justify-end gap-label-gap">
                  <IconButton
                    label={`Editar ${product.name}`}
                    variant="accent"
                    onClick={() => onEdit(product)}
                  >
                    <EditIcon />
                  </IconButton>
                  <IconButton
                    label={`Excluir ${product.name}`}
                    variant="danger"
                    onClick={() => onDelete(product)}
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
