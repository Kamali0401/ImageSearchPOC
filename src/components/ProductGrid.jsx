import React, { useState } from 'react';
import { similarSearch } from '../services/api';

// ── Single card ───────────────────────────────────────────────────────────────
export const ProductCard = ({ product, onSimilarClick }) => {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError]   = useState(false);
  const matchPct = Math.round((product.matchScore || 0) * 100);

  return (
    <div className="product-card">
      {/* Image */}
      <div className="product-img-wrap">
        {!imgLoaded && !imgError && <div className="img-placeholder"><div className="spin-sm" /></div>}
        {imgError
          ? <div className="img-placeholder" style={{ color: '#555', fontSize: 12 }}>No image</div>
          : (
            <img
              src={product.imageUrl}
              alt={product.name}
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              style={{ opacity: imgLoaded ? 1 : 0 }}
              className="product-img"
            />
          )
        }

        {/* Category pill */}
        <span className="product-cat-badge">{product.category}</span>

        {/* Match score */}
        {matchPct > 0 && (
          <span className="product-match-badge" style={{
            background: matchPct >= 50 ? 'rgba(76,175,80,0.85)' : 'rgba(158,158,158,0.75)'
          }}>
            {matchPct}%
          </span>
        )}
      </div>

      {/* Info */}
      <div className="product-info">
        <p className="product-name">{product.name}</p>
        <p className="product-price">${product.price.toLocaleString()}</p>

        {/* Matched tags */}
        {product.matchedTags?.length > 0 && (
          <div className="matched-tags">
            {product.matchedTags.slice(0, 3).map(t => (
              <span key={t} className="matched-tag">{t}</span>
            ))}
          </div>
        )}

        {/* Find similar button */}
        <button
          className="btn-similar"
          onClick={() => onSimilarClick?.(product)}
        >
          Find similar →
        </button>
      </div>
    </div>
  );
};

// ── Grid with loading / empty states ─────────────────────────────────────────
const ProductGrid = ({ products, loading, emptyMessage, onSimilarClick }) => {
  if (loading) {
    return (
      <div className="grid-loading">
        <div className="spin" />
        <p>Searching catalog…</p>
      </div>
    );
  }

  if (!products) return null;

  if (products.length === 0) {
    return (
      <div className="grid-empty">
        <span style={{ fontSize: 44 }}>🔍</span>
        <p>{emptyMessage || 'No products matched.'}</p>
      </div>
    );
  }

  return (
    <div className="product-grid">
      {products.map(p => (
        <ProductCard key={p.id} product={p} onSimilarClick={onSimilarClick} />
      ))}
    </div>
  );
};

export default ProductGrid;
