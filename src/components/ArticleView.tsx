import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Printer,
  Copy,
  Check,
  FileCheck2,
  AlertTriangle,
  ExternalLink,
  ScrollText,
} from 'lucide-react';
import { NewsSource, PoliticalLean, StoryCluster } from '../../shared/types';
import {
  buildCentralArticle,
  centralArticleToPlainText,
} from '../../shared/synthesis';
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
  const article = useMemo(
    () => buildCentralArticle(story, sourcesMap, customOverrides),
    [story, sourcesMap, customOverrides]
  );
  const isDeveloping = story.verificationStatus === 'developing-single-source';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(centralArticleToPlainText(article));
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
            <span className="article-byline">{article.byline}</span>
            <span className="mono article-byline-meta">
              {article.wordCount} words · {article.readingTimeMin} min read · Updated{' '}
              {formatRelativeUtc(article.updatedAt)}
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
          {article.sections.map((section) => (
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
