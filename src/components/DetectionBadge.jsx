import React from 'react';

const DetectionBadge = ({ detection }) => {
  if (!detection) return null;
  const pct = Math.round(detection.confidence * 100);
  const barColor = pct >= 85 ? '#4caf50' : pct >= 65 ? '#ff9800' : '#9e9e9e';

  return (
    <div className="detection-badge">
      {/* Header */}
      <div className="detection-header">
        <span className="detection-icon">🤖</span>
        <span className="detection-title">AI Detection Result</span>
        <span className="detection-conf" style={{ color: barColor }}>{pct}% confident</span>
      </div>

      {/* Primary label */}
      <div className="detection-primary">
        <span className="detection-label-key">Detected:</span>
        <span className="detection-label-val">{detection.primaryLabel}</span>
      </div>

      {/* Description */}
      <p className="detection-desc">{detection.description}</p>

      {/* Confidence bar */}
      <div className="conf-bar-wrap">
        <div className="conf-bar-track">
          <div className="conf-bar-fill" style={{ width: `${pct}%`, background: barColor }} />
        </div>
      </div>

      {/* All labels */}
      <div className="detection-tags">
        {detection.detectedLabels.map(l => (
          <span key={l} className="dtag">{l}</span>
        ))}
      </div>
    </div>
  );
};

export default DetectionBadge;
