import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Sun, Moon, ArrowUpRight } from 'lucide-react';
import {
  NewsSource,
  PoliticalLean,
  StoryArticle,
  StoryCategory,
  StoryCluster,
} from '../shared/types';
import { NEWS_SOURCES, SOURCE_MAP } from '../shared/sources';
import { INITIAL_STORY_CLUSTERS } from '../shared/stories';
import { computeCoverageDistribution } from '../shared/analyzer';
import { StoryCard } from './components/StoryCard';
import { StoryDossier } from './components/StoryDossier';
import { AsymmetryView } from './components/AsymmetryView';
import { SourceLedgerView } from './components/SourceLedgerView';
import { WireDeskStudio } from './components/WireDeskStudio';
import { ReadingDietView, ReadLedgerEntry } from './components/ReadingDietView';
import { MethodologyView } from './components/MethodologyView';
import { SpectrumBar } from './components/SpectrumBar';
import { formatLeanLabel, formatVerificationLabel } from './utils/labels';

type NavTab =
  | 'wire'
  | 'dossier'
  | 'asymmetry'
  | 'sources'
  | 'studio'
  | 'diet'
  | 'methodology';

const CATEGORIES: Array<'All Desks' | StoryCategory> = [
  'All Desks',
  'World',
  'Policy & Law',
  'Economy & Trade',
  'Tech & Security',
  'Climate & Health',
];

