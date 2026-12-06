import { describe, expect, it } from 'vitest';
import { amountToNairaWords } from './amountInWords';

describe('amountToNairaWords', () => {
  it('matches the official sample invoice total exactly', () => {
    expect(amountToNairaWords(2236000)).toBe(
      'Two Million, Two Hundred and Thirty-Six Thousand Naira Only.',
    );
  });

  it('handles zero and invalid numbers', () => {
    expect(amountToNairaWords(0)).toBe('Zero Naira Only.');
    expect(amountToNairaWords(-50)).toBe('Zero Naira Only.');
    expect(amountToNairaWords(Number.NaN)).toBe('Zero Naira Only.');
  });

  it('handles small amounts and hundreds with British/Nigerian "and"', () => {
    expect(amountToNairaWords(1)).toBe('One Naira Only.');
    expect(amountToNairaWords(19)).toBe('Nineteen Naira Only.');
    expect(amountToNairaWords(100)).toBe('One Hundred Naira Only.');
    expect(amountToNairaWords(105)).toBe('One Hundred and Five Naira Only.');
    expect(amountToNairaWords(1050)).toBe('One Thousand and Fifty Naira Only.');
  });

  it('handles kobo decimals properly', () => {
    expect(amountToNairaWords(0.75)).toBe('Seventy-Five Kobo Only.');
    expect(amountToNairaWords(1500.5)).toBe('One Thousand, Five Hundred Naira and Fifty Kobo Only.');
    expect(amountToNairaWords(100.01)).toBe('One Hundred Naira and One Kobo Only.');
  });

  it('handles large multi-million and billion values', () => {
    expect(amountToNairaWords(1000000)).toBe('One Million Naira Only.');
    expect(amountToNairaWords(1250450750)).toBe(
      'One Billion, Two Hundred and Fifty Million, Four Hundred and Fifty Thousand, Seven Hundred and Fifty Naira Only.',
    );
  });
});
