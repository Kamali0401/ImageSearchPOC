import React, { useState, useEffect, useRef, useCallback } from 'react';
import ImageCanvas from './components/ImageCanvas';
import DetectionBadge from './components/DetectionBadge';
import ProductGrid from './components/ProductGrid';
import { useImageSearch } from './hooks/useImageSearch';
import { getCategories } from './services/api';
import './App.css';

// ── Voice Search Hook ──────────────────────────────────────────────────────────
function useVoiceSearch({ onResult, onError }) {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  const startListening = useCallback(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      onError?.('Voice search is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setIsListening(false);
      onResult?.(transcript);
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error !== 'aborted') {
        onError?.(`Voice error: ${event.error}`);
      }
    };

    recognition.onend = () => setIsListening(false);

    recognition.start();
  }, [onResult, onError]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.abort();
    setIsListening(false);
  }, []);

  return { isListening, startListening, stopListening };
}

// ── Demo images (publicly available, no auth needed) ─────────────────────────
const DEMOS = [
  {
    label: '🔲 IC Chip',
    url: 'https://cdn.pixabay.com/photo/2014/04/03/10/32/chip-310304_1280.png'
  },
  {
    label: '🔺 Transistor',
    url: 'https://cdn.pixabay.com/photo/2013/07/13/10/07/transistor-156844_1280.png'
  },
  {
    label: '🟤 Resistor',
    url: 'https://cdn.pixabay.com/photo/2012/04/13/21/07/resistor-33674_1280.png'
  },
  {
    label: '⚡ Capacitor',
    url: 'https://cdn.pixabay.com/photo/2013/07/12/13/57/capacitor-147530_1280.png'
  },
  {
    label: '➡️ Diode',
    url: 'https://cdn.pixabay.com/photo/2012/04/13/21/06/diode-33673_1280.png'
  },
  {
    label: '🔌 PCB Board',
    url: 'https://cdn.pixabay.com/photo/2016/11/29/05/08/circuit-board-1868093_1280.jpg'
  }
];

// ── Upload zone ───────────────────────────────────────────────────────────────
const UploadZone = ({ onFile }) => {
  const ref = useRef();
  const [over, setOver] = useState(false);

  const read = file => {
    if (!file?.type.startsWith('image/')) return;
    const r = new FileReader();
    r.onload = e => onFile(e.target.result);
    r.readAsDataURL(file);
  };

  return (
    <div
      className={`upload-zone ${over ? 'over' : ''}`}
      onDragOver={e => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); read(e.dataTransfer.files[0]); }}
      onClick={() => ref.current.click()}
    >
      <input ref={ref} type="file" accept="image/*" style={{ display: 'none' }}
        onChange={e => read(e.target.files[0])} />
      <div className="upload-icon">📁</div>
      <p className="upload-title">Drop an image or click to browse</p>
      <p className="upload-sub">PNG · JPG · WEBP</p>
    </div>
  );
};

