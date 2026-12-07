import React from 'react';

export const MethodologyView: React.FC = () => {
  return (
    <div style={{ padding: '24px 0 64px' }}>
      <section className="dossier-header" style={{ marginBottom: '24px' }}>
        <div className="mono" style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>
          EDITORIAL ARCHITECTURE & PEER AUDIT NOTES
        </div>
        <h1 className="dossier-title" style={{ fontSize: '28px' }}>
          How PARALLAX Differs From Conventional Bias Aggregators
        </h1>
        <p className="dossier-subhead" style={{ marginBottom: 0 }}>
          Built from academic media-literacy findings (Columbia Journalism Review, PLOS ONE
          blindspot trials, and multi-rater reliability audits) to address the structural flaws of
          first-generation news bias bars.
        </p>
      </section>

      <section className="panel-box" style={{ marginBottom: '24px' }}>
        <h2 className="panel-heading">Optional: Free LLM Synthesis of the Central Article</h2>
        <p style={{ fontSize: '13.5px', color: 'var(--ink-secondary)', lineHeight: 1.55, margin: 0 }}>
          Every article ships with a deterministic, fully sourced synthesis written from the cluster’s
          verified material. Readers who want a more fluid prose rewrite can regenerate the article
          with a free LLM — Chrome’s on-device Gemini Nano, an in-browser WebLLM (Llama 3.2 3B),
          Gemini/Groq/OpenRouter free tiers with their own keys, or local Ollama. All routes send
          only the same verified cluster bundle to the model (system rules: ground every claim,
          attribute camp framings, never invent). Keys are stored exclusively in the reader’s
          browser; AI-written versions are always labeled and link back to the linked sources, with
          one-click revert to the verified template.
        </p>
      </section>

      <div className="dossier-two-col">
        <div className="panel-box">
          <h2 className="panel-heading">Five Flaws Identified in Peer Research</h2>
          <ol style={{ paddingLeft: '18px', margin: 0, display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '14px' }}>
            <li>
              <strong>Paywalling Truth Signals:</strong> Ground News locks Factuality ($39.99/yr)
              and Media Ownership ($99.99/yr) behind subscriptions, leaving free users with only a
              Left/Right bar—teaching readers to mistake 50/50 partisan balance for accuracy.
            </li>
            <li>
              <strong>Publisher Score ≠ Article Framing:</strong> Applying one static badge to an
              entire domain conflates straight wire reporting with editorial boards (for example,
              <em> Wall Street Journal</em> News vs. <em>WSJ</em> Opinion).
            </li>
            <li>
              <strong>Blindspot False Equivalency:</strong> Asymmetric coverage feeds routinely mix
              underreported high-rigor stories with single-source claims ignored by other newsrooms
              because they failed verification.
            </li>
            <li>
              <strong>Opaque Composite Averaging:</strong> Averaging AllSides, Ad Fontes, and MBFC
              conceals sharp methodological disagreements and U.S.-centric 1D distortions on
              international and libertarian outlets.
            </li>
            <li>
              <strong>Passive Labels Without Lexical Proof:</strong> Showing a red or blue badge
              rarely shifts reader comprehension unless paired with concrete evidence of omitted
              context and contested word choice.
            </li>
          </ol>
        </div>

        <div className="panel-box">
          <h2 className="panel-heading">How PARALLAX Resolves Each Gap</h2>
          <ol style={{ paddingLeft: '18px', margin: 0, display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '14px' }}>
            <li>
              <strong>100% Open Ownership & Rigor:</strong> Parent ownership class, billionaire or
              sovereign backing, funding model, and primary-source rigor appear directly on story
              dossiers and in the Source Ledger.
            </li>
            <li>
              <strong>Desk-Separated, Article-Level Scoring:</strong> News, Analysis, Investigative,
              and Opinion desks are explicitly distinguished and plotted on a 2D Framing × Rigor
              matrix.
            </li>
            <li>
              <strong>Agreed Core + Omission Audit:</strong> Every cluster separates cross-spectrum
              verified facts from each camp’s synthesis and explicitly documents what Left, Center,
              and Right coverage leaves out.
            </li>
            <li>
              <strong>Lexical Framing Diffs:</strong> Side-by-side tables expose exact contested
              terms (e.g., <em>“3% digital levy”</em> vs. <em>“Brussels tech shakedown”</em>).
            </li>
            <li>
              <strong>Verification Guardrails on Asymmetry:</strong> Coverage Asymmetry cards carry
              mandatory sourcing provenance tags and a one-click filter to hide developing
              single-source claims.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
};
