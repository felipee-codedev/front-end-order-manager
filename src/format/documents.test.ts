import { expect, test } from 'vitest';
import { formatCpf, formatPhone, isValidCpf, maskCpf, maskPhone } from './documents';

test.each([
  ['', ''],
  ['123', '123'],
  ['1234', '123.4'],
  ['123.', '123'],
  ['123456789', '123.456.789'],
  ['01234567890', '012.345.678-90'],
  ['012.345.678-90', '012.345.678-90'],
  ['012345678901', '012.345.678-90'],
])('máscara de CPF: %j vira %j', (value, masked) => {
  expect(maskCpf(value)).toBe(masked);
});

test.each([
  ['', ''],
  ['(1', '1'],
  ['119', '(11) 9'],
  ['1133334444', '(11) 3333-4444'],
  ['11900001234', '(11) 90000-1234'],
  ['119000012345', '(11) 90000-1234'],
  ['+55 (11) 90000-1234', '(11) 90000-1234'],
  ['55900001234', '(55) 90000-1234'],
])('máscara de telefone: %j vira %j', (value, masked) => {
  expect(maskPhone(value)).toBe(masked);
});

test.each([
  ['01234567890', true],
  ['012.345.678-90', true],
  ['00000000191', true],
  ['01234567891', false],
  ['01234567800', false],
  ['11111111111', false],
  ['0123456789', false],
  ['', false],
])('dígitos verificadores do CPF: %j → %j', (value, valid) => {
  expect(isValidCpf(value)).toBe(valid);
});

test('valores salvos: com ou sem pontuação ficam iguais; fora do padrão não mudam', () => {
  expect(formatCpf('01234567890')).toBe('012.345.678-90');
  expect(formatCpf('012.345.678-90')).toBe('012.345.678-90');
  expect(formatPhone('11 90000 1234')).toBe('(11) 90000-1234');
  for (const odd of ['', '123', '+55 11 90000-1234', 'sem número']) {
    expect(formatCpf(odd)).toBe(odd);
    expect(formatPhone(odd)).toBe(odd);
  }
});
