import { useRef, useState } from 'react';
import { deleteReseller, type Reseller, resellerFailure } from '../../api/resellers';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { Modal, ModalFooter } from '../../components/Modal';

const IN_USE = 'Revendedor associado a um pedido';
const GENERIC_FAILURE = 'Não foi possível excluir o revendedor agora. Tente novamente.';

interface DeleteResellerModalProps {
  reseller: Reseller;
  onClose: () => void;
  onDeleted: () => void;
  onForbidden: () => void;
  onNotFound: () => void;
}

export function DeleteResellerModal({
  reseller,
  onClose,
  onDeleted,
  onForbidden,
  onNotFound,
}: DeleteResellerModalProps) {
  const inFlight = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  async function handleDelete() {
    if (inFlight.current) return;
    inFlight.current = true;
    setFailure(null);
    setDeleting(true);
    try {
      await deleteReseller(reseller.id);
      onDeleted();
    } catch (error) {
      const { kind } = resellerFailure(error);
      if (kind === 'forbidden') onForbidden();
      else if (kind === 'not-found') onNotFound();
      else setFailure(kind === 'in-use' ? IN_USE : GENERIC_FAILURE);
    } finally {
      inFlight.current = false;
      setDeleting(false);
    }
  }

  return (
    <Modal
      narrow
      title="Excluir revendedor"
      description={`Excluir "${reseller.name}"?`}
      busy={deleting}
      onClose={onClose}
    >
      <div className="px-modal-pad py-cell-x">{failure && <Alert>{failure}</Alert>}</div>
      <ModalFooter>
        <Button
          compact
          data-initial-focus
          type="button"
          variant="secondary"
          disabled={deleting}
          onClick={onClose}
        >
          Cancelar
        </Button>
        <Button
          compact
          type="button"
          variant="danger"
          loading={deleting}
          onClick={() => void handleDelete()}
        >
          {deleting ? 'Excluindo...' : 'Excluir'}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
