import { useState } from 'react';
import type { ChangeEvent } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { analyzeText } from './analyze';
import type { Analysis, Finding } from './analyze';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

// Bulguları liste olarak gösteren küçük bir component
function FindingList({ title, items }: { title: string; items: Finding[] }) {
  return (
    <div style={{ marginTop: 20 }}>
      <h3>
        {title} ({items.length})
      </h3>
      {items.length === 0 ? (
        <p style={{ color: '#777' }}>Bulunamadı.</p>
      ) : (
        <ul>
          {items.map((item, i) => (
            <li key={i} style={{ marginBottom: 8 }}>
              <strong>{item.value}</strong>
              <br />
              <span style={{ fontSize: 13, color: '#666' }}>
                …{item.context}…
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [pageCount, setPageCount] = useState(0);
  const [text, setText] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);

  async function extractText(selected: File) {
    setLoading(true);
    setError('');
    setText('');
    setAnalysis(null);
    setPageCount(0);

    try {
      const data = await selected.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data }).promise;
      setPageCount(pdf.numPages);

      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const pageText = content.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ');
        fullText += `--- Sayfa ${i} ---\n${pageText}\n\n`;
      }

      if (fullText.replace(/--- Sayfa \d+ ---/g, '').trim() === '') {
        setError(
          'Bu PDF’ten metin çıkarılamadı. Büyük olasılıkla taranmış bir belge (resim) olduğu için yazı seçilemiyor.'
        );
      } else {
        setText(fullText);
        setAnalysis(analyzeText(fullText));
      }
    } catch (err) {
      console.error(err);
      const detail =
        err instanceof Error ? `${err.name}: ${err.message}` : String(err);
      setError('PDF okunurken bir hata oluştu. Ayrıntı: ' + detail);
    } finally {
      setLoading(false);
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (selected.type !== 'application/pdf') {
      setFile(null);
      setText('');
      setAnalysis(null);
      setPageCount(0);
      setError('Lütfen yalnızca PDF dosyası seçin.');
      return;
    }

    setFile(selected);
    extractText(selected);
  }

  return (
    <div
      style={{
        maxWidth: 800,
        margin: '40px auto',
        padding: 20,
        textAlign: 'left',
      }}
    >
      <h1>Belge Asistanı</h1>
      <p>
        Bir PDF dosyası seçin. Dosya yalnızca tarayıcınızda işlenir, hiçbir yere
        gönderilmez.
      </p>

      <input type="file" accept="application/pdf" onChange={handleFileChange} />

      {loading && <p>PDF okunuyor, lütfen bekleyin...</p>}

      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      {file && (
        <div style={{ marginTop: 20 }}>
          <p>
            <strong>Dosya adı:</strong> {file.name}
          </p>
          <p>
            <strong>Boyut:</strong> {(file.size / 1024).toFixed(1)} KB
          </p>
          {pageCount > 0 && (
            <p>
              <strong>Sayfa sayısı:</strong> {pageCount}
            </p>
          )}
        </div>
      )}

      {analysis && (
        <div style={{ marginTop: 30 }}>
          <h2>Analiz sonuçları</h2>
          <p style={{ fontSize: 13, color: '#666' }}>
            Bu sonuçlar otomatik desen aramasıyla bulunmuştur ve hatalı veya
            eksik olabilir. Önemli kararlar öncesinde orijinal belgeyi kontrol
            edin.
          </p>
          <FindingList title="Tarihler" items={analysis.dates} />
          <FindingList title="Tutarlar" items={analysis.amounts} />
          <FindingList title="Önemli ifadeler" items={analysis.keyLines} />
        </div>
      )}

      {text && (
        <div style={{ marginTop: 30 }}>
          <h2>Çıkarılan metin</h2>
          <pre
            style={{
              whiteSpace: 'pre-wrap',
              background: '#f4f4f6',
              color: '#222',
              padding: 16,
              borderRadius: 8,
              maxHeight: 400,
              overflow: 'auto',
              fontSize: 14,
            }}
          >
            {text}
          </pre>
        </div>
      )}
    </div>
  );
}

export default App;
