'use client';

import { useEffect, useState } from 'react';
import { downloadModel, listBriefs, type Brief } from '../../src/briefs';
import { seasonalCollections } from '../../src/seasonalData';

export default function Requests() {
  const [briefs, setBriefs] = useState<Brief[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function refresh() {
    setLoading(true);
    setError('');
    try {
      setBriefs(await listBriefs());
    } catch {
      setError('This browser could not open your saved briefs.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, []);

  return (
    <main className="document-page">
      <nav className="document-nav"><a href="/serein/">← Serein</a><span>SAVED ON THIS DEVICE</span></nav>
      <h1>Saved briefs.</h1>
      <p className="lead">Your print briefs and messages are stored in this browser.</p>
      <div className="requests-toolbar">
        <span className="eyebrow">{briefs.length} saved</span>
        <button className="pill" onClick={refresh} disabled={loading}>{loading ? 'Loading…' : 'Refresh'}</button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {!loading && !error && !briefs.length && <p>Start with a <a className="text-link" href="/serein/commission/">custom print brief</a>.</p>}
      {briefs.map(brief => {
        const config = brief.configuration;
        const collection = config.collection ? seasonalCollections[config.collection].name : 'Rosé';
        return (
          <article className="request-item" key={brief.id}>
            <div>
              <h2>{collection}</h2>
              <span className="eyebrow">{brief.kind}</span>
              <small>{new Date(brief.created).toLocaleString()}</small>
            </div>
            <div>
              <p><strong>{brief.name}</strong> · {brief.email}</p>
              <p>{brief.message}</p>
              {brief.kind === 'commission' && <p>{[config.object, config.quantity + ' × ' + config.material, config.color, config.size + ' mm'].filter(Boolean).join(' · ')}</p>}
              <small>Reference / {brief.id}</small>
            </div>
            {brief.fileName && <button className="pill" onClick={() => downloadModel(brief).catch(() => setError('This browser could not download the model.'))}>Download model</button>}
          </article>
        );
      })}
      <p><a className="text-link" href="https://matter-atlas-exhibition.t8c2025.chatgpt.site/requests">Open the original signed-in inbox</a></p>
    </main>
  );
}
