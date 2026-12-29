import type { ReactNode } from 'react';

/** Ícones próprios em SVG, sempre decorativos: o nome vem do texto ou do aria-label. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-icon shrink-0"
    >
      {children}
    </svg>
  );
}

export const OrdersIcon = () => (
  <Icon>
    <path d="M6 4.5h12M6 10h12M6 15.5h12M2 4.5h.01M2 10h.01M2 15.5h.01" />
  </Icon>
);

export const ResellersIcon = () => (
  <Icon>
    <path d="M10 9.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM4 17.2v-.7a4.5 4.5 0 0 1 4.5-4.5h3a4.5 4.5 0 0 1 4.5 4.5v.7" />
  </Icon>
);

export const ProductsIcon = () => (
  <Icon>
    <path d="M10 1.8 17.5 6v8L10 18.2 2.5 14V6zM2.5 6l7.5 4.2L17.5 6M10 10.2v8" />
  </Icon>
);

export const SignOutIcon = () => (
  <Icon>
    <path d="M8 3H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4M13 6.5l3.5 3.5-3.5 3.5M16.5 10H8" />
  </Icon>
);

export const EditIcon = () => (
  <Icon>
    <path d="M2.8 17.2l.8-4L13.4 3.4a1.6 1.6 0 0 1 2.3 0l.9.9a1.6 1.6 0 0 1 0 2.3L6.8 16.4zM11.8 5l3.2 3.2" />
  </Icon>
);

export const DeleteIcon = () => (
  <Icon>
    <path d="M2.8 5h14.4M7.5 5V2.5h5V5M4.5 5l.8 12.5h9.4L15.5 5M8.3 8.5v5.5M11.7 8.5v5.5" />
  </Icon>
);

export const CloseIcon = () => (
  <Icon>
    <path d="M4.5 4.5l11 11M15.5 4.5l-11 11" />
  </Icon>
);
