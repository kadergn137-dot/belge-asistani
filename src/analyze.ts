// Bir değerin belgede geçtiği tek bir yer
export type Finding = {
  value: string
  context: string // kısa çevre metni
  sentence: string // cümlenin tamamı
  page: number // geçtiği sayfa
}

// Bir değerin tek bir geçtiği yerin ayrıntısı
export type Detail = {
  context: string
  sentence: string
  page: number
}

// Aynı değerin tüm geçtiği yerlerin birleşmiş hâli
export type Group = {
  value: string
  details: Detail[]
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

// Bulgunun geçtiği cümleyi bulur (en fazla 200 karakter geri/ileri)
function getSentence(text: string, index: number, length: number): string {
  const LIMIT = 200

  // Geriye doğru: son cümle sonunu veya sayfa işaretini bul
  const before = text.slice(Math.max(0, index - LIMIT), index)
  let startOffset = 0
  for (const m of before.matchAll(/(?:[.!?•]|---)\s/g)) {
    startOffset = (m.index ?? 0) + m[0].length
  }

  // İleriye doğru: ilk cümle sonunu veya sonraki sayfa işaretini bul
  const afterStart = index + length
  const after = text.slice(afterStart, afterStart + LIMIT)
  let endOffset = after.length
  const endMatch = after.match(/[.!?•](?:\s|$)|\s---/)
  if (endMatch && endMatch.index !== undefined) {
    endOffset = endMatch[0].includes('---') ? endMatch.index : endMatch.index + 1
  }

  const sentence =
    before.slice(startOffset) + text.slice(index, afterStart) + after.slice(0, endOffset)
  return sentence.replace(/\s+/g, ' ').trim()
}

// Bulgunun hangi sayfada olduğunu bulur ("--- Sayfa N ---" işaretlerine bakarak)
function getPage(text: string, index: number): number {
  let page = 1
  for (const m of text.matchAll(/--- Sayfa (\d+) ---/g)) {
    if ((m.index ?? 0) <= index) page = Number(m[1])
    else break
  }
  return page
}

function makeFinding(text: string, value: string, index: number, length: number): Finding {
  return {
    value,
    context: getContext(text, index, length),
    sentence: getSentence(text, index, length),
    page: getPage(text, index),
  }
}

// Aynı değere sahip bulguları tek grupta toplar
function groupByValue(items: Finding[]): Group[] {
  const map = new Map<string, Group>()
  for (const item of items) {
    const detail: Detail = {
      context: item.context,
      sentence: item.sentence,
      page: item.page,
    }
    const existing = map.get(item.value)
    if (existing) {
      const duplicate = existing.details.some(
        (d) => d.sentence === detail.sentence && d.page === detail.page
      )
      if (!duplicate) existing.details.push(detail)
    } else {
      map.set(item.value, { value: item.value, details: [detail] })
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
    dates.push(makeFinding(text, m[0], m.index ?? 0, m[0].length))
  }

  const amountRegex = /\b\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?\s?(?:TL|₺)|\b\d+(?:,\d{1,2})?\s?(?:TL|₺)/g
  for (const m of text.matchAll(amountRegex)) {
    amounts.push(makeFinding(text, m[0].trim(), m.index ?? 0, m[0].length))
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
      keyLines.push(makeFinding(text, keyword, idx, keyword.length))
      from = idx + keyword.length
    }
  }

  return {
    dates: groupByValue(dates),
    amounts: groupByValue(amounts),
    keyLines: groupByValue(keyLines),
  }
}