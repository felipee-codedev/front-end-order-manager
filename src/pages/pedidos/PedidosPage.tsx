import { useState } from 'react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { useSignOut } from '../../session/session';

/** Página provisória: recebe o redirecionamento do login e permite sair, até a tela de Pedidos existir. */
export function PedidosPage() {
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
    <main className="flex flex-col gap-form-gap px-page-mobile-x py-page-mobile-y">
      <header className="flex flex-col gap-title-gap">
        <h1 className="text-title font-bold">Pedidos</h1>
        <p className="text-label text-ink-secondary">Tela em construção.</p>
      </header>
      <div className="flex w-full flex-col gap-form-gap tablet:max-w-form">
        {failed && <Alert>Não foi possível sair agora. Tente novamente.</Alert>}
        <Button type="button" loading={leaving} onClick={() => void handleSignOut()}>
          {leaving ? 'Saindo...' : 'Sair'}
        </Button>
      </div>
    </main>
  );
}