const OVERRIDES_STORAGE_KEY = 'parallax_source_overrides_v1';
const DIET_STORAGE_KEY = 'parallax_reading_ledger_v1';
const THEME_STORAGE_KEY = 'parallax_paper_theme_v1';
const CUSTOM_CLUSTERS_STORAGE_KEY = 'parallax_static_custom_clusters_v1';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('wire');
  const [selectedStoryId, setSelectedStoryId] = useState<string>(
    INITIAL_STORY_CLUSTERS[0].id
  );
  const [stories, setStories] = useState<StoryCluster[]>(INITIAL_STORY_CLUSTERS);
  const [sources, setSources] = useState<NewsSource[]>(NEWS_SOURCES);

  const [selectedCategory, setSelectedCategory] = useState<'All Desks' | StoryCategory>(
    'All Desks'
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'recent' | 'most-sources' | 'asymmetry'>('recent');

  const [theme, setTheme] = useState<'paper' | 'ink'>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'ink' ? 'ink' : 'paper';
    } catch {
      return 'paper';
    }
  });

  const [customOverrides, setCustomOverrides] = useState<Record<string, PoliticalLean>>(() => {
    try {
      const saved = localStorage.getItem(OVERRIDES_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [readEntries, setReadEntries] = useState<ReadLedgerEntry[]>(() => {
    try {
      const saved = localStorage.getItem(DIET_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage quota errors
    }
  }, [theme]);

  const [runtimeMode, setRuntimeMode] = useState<'server-sqlite' | 'github-pages-static'>(
    'server-sqlite'
  );
  const [staticGeneratedAt, setStaticGeneratedAt] = useState<string | null>(null);

  // Hydrate from Express backend when running full-stack, OR from ./live-wire.json on GitHub Pages
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let loadedFromApi = false;
      try {
        const [storiesRes, sourcesRes] = await Promise.all([
          fetch('/api/stories'),
          fetch('/api/sources'),
        ]);
        const contentType = storiesRes.headers.get('content-type') || '';
        if (!cancelled && storiesRes.ok && contentType.includes('application/json')) {
          const data = await storiesRes.json();
          if (Array.isArray(data.stories) && data.stories.length > 0) {
            setStories(data.stories);
            setRuntimeMode('server-sqlite');
            loadedFromApi = true;
          }
        }
        if (
          !cancelled &&
          sourcesRes.ok &&
          (sourcesRes.headers.get('content-type') || '').includes('application/json')
        ) {
          const data = await sourcesRes.json();
          if (Array.isArray(data.sources) && data.sources.length > 0) {
            setSources(data.sources);
          }
        }
      } catch {
        // Not running behind Express API — fall through to GitHub Pages static JSON wire
      }

      if (!loadedFromApi && !cancelled) {
        setRuntimeMode('github-pages-static');
        let localCustom: StoryCluster[] = [];
        try {
          const rawSaved = localStorage.getItem(CUSTOM_CLUSTERS_STORAGE_KEY);
          if (rawSaved) localCustom = JSON.parse(rawSaved);
        } catch {
          // ignore
        }

        try {
          const staticRes = await fetch('./live-wire.json', { cache: 'no-store' });
          if (!cancelled && staticRes.ok) {
            const snapshot = await staticRes.json();
            if (snapshot?.generatedAt) {
              setStaticGeneratedAt(snapshot.generatedAt);
            }
            if (Array.isArray(snapshot?.stories) && snapshot.stories.length > 0) {
              setStories([...localCustom, ...snapshot.stories]);
              setSelectedStoryId(
                localCustom[0]?.id || snapshot.stories[0]?.id || INITIAL_STORY_CLUSTERS[0].id
              );
              return;
            }
          }
        } catch {
          // Fallback to bundled stories + localStorage clusters
        }

        if (!cancelled && localCustom.length > 0) {
          setStories([...localCustom, ...INITIAL_STORY_CLUSTERS]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // '/' keyboard shortcut for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const sourcesMap = useMemo(() => {
    const map: Record<string, NewsSource> = { ...SOURCE_MAP };
    for (const s of sources) {
      map[s.id] = s;
    }
    return map;
  }, [sources]);

  const handleOverrideChange = (sourceId: string, lean: PoliticalLean | null) => {
    setCustomOverrides((prev) => {
      const next = { ...prev };
      if (lean === null) {
        delete next[sourceId];
      } else {
        next[sourceId] = lean;
      }
      try {
        localStorage.setItem(OVERRIDES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleResetAllOverrides = () => {
    setCustomOverrides({});
    try {
      localStorage.removeItem(OVERRIDES_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleRecordRead = (article: StoryArticle, effectiveLean: PoliticalLean) => {
    setReadEntries((prev) => {
      if (prev.some((e) => e.articleId === article.id)) return prev;
      const entry: ReadLedgerEntry = {
        articleId: article.id,
        headline: article.headline,
        sourceId: article.sourceId,
        effectiveLean,
        rigorScore: article.articleRigorScore,
        deskType: article.deskType,
        readAt: new Date().toISOString(),
      };
      const next = [entry, ...prev];
      try {
        localStorage.setItem(DIET_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleClearLedger = () => {
    setReadEntries([]);
    try {
      localStorage.removeItem(DIET_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleOpenStory = (storyId: string) => {
    setSelectedStoryId(storyId);
    setActiveTab('dossier');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePublishClusters = (
    newClusters: StoryCluster[],
    fullServerStories?: StoryCluster[]
  ) => {
    if (Array.isArray(fullServerStories) && fullServerStories.length > 0) {
      setStories(fullServerStories);
      return;
    }
    setStories((prev) => {
      const existingIds = new Set(prev.map((s) => s.id));
      const uniqueNew = newClusters.filter((c) => !existingIds.has(c.id));
      const next = [...uniqueNew, ...prev];
      if (runtimeMode === 'github-pages-static') {
        try {
          const prevSaved: StoryCluster[] = JSON.parse(
            localStorage.getItem(CUSTOM_CLUSTERS_STORAGE_KEY) || '[]'
          );
          localStorage.setItem(
            CUSTOM_CLUSTERS_STORAGE_KEY,
            JSON.stringify([...uniqueNew, ...prevSaved])
          );
        } catch {
          // ignore storage quota
        }
      }
      return next;
    });
  };

  const filteredStories = useMemo(() => {
    const list = stories.filter((s) => {
      if (selectedCategory !== 'All Desks' && s.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${s.neutralHeadline} ${s.subhead} ${s.dateline} ${s.category} ${s.articles
          .map((a) => a.headline)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'most-sources') return b.articles.length - a.articles.length;
      if (sortBy === 'asymmetry') return b.asymmetry.asymmetryScore - a.asymmetry.asymmetryScore;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [stories, selectedCategory, searchQuery, sortBy]);

  const activeStory = useMemo(
    () => stories.find((s) => s.id === selectedStoryId) || stories[0],
    [stories, selectedStoryId]
  );

  const allWireArticles = useMemo(
    () => stories.flatMap((s) => s.articles),
    [stories]
  );

  const wireWideDistribution = useMemo(
    () => computeCoverageDistribution(allWireArticles, customOverrides, sourcesMap),
    [allWireArticles, customOverrides, sourcesMap]
  );

  const asymmetricHighlights = useMemo(
    () => stories.filter((s) => s.asymmetry.skewDirection !== 'balanced'),
    [stories]
  );

  const readArticleIds = useMemo(
    () => new Set(readEntries.map((e) => e.articleId)),
    [readEntries]
  );

  return (
    <div>
      {/* Broadsheet Masthead */}
      <header className="masthead">
        <div className="container">
          <div className="masthead-utility">
            <div className="masthead-utility-group mono">
              <span>MONDAY, DECEMBER 7, 2026 · INTERNATIONAL EDITION</span>
              <span>·</span>
              <span>
                {stories.length} EVENT CLUSTERS / {allWireArticles.length} DISPATCHES /{' '}
                {sources.length} INDEXED OUTLETS
              </span>
            </div>

            <div className="masthead-utility-group">
              <span className="mono">
                EDITION SPECTRUM: L {wireWideDistribution.leftWingPct}% · C{' '}
                {wireWideDistribution.centerPct}% · R {wireWideDistribution.rightWingPct}%
              </span>
              <button
                type="button"
                className="btn-editorial"
                style={{ padding: '3px 9px', fontSize: '11.5px' }}
                onClick={() => setTheme((prev) => (prev === 'paper' ? 'ink' : 'paper'))}
              >
                {theme === 'paper' ? <Moon size={12} /> : <Sun size={12} />}
                {theme === 'paper' ? 'Late Edition (Ink)' : 'Broadsheet Paper'}
              </button>
            </div>
          </div>

          <div className="masthead-main">
            <div className="masthead-ear">
              <strong>Open Ownership & Rigor Standard</strong>
              <div>
                Zero paywalls on media ownership, reporting rigor, or news-vs-opinion desk splits.
              </div>
            </div>

            <div
              className="brand-lockup"
              onClick={() => setActiveTab('wire')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setActiveTab('wire');
              }}
            >
              <h1 className="brand-title">PARALLAX</h1>
              <div className="brand-subtitle">
                Cross-Spectrum Wire · Lexical Framing & Omission Ledger
              </div>
            </div>

            <div className="masthead-ear masthead-ear-right">
              <div style={{ textAlign: 'right' }}>
                <strong>Deterministic Audit</strong>
                <div>Agreed baseline facts separated from partisan spin</div>
              </div>
            </div>
          </div>

          <nav className="nav-bar" aria-label="Primary sections">
            <div className="nav-tabs">
              <button
                type="button"
                className={`nav-tab ${activeTab === 'wire' ? 'active' : ''}`}
                onClick={() => setActiveTab('wire')}
              >
                Front Wire <span className="nav-count">{stories.length}</span>
              </button>

              <button
                type="button"
                className={`nav-tab ${activeTab === 'dossier' ? 'active' : ''}`}
                onClick={() => setActiveTab('dossier')}
              >
                Side-by-Side Dossier
              </button>

              <button
                type="button"
                className={`nav-tab ${activeTab === 'asymmetry' ? 'active' : ''}`}
                onClick={() => setActiveTab('asymmetry')}
              >
                Coverage Asymmetry <span className="nav-count">{asymmetricHighlights.length}</span>
              </button>

              <button
                type="button"
                className={`nav-tab ${activeTab === 'sources' ? 'active' : ''}`}
                onClick={() => setActiveTab('sources')}
              >
                Source & Ownership Ledger <span className="nav-count">{sources.length}</span>
              </button>

              <button
                type="button"
                className={`nav-tab ${activeTab === 'studio' ? 'active' : ''}`}
                onClick={() => setActiveTab('studio')}
              >
                Ingest & Framing Desk
              </button>

              <button
                type="button"
                className={`nav-tab ${activeTab === 'diet' ? 'active' : ''}`}
                onClick={() => setActiveTab('diet')}
              >
                Reading Ledger <span className="nav-count">{readEntries.length}</span>
              </button>

              <button
                type="button"
                className={`nav-tab ${activeTab === 'methodology' ? 'active' : ''}`}
                onClick={() => setActiveTab('methodology')}
              >
                Methodology
              </button>
            </div>

            <div className="search-box">
              <Search size={14} color="var(--ink-muted)" />
              <input
                ref={searchInputRef}
                type="search"
                placeholder="Search dispatches, outlets, regions..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeTab !== 'wire') setActiveTab('wire');
                }}
              />
              <span className="kbd-hint">/</span>
            </div>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="container">
        {activeTab === 'wire' && (
          <>
            <div className="desk-strip">
              <div className="desk-filters" role="tablist" aria-label="Story category desks">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`desk-chip ${selectedCategory === cat ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="mono" style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>
                  ORDER BY:
                </span>
                <select
                  aria-label="Sort story clusters"
                  className="editorial-select"
                  style={{ width: 'auto', padding: '4px 9px', fontSize: '12px' }}
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'recent' | 'most-sources' | 'asymmetry')
                  }
                >
                  <option value="recent">Latest Wire Update</option>
                  <option value="most-sources">Highest Source Count</option>
                  <option value="asymmetry">Greatest Coverage Asymmetry</option>
                </select>
              </div>
            </div>

            <div className="wire-layout">
              <div className="wire-main">
                {filteredStories.length > 0 ? (
                  <>
                    <StoryCard
                      story={filteredStories[0]}
                      isLead
                      sourcesMap={sourcesMap}
                      customOverrides={customOverrides}
                      onOpenStory={handleOpenStory}
                    />
                    <div className="story-list">
                      {filteredStories.slice(1).map((story) => (
                        <StoryCard
                          key={story.id}
                          story={story}
                          sourcesMap={sourcesMap}
                          customOverrides={customOverrides}
                          onOpenStory={handleOpenStory}
                        />
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="panel-box" style={{ padding: '40px', textAlign: 'center' }}>
                    No event clusters match “{searchQuery}” in {selectedCategory}.
                  </div>
                )}
              </div>

              {/* Right Broadsheet Rail */}
              <aside className="wire-sidebar">
                {/* Coverage Asymmetry Rail */}
                <section className="rail-section">
                  <h2 className="rail-title">
                    <span>Coverage Asymmetry Watch</span>
                    <button
                      type="button"
                      className="btn-editorial"
                      style={{ padding: '2px 7px', fontSize: '10.5px' }}
                      onClick={() => setActiveTab('asymmetry')}
                    >
                      All <ArrowUpRight size={11} />
                    </button>
                  </h2>
                  <p className="rail-desc">
                    Stories heavily covered by one political camp and overlooked by the other—paired
                    with mandatory primary-source verification labels.
                  </p>

                  {asymmetricHighlights.map((story) => {
                    const dist = computeCoverageDistribution(
                      story.articles,
                      customOverrides,
                      sourcesMap
                    );
                    return (
                      <div
                        key={story.id}
                        className="asymmetry-item"
                        onClick={() => handleOpenStory(story.id)}
                      >
                        <span className={`asymmetry-badge ${story.asymmetry.skewDirection}`}>
                          {story.asymmetry.skewDirection === 'left-heavy'
                            ? `Overlooked by Right · L ${dist.leftWingPct}% vs R ${dist.rightWingPct}%`
                            : `Overlooked by Left · R ${dist.rightWingPct}% vs L ${dist.leftWingPct}%`}
                        </span>
                        <h3 className="asymmetry-headline">{story.neutralHeadline}</h3>
                        <div className="mono" style={{ fontSize: '11px', color: 'var(--ink-muted)' }}>
                          Guardrail: {formatVerificationLabel(story.verificationStatus)}
                        </div>
                      </div>
                    );
                  })}
                </section>

                {/* News vs Opinion Split Explainer */}
                <section className="rail-section">
                  <h2 className="rail-title">Desk Split Spotlight</h2>
                  <p className="rail-desc">
                    Why publisher-level scores mislead: several major papers run Center/High-Rigor
                    newsrooms alongside strongly ideological Opinion boards.
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12.5px' }}>
                    {sources
                      .filter((s) => s.opinionDeskLean && s.opinionDeskLean !== s.defaultLean)
                      .slice(0, 4)
                      .map((src) => (
                        <div
                          key={src.id}
                          style={{
                            paddingBottom: '9px',
                            borderBottom: '1px solid var(--rule-hairline)',
                          }}
                        >
                          <div style={{ fontWeight: 700, marginBottom: '4px' }}>{src.name}</div>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <span className={`lean-pill ${src.defaultLean}`}>
                              News: {formatLeanLabel(src.defaultLean)}
                            </span>
                            {src.opinionDeskLean && (
                              <span className={`lean-pill ${src.opinionDeskLean}`}>
                                Opinion: {formatLeanLabel(src.opinionDeskLean)}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </section>

                {/* Edition Balance & Local Diet Summary */}
                <section className="rail-section">
                  <h2 className="rail-title">Your Session Reading Ledger</h2>
                  <p className="rail-desc">
                    Private local tally of articles you have logged or clicked across the spectrum.
                  </p>
                  {readEntries.length > 0 ? (
                    <SpectrumBar
                      distribution={{
                        left: readEntries.filter((e) => e.effectiveLean === 'left').length,
                        leanLeft: readEntries.filter((e) => e.effectiveLean === 'lean-left').length,
                        center: readEntries.filter((e) => e.effectiveLean === 'center').length,
                        leanRight: readEntries.filter((e) => e.effectiveLean === 'lean-right')
                          .length,
                        right: readEntries.filter((e) => e.effectiveLean === 'right').length,
                        total: readEntries.length,
                        leftWingPct: Math.round(
                          (readEntries.filter(
                            (e) => e.effectiveLean === 'left' || e.effectiveLean === 'lean-left'
                          ).length /
                            readEntries.length) *
                            100
                        ),
                        rightWingPct: Math.round(
                          (readEntries.filter(
                            (e) => e.effectiveLean === 'right' || e.effectiveLean === 'lean-right'
                          ).length /
                            readEntries.length) *
                            100
                        ),
                        centerPct: Math.round(
                          (readEntries.filter((e) => e.effectiveLean === 'center').length /
                            readEntries.length) *
                            100
                        ),
                      }}
                      compact
                    />
                  ) : (
                    <div className="mono" style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>
                      0 dispatches logged yet. Open any story dossier to log reads.
                    </div>
                  )}
                </section>
              </aside>
            </div>
          </>
        )}

        {activeTab === 'dossier' && activeStory && (
          <StoryDossier
            story={activeStory}
            sourcesMap={sourcesMap}
            customOverrides={customOverrides}
            readArticleIds={readArticleIds}
            onRecordRead={handleRecordRead}
            onBack={() => setActiveTab('wire')}
          />
        )}

        {activeTab === 'asymmetry' && (
          <AsymmetryView
            stories={stories}
            sourcesMap={sourcesMap}
            customOverrides={customOverrides}
            onOpenStory={handleOpenStory}
          />
        )}

        {activeTab === 'sources' && (
          <SourceLedgerView
            sources={sources}
            customOverrides={customOverrides}
            onOverrideChange={handleOverrideChange}
            onResetAllOverrides={handleResetAllOverrides}
          />
        )}

        {activeTab === 'studio' && (
          <WireDeskStudio
            sources={sources}
            runtimeMode={runtimeMode}
            staticGeneratedAt={staticGeneratedAt}
            onPublishClusters={handlePublishClusters}
            onOpenStory={handleOpenStory}
          />
        )}

        {activeTab === 'diet' && (
          <ReadingDietView
            entries={readEntries}
            sourcesMap={sourcesMap}
            onClearLedger={handleClearLedger}
          />
        )}

        {activeTab === 'methodology' && <MethodologyView />}
      </main>

      <footer className="site-footer">
        <div
          className="container"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div>
            <strong className="serif" style={{ fontSize: '16px', color: 'var(--ink-primary)' }}>
              PARALLAX WIRE
            </strong>{' '}
            · Cross-Spectrum News Aggregation, Lexical Framing & Media Ownership Ledger.
          </div>
          <div className="mono" style={{ fontSize: '11.5px' }}>
            ZERO REMOTE TRACKING · UNPAYWALLED OWNERSHIP & RIGOR · ARTICLE-LEVEL DESK SEPARATION
          </div>
        </div>
      </footer>
    </div>
  );
};
