import { useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { analyzeText, findDueDate } from './analyze'
import type { Analysis, Group, DueInfo } from './analyze'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

// Tek bir bulgu kartı
function FindingCard({ item }: { item: Group }) {
  const [open, setOpen] = useState(false)

  return (
    <div
      className={`card clickable ${open ? 'open' : ''}`}
      role="button"
      tabIndex={0}
      onClick={() => setOpen(!open)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          setOpen(!open)
        }
      }}
    >
      <div className="value">
        {item.value}

        {item.details.length > 1 && (
          <span className="badge">{item.details.length} yerde</span>
        )}

        <span className="arrow">{open ? '▲' : '▼'}</span>
      </div>

      {item.details.map((d, i) =>
        open ? (
          <div className="full" key={i}>
            <span className="pagetag">Sayfa {d.page}</span>
            {d.sentence}
          </div>
        ) : (
          <div className="ctx" key={i}>
            …{d.context}…
          </div>
        )
      )}

      {!open && (
        <div className="more">Tam cümleyi görmek için tıkla</div>
      )}
    </div>
  )
}

// Bulgu gruplarını ekranda gösterir
function FindingSection({
  title,
  icon,
  items,
}: {
  title: string
  icon: string
  items: Group[]
}) {
  return (
    <div>
      <h3 className="section-title">
        {icon} {title} ({items.length})
      </h3>

      {items.length === 0 ? (
        <p className="empty">Bulunamadı.</p>
      ) : (
        <div className="grid">
          {items.map((item) => (
            <FindingCard key={item.value} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}

// İstatistik kutusu
function Stat({
  num,
  label,
  tone,
}: {
  num: number
  label: string
  tone: string
}) {
  return (
    <div className={`stat ${tone}`}>
      <div className="num">{num}</div>
      <div className="label">{label}</div>
    </div>
  )
}

function App() {
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [pageCount, setPageCount] = useState(0)
  const [text, setText] = useState('')
  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [dragging, setDragging] = useState(false)
  const [due, setDue] = useState<DueInfo | null>(null)

  // PDF içindeki metni çıkarır ve analiz eder
  async function extractText(selected: File) {
    setLoading(true)
    setError('')
    setText('')
    setAnalysis(null)
    setDue(null)
    setPageCount(0)

    try {
      const data = await selected.arrayBuffer()
      const pdf = await pdfjsLib.getDocument({ data }).promise

      setPageCount(pdf.numPages)

      let fullText = ''

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i)
        const content = await page.getTextContent()

        const pageText = content.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')

        fullText += `--- Sayfa ${i} ---\n${pageText}\n\n`
      }

      if (fullText.replace(/--- Sayfa \d+ ---/g, '').trim() === '') {
        setError(
          'Bu PDF’ten metin çıkarılamadı. Büyük olasılıkla taranmış bir belge (resim) olduğu için yazı seçilemiyor.'
        )
      } else {
        setText(fullText)
        setAnalysis(analyzeText(fullText))
        setDue(findDueDate(fullText))
      }
    } catch (err) {
      console.error(err)

      const detail =
        err instanceof Error
          ? `${err.name}: ${err.message}`
          : String(err)

      setError('PDF okunurken bir hata oluştu. Ayrıntı: ' + detail)
    } finally {
      setLoading(false)
    }
  }

  // Seçilen dosyanın PDF olup olmadığını kontrol eder
  function handleFile(selected: File | undefined) {
    if (!selected) return

    if (selected.type !== 'application/pdf') {
      setFile(null)
      setText('')
      setAnalysis(null)
      setDue(null)
      setPageCount(0)
      setError('Lütfen yalnızca PDF dosyası seçin.')
      return
    }

    setFile(selected)
    extractText(selected)
  }

  function handleInputChange(e: ChangeEvent<HTMLInputElement>) {
    handleFile(e.target.files?.[0])
  }

  function handleDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files?.[0])
  }

  function handleDragOver(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault()
    setDragging(true)
  }

  return (
    <>
      <header className="hero">
        <h1>📄 Belge Asistanı</h1>
        <p>
          Faturanızı veya sözleşmenizi yükleyin; tarihleri, tutarları ve
          önemli ifadeleri saniyeler içinde bulalım.
        </p>
      </header>

      <main className="container">
        <section className="panel">
          <label
            className={`dropzone ${dragging ? 'active' : ''}`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={() => setDragging(false)}
          >
            <div className="icon">📤</div>
            <div className="title">PDF dosyanızı buraya sürükleyin</div>
            <div className="hint">
              veya tıklayıp bilgisayarınızdan seçin
            </div>

            <input
              type="file"
              accept="application/pdf"
              onChange={handleInputChange}
            />
          </label>

          <p className="privacy">
            🔒 Dosyanız yalnızca tarayıcınızda işlenir, hiçbir yere gönderilmez.
          </p>

          {loading && (
            <p className="loading">
              PDF okunuyor, lütfen bekleyin...
            </p>
          )}

          {error && <p className="error">{error}</p>}

          {file && (
            <div className="fileinfo">
              <span>
                <strong>Dosya:</strong> {file.name}
              </span>

              <span>
                <strong>Boyut:</strong>{' '}
                {(file.size / 1024).toFixed(1)} KB
              </span>

              {pageCount > 0 && (
                <span>
                  <strong>Sayfa:</strong> {pageCount}
                </span>
              )}
            </div>
          )}
        </section>

        {analysis && (
          <section className="panel">
            <h2>Analiz sonuçları</h2>

            <p className="notice" style={{ marginTop: 12 }}>
              ⚠️ Bu sonuçlar otomatik desen aramasıyla bulunmuştur ve hatalı
              veya eksik olabilir. Önemli kararlar öncesinde orijinal belgeyi
              kontrol edin.
            </p>

            {due && (
              <div
                className={`due ${
                  due.daysLeft < 0
                    ? 'due-red'
                    : due.daysLeft <= 7
                      ? 'due-amber'
                      : 'due-blue'
                }`}
              >
                <div className="due-title">
                  {due.daysLeft < 0
                    ? `Son ödeme tarihi ${Math.abs(due.daysLeft)} gün önce geçti`
                    : due.daysLeft === 0
                      ? 'Son ödeme tarihi bugün'
                      : `Son ödeme tarihine ${due.daysLeft} gün kaldı`}
                </div>

                <div className="due-sub">
                  Belgede bulunan tarih: {due.date}. Hesap cihazınızın
                  tarihine göre yapılır ve “son ödeme” ifadesinin yanındaki
                  ilk tarihe dayanır.
                </div>
              </div>
            )}

            <div className="stats">
              <Stat
                num={analysis.dates.length}
                label="Tarih"
                tone="tone-blue"
              />

              <Stat
                num={analysis.amounts.length}
                label="Tutar"
                tone="tone-green"
              />

              <Stat
                num={analysis.keyLines.length}
                label="Önemli ifade"
                tone="tone-amber"
              />

              <Stat
                num={pageCount}
                label="Sayfa"
                tone="tone-gray"
              />
            </div>

            <FindingSection
              title="Tarihler"
              icon="📅"
              items={analysis.dates}
            />

            <FindingSection
              title="Tutarlar"
              icon="💰"
              items={analysis.amounts}
            />

            <FindingSection
              title="Önemli ifadeler"
              icon="🔎"
              items={analysis.keyLines}
            />

            <details className="text-details">
              <summary>Çıkarılan metnin tamamını göster</summary>
              <pre>{text}</pre>
            </details>
          </section>
        )}
      </main>
    </>
  )
}

export default App