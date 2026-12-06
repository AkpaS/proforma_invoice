const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

const SCALES = ['', 'Thousand', 'Million', 'Billion', 'Trillion'];

function convertBelowThousand(n: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(n / 100);
  const remainder = n % 100;

  if (hundreds > 0) {
    parts.push(`${ONES[hundreds]} Hundred`);
  }

  if (remainder > 0) {
    if (hundreds > 0) {
      parts.push('and');
    }
    if (remainder < 20) {
      parts.push(ONES[remainder]);
    } else {
      const tensVal = Math.floor(remainder / 10);
      const onesVal = remainder % 10;
      if (onesVal > 0) {
        parts.push(`${TENS[tensVal]}-${ONES[onesVal]}`);
      } else {
        parts.push(TENS[tensVal]);
      }
    }
  }

  return parts.join(' ');
}

export function integerToWords(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return 'Zero';

  let remaining = Math.floor(num);
  const groups: { value: number; scaleIndex: number }[] = [];
  let scaleIndex = 0;

  while (remaining > 0 && scaleIndex < SCALES.length) {
    const chunk = remaining % 1000;
    if (chunk > 0) {
      groups.unshift({ value: chunk, scaleIndex });
    }
    remaining = Math.floor(remaining / 1000);
    scaleIndex += 1;
  }

  const formattedParts: string[] = [];

  for (let i = 0; i < groups.length; i += 1) {
    const { value, scaleIndex: sIdx } = groups[i];
    const chunkText = convertBelowThousand(value);
    const scale = SCALES[sIdx];
    const segment = scale ? `${chunkText} ${scale}` : chunkText;

    const isLast = i === groups.length - 1;
    if (i === 0) {
      formattedParts.push(segment);
    } else if (isLast && sIdx === 0 && value < 100) {
      // e.g., "One Thousand and Fifty"
      formattedParts.push(`and ${segment}`);
    } else {
      // e.g., "Two Million, Two Hundred and Thirty-Six Thousand"
      formattedParts[formattedParts.length - 1] += ',';
      formattedParts.push(segment);
    }
  }

  return formattedParts.join(' ');
}

export function amountToNairaWords(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 'Zero Naira Only.';
  }

  const totalKobo = Math.round(amount * 100);
  const naira = Math.floor(totalKobo / 100);
  const kobo = totalKobo % 100;

  if (naira === 0 && kobo > 0) {
    return `${integerToWords(kobo)} Kobo Only.`;
  }

  const nairaText = `${integerToWords(naira)} Naira`;

  if (kobo === 0) {
    return `${nairaText} Only.`;
  }

  return `${nairaText} and ${integerToWords(kobo)} Kobo Only.`;
}
