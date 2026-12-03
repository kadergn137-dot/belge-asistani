// Bir değerin belgede geçtiği tek bir yer
export type Finding = {
  value: string
  context: string
}

// Aynı değerin tüm geçtiği yerlerin birleşmiş hâli
export type Group = {
  value: string // örn. "15.12.2026"
  contexts: string[] // geçtiği her yerin çevresindeki metin
}

export type Analysis = {
  dates: Group[]
  amounts: Group[]
  keyLines: Group[]
}

function getContext(text: string, index: number, length: number): string {
  const start = Math.max(0, index - 40)
  const end = Math.min(text.length, index + length + 40)
  return text.slice(start, end).replace(/\s+/g, ' ').trim()
}

// Aynı değere sahip bulguları tek grupta toplar
function groupByValue(items: Finding[]): Group[] {
  const map = new Map<string, Group>()
  for (const item of items) {
    const existing = map.get(item.value)
    if (existing) {
      if (!existing.contexts.includes(item.context)) {
        existing.contexts.push(item.context)
      }
    } else {
      map.set(item.value, { value: item.value, contexts: [item.context] })
    }
  }
  return Array.from(map.values())
}

export function analyzeText(text: string): Analysis {
  const dates: Finding[] = []
  const amounts: Finding[] = []
  const keyLines: Finding[] = []

  const dateRegex = /\b(0?[1-9]|[12]\d|3[01])[./-](0?[1-9]|1[0-2])[./-](\d{4})\b/g
  for (const m of text.matchAll(dateRegex)) {
    dates.push({ value: m[0], context: getContext(text, m.index ?? 0, m[0].length) })
  }

  const amountRegex = /\b\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?\s?(?:TL|₺)|\b\d+(?:,\d{1,2})?\s?(?:TL|₺)/g
  for (const m of text.matchAll(amountRegex)) {
    amounts.push({ value: m[0].trim(), context: getContext(text, m.index ?? 0, m[0].length) })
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
  ]
  const lower = text.toLocaleLowerCase('tr-TR')
  for (const keyword of keywords) {
    let from = 0
    while (true) {
      const idx = lower.indexOf(keyword, from)
      if (idx === -1) break
      keyLines.push({ value: keyword, context: getContext(text, idx, keyword.length) })
      from = idx + keyword.length
    }
  }

  return {
    dates: groupByValue(dates),
    amounts: groupByValue(amounts),
    keyLines: groupByValue(keyLines),
  }
}