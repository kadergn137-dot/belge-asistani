// Bir değerin belgede geçtiği tek bir yer
export type Finding = {
  value: string
  context: string
  sentence: string
  page: number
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

// Son ödeme tarihi bilgisi
export type DueInfo = {
  date: string
  daysLeft: number
}

// Bulgunun çevresindeki kısa metni alır
function getContext(text: string, index: number, length: number): string {
  const start = Math.max(0, index - 40)
  const end = Math.min(text.length, index + length + 40)

  return text.slice(start, end).replace(/\s+/g, ' ').trim()
}

// Bulgunun geçtiği cümleyi bulur
function getSentence(text: string, index: number, length: number): string {
  const LIMIT = 200

  const before = text.slice(Math.max(0, index - LIMIT), index)
  let startOffset = 0

  for (const m of before.matchAll(/(?:[.!?•]|---)\s/g)) {
    startOffset = (m.index ?? 0) + m[0].length
  }

  const afterStart = index + length
  const after = text.slice(afterStart, afterStart + LIMIT)

  let endOffset = after.length
  const endMatch = after.match(/[.!?•](?:\s|$)|\s---/)

  if (endMatch && endMatch.index !== undefined) {
    endOffset = endMatch.index + (endMatch[0].startsWith(' ') ? 0 : 1)
  }

  const sentence =
    before.slice(startOffset) +
    text.slice(index, afterStart) +
    after.slice(0, endOffset)

  return sentence.replace(/\s+/g, ' ').trim()
}

// Bulgunun hangi sayfada olduğunu bulur
function getPage(text: string, index: number): number {
  let page = 1

  for (const m of text.matchAll(/--- Sayfa (\d+) ---/g)) {
    if ((m.index ?? 0) <= index) {
      page = Number(m[1])
    } else {
      break
    }
  }

  return page
}

// Yeni bir bulgu oluşturur
function makeFinding(
  text: string,
  value: string,
  index: number,
  length: number
): Finding {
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

      if (!duplicate) {
        existing.details.push(detail)
      }
    } else {
      map.set(item.value, {
        value: item.value,
        details: [detail],
      })
    }
  }

  return Array.from(map.values())
}

// PDF metnini analiz eder
export function analyzeText(text: string): Analysis {
  const dates: Finding[] = []
  const amounts: Finding[] = []
  const keyLines: Finding[] = []

  // Tarihleri bulur: 15.12.2026, 15/12/2026, 15-12-2026
  const dateRegex =
    /\b(0?[1-9]|[12]\d|3[01])[./-](0?[1-9]|1[0-2])[./-](\d{4})\b/g

  for (const m of text.matchAll(dateRegex)) {
    dates.push(makeFinding(text, m[0], m.index ?? 0, m[0].length))
  }

  // TL tutarlarını bulur: 1.245,75 TL, 250 TL, 100 ₺
  const amountRegex =
    /\b\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?\s?(?:TL|₺)|\b\d+(?:,\d{1,2})?\s?(?:TL|₺)/g

  for (const m of text.matchAll(amountRegex)) {
    amounts.push(
      makeFinding(text, m[0].trim(), m.index ?? 0, m[0].length)
    )
  }

  // Önemli ifadeleri arar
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

// Son ödeme tarihi bilgisi
export function findDueDate(text: string): DueInfo | null {
  const lower = text.toLocaleLowerCase('tr-TR')
  const idx = lower.indexOf('son ödeme')

  if (idx === -1) return null

  // Son ödeme ifadesinden sonraki 60 karaktere bakar
  const nearby = text.slice(idx, idx + 60)

  const dateRegex =
    /(0?[1-9]|[12]\d|3[01])[./-](0?[1-9]|1[0-2])[./-](\d{4})/

  const m = nearby.match(dateRegex)

  if (!m) return null

  const day = Number(m[1])
  const month = Number(m[2])
  const year = Number(m[3])

  const due = new Date(year, month - 1, day)

  // Geçersiz tarihleri kontrol eder
  if (
    due.getFullYear() !== year ||
    due.getMonth() !== month - 1 ||
    due.getDate() !== day
  ) {
    return null
  }

  const today = new Date()
  const todayStart = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  )

  const msPerDay = 24 * 60 * 60 * 1000
  const daysLeft = Math.round(
    (due.getTime() - todayStart.getTime()) / msPerDay
  )

  return {
    date: m[0],
    daysLeft,
  }
}