import { expect, test } from 'vitest';
import { centsToInput, formatCents, inputToCents } from './money';

test('formata em pt-BR', () => {
  expect(formatCents(123456).replace(/\s/g, ' ')).toBe('R$ 1.234,56');
  expect(centsToInput(2990)).toBe('29,90');
});

test.each([
  ['29,90', 2990],
  ['29,9', 2990],
  [' 29 ', 2900],
  ['0,07', 7],
  ['1.234,56', 123456],
  ['1234,56', 123456],
])('lê %j', (value, cents) => {
  expect(inputToCents(value)).toBe(cents);
});

test.each(['', 'abc', '-1', '29.90', '1,234', '1,', '1,2,3', '1234.567', '99999999999999999'])(
  'recusa %j',
  (value) => {
    expect(inputToCents(value)).toBeNull();
  },
);