// ── Similar products modal ────────────────────────────────────────────────────
const SimilarModal = ({ product, onClose, onSimilarClick }) => {
  const { loading, products, runSimilarSearch } = useImageSearch();

  useEffect(() => {
    if (product) runSimilarSearch(product.id);
  }, [product]);

  if (!product) return null;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <span>Similar to <strong>{product.name}</strong></span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <ProductGrid
            products={products}
            loading={loading}
            emptyMessage="No similar products found."
            onSimilarClick={p => { onClose(); onSimilarClick(p); }}
          />
        </div>
      </div>
    </div>
  );
};

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab]           = useState('region');  // 'region' | 'text'
  const [imageSrc, setImageSrc] = useState(null);
  const [categories, setCategories] = useState([]);
  const [catFilter, setCatFilter]   = useState('');
  const [textQuery, setTextQuery]   = useState('');
  const [loadingDemo, setLoadingDemo] = useState(null);
  const [similarProduct, setSimilarProduct] = useState(null); // modal

  const [voiceError, setVoiceError] = useState('');

  const search = useImageSearch();

  const { isListening, startListening, stopListening } = useVoiceSearch({
    onResult: (transcript) => {
      setVoiceError('');
      console.log('🎙 Raw transcript:', transcript);
      // Strip filler/stop words so only product keywords reach the API
      const FILLERS = /\b(show|me|find|search|for|a|an|the|some|i|want|need|get|give|please|look|up|what|is|are|any|can|you)\b/gi;
      const cleaned = transcript.replace(FILLERS, ' ').replace(/\s+/g, ' ').trim();
      const query = cleaned || transcript;
      console.log('🔍 Cleaned query sent to API:', query);
      setTextQuery(query);
      search.runTextSearch(query, catFilter || null);
    },
    onError: (msg) => setVoiceError(msg),
  });

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
  }, []);

  // Load a demo image from URL
  const loadDemo = async (demo) => {
    setLoadingDemo(demo.label);
    try {
      const r   = await fetch(demo.url);
      const b   = await r.blob();
      const src = await new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload  = e => res(e.target.result);
        fr.onerror = rej;
        fr.readAsDataURL(b);
      });
      setImageSrc(src);
      search.reset();
    } finally {
      setLoadingDemo(null);
    }
  };

  const handleBoxDrawn = (box, imgBase64) => {
    search.runRegionSearch(imgBase64, box, catFilter || null);
  };

  const handleTextSearch = e => {
    e.preventDefault();
    if (textQuery.trim()) search.runTextSearch(textQuery, catFilter || null);
  };

  const handleSimilarClick = product => {
    setSimilarProduct(product);
  };

  const resetImage = () => {
    setImageSrc(null);
    search.reset();
  };

  return (
    <div className="app">
      {/* Similar modal */}
      <SimilarModal
        product={similarProduct}
        onClose={() => setSimilarProduct(null)}
        onSimilarClick={handleSimilarClick}
      />

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-mark">◈</span>
            <span>Vision<span className="logo-accent">Search</span></span>
            <span className="poc-badge">POC</span>
          </div>

          <nav className="tab-nav">
            {[
              { id: 'region', label: '🎯 Region Search' },
              { id: 'text',   label: '🔍 Text Search'   },
            ].map(t => (
              <button
                key={t.id}
                className={`tab-btn ${tab === t.id ? 'active' : ''}`}
                onClick={() => { setTab(t.id); search.reset(); }}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* ── Main ─────────────────────────────────────────────────────────── */}
      <main className="main">

        {/* ===== REGION SEARCH ===== */}
        {tab === 'region' && (
          <div className="layout">

            {/* LEFT — upload + canvas */}
            <section className="panel left-panel">
              <div className="panel-title">
                <span className="step">01</span>
                <div>
                  <h2>Upload &amp; Select Object</h2>
                  <p className="panel-sub">Draw a box around any product to search for it</p>
                </div>
              </div>

              {/* Category filter */}
              <label className="field-label">Filter results by category</label>
              <select className="field-select" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
                <option value="">All categories</option>
                {categories.map(c => (
                  <option key={c.name} value={c.name}>{c.name} ({c.count})</option>
                ))}
              </select>

              {/* Demo images */}
              <div className="demo-row">
                <span className="demo-label">Try a demo →</span>
                {DEMOS.map(d => (
                  <button
                    key={d.label}
                    className="demo-chip"
                    disabled={!!loadingDemo}
                    onClick={() => loadDemo(d)}
                  >
                    {loadingDemo === d.label ? '…' : d.label}
                  </button>
                ))}
              </div>

              {/* Canvas / Upload zone */}
              <div className="canvas-area">
                {imageSrc ? (
                  <>
                    <ImageCanvas
                      imageSrc={imageSrc}
                      onBoxDrawn={handleBoxDrawn}
                      isAnalyzing={search.loading}
                      onClear={search.reset}
                    />
                    <button className="btn-ghost" onClick={resetImage}>← Use a different image</button>
                  </>
                ) : (
                  <UploadZone onFile={src => { setImageSrc(src); search.reset(); }} />
                )}
              </div>

              {search.error && <div className="error-msg">⚠ {search.error}</div>}
            </section>

            {/* RIGHT — AI result + products */}
            <section className="panel right-panel">
              <div className="panel-title">
                <span className="step">02</span>
                <div>
                  <h2>Search Results</h2>
                  <p className="panel-sub">Products matching the detected object</p>
                </div>
              </div>

              {search.detection && <DetectionBadge detection={search.detection} />}

              {!search.products && !search.loading && (
                <div className="empty-hint">
                  <p>👆 Upload an image and draw a box to search</p>
                </div>
              )}

              <ProductGrid
                products={search.products}
                loading={search.loading}
                emptyMessage="No products matched the detected object. Try a different region."
                onSimilarClick={handleSimilarClick}
              />
            </section>
          </div>
        )}

        {/* ===== TEXT SEARCH ===== */}
        {tab === 'text' && (
          <div className="layout">
            <section className="panel left-panel">
              <div className="panel-title">
                <span className="step">🔍</span>
                <div>
                  <h2>Search by Keyword</h2>
                  <p className="panel-sub">Find products by name, type, or description</p>
                </div>
              </div>

              <form onSubmit={handleTextSearch} className="text-form">
                <div className="search-input-wrapper">
                  <input
                    className="field-input"
                    value={textQuery}
                    onChange={e => setTextQuery(e.target.value)}
                    placeholder={isListening ? 'Listening…' : 'e.g. luxury watch, nike sneakers, leather bag…'}
                  />
                  <button
                    type="button"
                    className={`mic-btn ${isListening ? 'mic-active' : ''}`}
                    onClick={isListening ? stopListening : startListening}
                    title={isListening ? 'Stop recording' : 'Search by voice'}
                    aria-label={isListening ? 'Stop recording' : 'Voice search'}
                  >
                    {isListening ? (
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                        <rect x="6" y="6" width="12" height="12" rx="2"/>
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                        <path d="M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4zm-1.5 14.94A7.003 7.003 0 0 1 5 9H3a9.003 9.003 0 0 0 7.5 8.94V21h3v-3.06A9.003 9.003 0 0 0 21 9h-2a7 7 0 0 1-5.5 6.94V18h-3v-2.06z"/>
                      </svg>
                    )}
                  </button>
                </div>
                <select className="field-select" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
                  <option value="">All categories</option>
                  {categories.map(c => (
                    <option key={c.name} value={c.name}>{c.name} ({c.count})</option>
                  ))}
                </select>
                <button className="btn-primary" type="submit" disabled={search.loading}>
                  {search.loading ? 'Searching…' : 'Search Products'}
                </button>
              </form>

              {/* Quick tag pills 
              <div className="quick-tags">
                <span className="demo-label">Quick tags →</span>
                {['watch', 'luxury watch', 'sneakers', 'bag', 'sunglasses', 'smartphone', 'laptop'].map(t => (
                  <button key={t} className="quick-chip" onClick={() => setTextQuery(t)}>{t}</button>
                ))}
              </div>*/}

              {search.error && <div className="error-msg">⚠ {search.error}</div>}
              {voiceError && <div className="error-msg">🎙 {voiceError}</div>}
            </section>

            <section className="panel right-panel">
              <div className="panel-title">
                <span className="step">📦</span>
                <div>
                  <h2>Results</h2>
                  {search.products && <p className="panel-sub">{search.products.length} products found</p>}
                </div>
              </div>

              {!search.products && !search.loading && (
                <div className="empty-hint"><p>Enter a keyword to search the catalog</p></div>
              )}

              <ProductGrid
                products={search.products}
                loading={search.loading}
                onSimilarClick={handleSimilarClick}
              />
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
