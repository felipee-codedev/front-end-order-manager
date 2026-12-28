import { act, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { SuccessNotice } from './SuccessNotice';

afterEach(() => vi.useRealTimers());

test('anuncia a mensagem e expira sozinho', () => {
  vi.useFakeTimers();
  const onExpire = vi.fn();
  const { rerender } = render(<SuccessNotice message={null} onExpire={onExpire} />);
  expect(screen.getByRole('status')).toBeEmptyDOMElement();

  rerender(<SuccessNotice message="Produto cadastrado com sucesso" onExpire={onExpire} />);
  expect(screen.getByRole('status')).toHaveTextContent('Produto cadastrado com sucesso');
  act(() => vi.advanceTimersByTime(5999));
  expect(onExpire).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(1));
  expect(onExpire).toHaveBeenCalledOnce();
});
