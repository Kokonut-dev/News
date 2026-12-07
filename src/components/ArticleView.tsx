import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Printer,
  Copy,
  Check,
  FileCheck2,
  AlertTriangle,
  ExternalLink,
  ScrollText,
  PenLine,
  Loader2,
  RotateCcw,
  KeyRound,
} from 'lucide-react';
import { NewsSource, PoliticalLean, StoryCluster } from '../../shared/types';
import {
  buildCentralArticle,
  centralArticleToPlainText,
} from '../../shared/synthesis';
import { buildSynthesisPrompt } from '../../shared/llm-prompt';
import {
  FREE_LLM_PROVIDERS,
  LlmProviderId,
  generateFreeLlmArticle,
  loadStoredKeys,
  storeKey,
} from '../utils/llm';
import { formatRelativeUtc } from '../utils/labels';

interface Props {
  story: StoryCluster;
  sourcesMap: Record<string, NewsSource>;
  customOverrides: Record<string, PoliticalLean>;
  onBackToWire: () => void;
}

export const ArticleView: React.FC<Props> = ({
  story,
  sourcesMap,
  customOverrides,
  onBackToWire,
}) => {
  const [copied, setCopied] = useState<boolean>(false);
  const [aiProvider, setAiProvider] = useState<LlmProviderId>(() => {
    try {
      const saved = localStorage.getItem('parallax_llm_provider_v1');
      return (FREE_LLM_PROVIDERS.some((p) => p.id === saved) ? saved : 'gemini-free') as LlmProviderId;
    } catch {
      return 'gemini-free';
    }
  });
  const [aiKey, setAiKey] = useState<string>(() => {
    try {
      return loadStoredKeys()[aiProvider] || '';
    } catch {
      return '';
    }
  });
  const [aiBusy, setAiBusy] = useState<boolean>(false);
  const [aiProgress, setAiProgress] = useState<string>('');
  const [aiError, setAiError] = useState<string>('');
  const [aiText, setAiText] = useState<string>('');
  const [aiMeta, setAiMeta] = useState<{ provider: string; model: string } | null>(null);

  const article = useMemo(
    () => buildCentralArticle(story, sourcesMap, customOverrides),
    [story, sourcesMap, customOverrides]
  );

  useEffect(() => {
    try {
      localStorage.setItem('parallax_llm_provider_v1', aiProvider);
      setAiKey(loadStoredKeys()[aiProvider] || '');
    } catch {
      // ignore
    }
    setAiError('');
  }, [aiProvider]);

  // Reset any AI draft when switching stories
  useEffect(() => {
    setAiText('');
    setAiMeta(null);
    setAiError('');
    setAiProgress('');
  }, [story.id]);

  const providerInfo = FREE_LLM_PROVIDERS.find((p) => p.id === aiProvider)!;

  const handleGenerateAiArticle = async () => {
    setAiBusy(true);
    setAiError('');
    setAiProgress('Preparing grounded prompt from verified material…');
    try {
      const { system, user } = buildSynthesisPrompt(story, article);
      const result = await generateFreeLlmArticle({
        system,
        user,
        provider: aiProvider,
        model: providerInfo.defaultModel,
        apiKey: aiKey,
        onProgress: (msg) => setAiProgress(msg),
      });
      if (aiKey.trim()) {
        storeKey(aiProvider, aiKey);
      }
      setAiText(result.text);
      setAiMeta({ provider: providerInfo.label, model: result.model });
      setAiProgress('');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleRevertToTemplate = () => {
    setAiText('');
    setAiMeta(null);
    setAiError('');
    setAiProgress('');
  };

  // Parse AI markdown-ish output into renderable blocks (headings + paragraphs)
  const aiBlocks = useMemo(() => {
    if (!aiText) return [];
    return aiText
      .split(/\n{2,}/)
      .map((block) => block.trim())
      .filter(Boolean)
      .map((block) => {
        const heading = block.match(/^#{1,6}\s+(.+)$/) || block.match(/^\*\*(.+)\*\*:?$/);
        if (heading) {
          return { type: 'heading' as const, text: heading[1].replace(/\*\*/g, '').trim() };
        }
        return { type: 'paragraph' as const, text: block.replace(/\*\*/g, '') };
      });
  }, [aiText]);

  const aiWordCount = useMemo(
    () => (aiText ? aiText.split(/\s+/).filter(Boolean).length : 0),
    [aiText]
  );
  const isDeveloping = story.verificationStatus === 'developing-single-source';

  const handleCopy = async () => {
    try {
      const text = aiText ? aiText.trim() : centralArticleToPlainText(article);
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard unavailable (permissions); select-none fallback is acceptable
      setCopied(false);
    }
  };

  return (
    <article className="article-view" aria-labelledby="article-title">
      <div className="dossier-backbar no-print">
        <button type="button" className="btn-editorial" onClick={onBackToWire}>
          <ArrowLeft size={14} aria-hidden="true" />
          Return to Front Wire
        </button>
        <div className="article-actions">
          <button type="button" className="btn-editorial" onClick={() => window.print()}>
            <Printer size={13} aria-hidden="true" />
            Print
          </button>
          <button
            type="button"
            className="btn-editorial"
            onClick={handleCopy}
            aria-live="polite"
          >
            {copied ? (
              <Check size={13} aria-hidden="true" />
            ) : (
              <Copy size={13} aria-hidden="true" />
            )}
            {copied ? 'Copied to clipboard' : 'Copy article text'}
          </button>
        </div>
      </div>

      {/* Article header sheet */}
      <header className="article-header">
        <div className="story-meta-row">
          <div className="kicker-group">
            <span className="kicker-cat">{article.category}</span>
            <span className="meta-sep">·</span>
            <span className="mono">{article.dateline}</span>
            <span className="meta-sep">·</span>
            <span className="mono">{story.wireCode}</span>
          </div>
          <span className={`verification-tag ${isDeveloping ? 'caution' : 'verified'}`}>
            {isDeveloping ? (
              <AlertTriangle size={12} aria-hidden="true" />
            ) : (
              <FileCheck2 size={12} aria-hidden="true" />
            )}
            {article.verificationLabel}
          </span>
        </div>

        <h1 id="article-title" className="article-title">
          {article.title}
        </h1>
        <p className="article-dek">{article.dek}</p>

        <div className="article-byline-row">
          <div className="article-byline-main">
            <span className="article-byline">
              {aiText ? `${aiMeta?.provider ?? 'Free LLM'} — AI synthesis` : article.byline}
            </span>
            <span className="mono article-byline-meta">
              {aiText ? aiWordCount : article.wordCount} words ·{' '}
              {aiText
                ? Math.max(1, Math.ceil(aiWordCount / 210))
                : article.readingTimeMin}{' '}
              min read · Updated {formatRelativeUtc(article.updatedAt)}
            </span>
          </div>
          {article.topicTags.length > 0 && (
            <ul className="topic-tag-row" aria-label="Topic tags">
              {article.topicTags.map((tag) => (
                <li key={tag} className="topic-tag">
                  #{tag}
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      <div className="article-columns">
        {/* Main reading column */}
        <div className="article-body">
          {aiText && (
            <div className="ai-synthesis-banner" role="status">
              <div>
                <strong>AI synthesis ({aiMeta?.provider})</strong> — generated from the same
                corroborated material below the banner. Read alongside the linked sources; wording
                may err.
                {aiMeta?.model && (
                  <span className="mono ai-model-tag">model: {aiMeta.model}</span>
                )}
              </div>
              <button
                type="button"
                className="btn-editorial"
                onClick={handleRevertToTemplate}
              >
                <RotateCcw size={12} aria-hidden="true" />
                Revert to verified template
              </button>
            </div>
          )}

          {aiText
            ? aiBlocks.map((block, idx) =>
                block.type === 'heading' ? (
                  <h2 key={idx} className="article-section-heading ai-inline-heading">
                    {block.text}
                  </h2>
                ) : (
                  <p key={idx}>{block.text}</p>
                )
              )
            : article.sections.map((section) => (
            <section key={section.id} className="article-section" aria-labelledby={section.heading ? `sec-${section.id}` : undefined}>
              {section.heading && (
                <h2 id={`sec-${section.id}`} className="article-section-heading">
                  {section.heading}
                </h2>
              )}
              {section.paragraphs.map((p, idx) =>
                section.id === 'documented' || section.id === 'method' ? (
                  <p key={idx} className="article-fact-line">
                    {p}
                  </p>
                ) : (
                  <p key={idx}>{p}</p>
                )
              )}
            </section>
          ))}

          {/* Source appendix with full links */}
          <section className="article-section" aria-labelledby="sec-sources">
            <h2 id="sec-sources" className="article-section-heading">
              Sources for this article
            </h2>
            <p className="article-sources-intro">
              Every outlet whose dispatch fed this synthesis, ordered by reporting rigor. Follow the
              links for the original coverage; PARALLAX never mirrors or republishes source text.
            </p>
            <ol className="article-sources-list">
              {article.sources.map((s) => (
                <li key={s.articleId} className="article-source-item">
                  <a
                    className="article-source-headline"
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {s.headline}
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                  <div className="article-source-meta mono">
                    <span className={`lean-pill ${s.lean}`}>{s.leanLabel}</span>
                    <span>{s.sourceName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{DESK_LABEL_PUBLIC[s.deskType]}</span>
                    <span aria-hidden="true">·</span>
                    <span>Rigor {s.rigorScore}/100</span>
                    <span aria-hidden="true">·</span>
                    <span>Owner: {s.ownerLabel}</span>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Bias adjustment rail */}
        <aside className="article-rail no-print" aria-label="Bias adjustments applied">
          <div className="rail-section">
            <h2 className="rail-title">
              <PenLine size={14} aria-hidden="true" />
              <span>Free LLM synthesis</span>
            </h2>
            <p className="rail-desc">
              Have a free model write this article from the exact same corroborated material —
              nothing else. Keys (if any) stay in this browser. No server round-trip; the default
              providers cost nothing.
            </p>

            <div className="ai-panel-field">
              <label htmlFor="ai-provider" className="ai-panel-label">
                Provider
              </label>
              <select
                id="ai-provider"
                className="editorial-select"
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value as LlmProviderId)}
              >
                {FREE_LLM_PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <p className="ai-panel-note">{providerInfo.note}</p>

            {providerInfo.requiresKey && (
              <div className="ai-panel-field">
                <label htmlFor="ai-key" className="ai-panel-label">
                  <KeyRound size={11} aria-hidden="true" /> {providerInfo.keyLabel}
                </label>
                <input
                  id="ai-key"
                  type="password"
                  className="ai-key-input"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={providerInfo.keyPlaceholder}
                  value={aiKey}
                  onChange={(e) => setAiKey(e.target.value)}
                />
                <a
                  className="ai-key-signup"
                  href={providerInfo.keySignupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Get a free key →
                </a>
              </div>
            )}

            <button
              type="button"
              className="btn-editorial-solid ai-generate-btn"
              onClick={handleGenerateAiArticle}
              disabled={aiBusy || (providerInfo.requiresKey && !aiKey.trim())}
              aria-busy={aiBusy}
            >
              {aiBusy ? (
                <Loader2 size={14} aria-hidden="true" className="spin" />
              ) : (
                <PenLine size={14} aria-hidden="true" />
              )}
              {aiBusy ? 'Writing…' : aiText ? 'Regenerate article' : 'Generate full article'}
            </button>
            {aiBusy && aiProgress && (
              <p className="ai-panel-status mono" role="status">
                {aiProgress}
              </p>
            )}
            {aiError && (
              <p className="ai-panel-error" role="alert">
                {aiError}
              </p>
            )}
          </div>

          <div className="rail-section">
            <h2 className="rail-title">
              <ScrollText size={14} aria-hidden="true" />
              <span>How bias was adjusted</span>
            </h2>
            <p className="rail-desc">
              This is a PARALLAX-generated neutral article. Every adjustment below was applied
              deterministically — no claim appears that is not corroborated in the linked sources.
            </p>
            <ol className="bias-adjust-list">
              {article.biasAdjustments.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ol>
          </div>

          <div className="rail-section">
            <h2 className="rail-title">Reading guide</h2>
            <ul className="rail-plain-list">
              <li>“What is documented” — corroborated, source-linked baseline facts.</li>
              <li>“How the three desks frame it” — equal-weight attribution, never merged.</li>
              <li>“What each side leaves out” — the omission audit per camp.</li>
              <li>“Contested terminology” — same fact, three vocabularies.</li>
              <li>“Provenance & rigor audit” — desk mix, ownership mix, verification status.</li>
            </ul>
          </div>
        </aside>
      </div>
    </article>
  );
};

const DESK_LABEL_PUBLIC: Record<string, string> = {
  news: 'News desk',
  investigative: 'Investigative',
  analysis: 'Analysis',
  opinion: 'Opinion',
};
