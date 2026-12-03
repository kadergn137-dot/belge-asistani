export type Finding = {
  value: string;
  context: string;
};

export type Analysis = {
  dates: Finding[];
  amounts: Finding[];
  keyLines: Finding[];
};

function getContext(text: string, index: number, length: number): string {
  const start = Math.max(0, index - 40);
  const end = Math.min(text.length, index + length + 40);
  return text.slice(start, end).replace(/\s+/g, ' ').trim();
}

function unique(items: Finding[]): Finding[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.value + '|' + item.context;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function analyzeText(text: string): Analysis {
  const dates: Finding[] = [];
  const amounts: Finding[] = [];
  const keyLines: Finding[] = [];

  const dateRegex =
    /\b(0?[1-9]|[12]\d|3[01])[./-](0?[1-9]|1[0-2])[./-](\d{4})\b/g;
  for (const m of text.matchAll(dateRegex)) {
    dates.push({
      value: m[0],
      context: getContext(text, m.index ?? 0, m[0].length),
    });
  }

  const amountRegex =
    /\b\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?\s?(?:TL|₺)|\b\d+(?:,\d{1,2})?\s?(?:TL|₺)/g;
  for (const m of text.matchAll(amountRegex)) {
    amounts.push({
      value: m[0].trim(),
      context: getContext(text, m.index ?? 0, m[0].length),
    });
  }

  const keywords = [
    'son ödeme',
    'toplam tutar',
    'fatura numarası',
    'başlangıç tarihi',
    'bitiş tarihi',
    'depozito',
    'gecikme',
    'ek ücret',
    'cezai şart',
    'fesih',
    'teslim',
  ];
  const lower = text.toLocaleLowerCase('tr-TR');
  for (const keyword of keywords) {
    let from = 0;
    while (true) {
      const idx = lower.indexOf(keyword, from);
      if (idx === -1) break;
      keyLines.push({
        value: keyword,
        context: getContext(text, idx, keyword.length),
      });
      from = idx + keyword.length;
    }
  }

  return {
    dates: unique(dates),
    amounts: unique(amounts),
    keyLines: unique(keyLines),
  };
}
