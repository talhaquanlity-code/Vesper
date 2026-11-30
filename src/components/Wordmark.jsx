import React from 'react';

export function Wordmark({ onClick }) {
  return (
    <div className="wordmark-row" onClick={onClick} role="button" tabIndex={0} style={{ cursor: 'pointer' }}>
      <span className="vesper-wordmark">Vesper</span>
      <span className="wordmark-lime-dot" />
    </div>
  );
}
