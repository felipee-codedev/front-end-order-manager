/** Painel de apresentação à esquerda; some no celular. */
export function PresentationPanel() {
  return (
    <aside
      aria-label="Apresentação"
      className="hidden flex-1 flex-col justify-between border-r border-line bg-surface p-panel-tablet text-ink-panel tablet:flex desktop:p-panel"
    >
      <p className="text-logo font-bold text-accent">Pedix</p>
      <div>
        <h2 className="max-w-hero text-hero-tablet font-bold text-ink desktop:text-hero">
          Os pedidos das suas revendedoras, em um só lugar.
        </h2>
        <ul className="mt-section flex flex-col gap-list-gap text-body">
          <li>Cadastre os produtos que cada revendedora leva para revender</li>
          <li>Acompanhe a separação e a entrega do pedido</li>
          <li>Controle o acerto e a comissão de cada revendedora</li>
        </ul>
      </div>
      <p className="text-caption">© 2026 Pedix</p>
    </aside>
  );
}
