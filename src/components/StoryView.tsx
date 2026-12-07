import React from 'react';
import { ChevronRight, Newspaper, Scale } from 'lucide-react';
import { NewsSource, PoliticalLean, StoryArticle, StoryCluster } from '../../shared/types';
import { ArticleView } from './ArticleView';
import { StoryDossier } from './StoryDossier';

export type StoryFocus = 'article' | 'dossier';

interface Props {
  story: StoryCluster;
  sourcesMap: Record<string, NewsSource>;
  customOverrides: Record<string, PoliticalLean>;
  readArticleIds: Set<string>;
  onRecordRead: (article: StoryArticle, effectiveLean: PoliticalLean) => void;
  onBackToWire: () => void;
  onBackToSection: (category: StoryCluster['category']) => void;
  focus: StoryFocus;
  onFocusChange: (focus: StoryFocus) => void;
}

export const StoryView: React.FC<Props> = ({
  story,
  sourcesMap,
  customOverrides,
  readArticleIds,
  onRecordRead,
  onBackToWire,
  onBackToSection,
  focus,
  onFocusChange,
}) => {
  const shortHeadline =
    story.neutralHeadline.length > 72
      ? `${story.neutralHeadline.slice(0, 72).trimEnd()}…`
      : story.neutralHeadline;

  return (
    <div>
      {/* Hierarchical breadcrumb: Wire › Section › Story */}
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <button type="button" className="crumb-btn" onClick={onBackToWire}>
          Front Wire
        </button>
        <ChevronRight size={12} aria-hidden="true" className="crumb-sep" />
        <button
          type="button"
          className="crumb-btn"
          onClick={() => onBackToSection(story.category)}
        >
          {story.category}
        </button>
        <ChevronRight size={12} aria-hidden="true" className="crumb-sep" />
        <span aria-current="page" className="crumb-current">
          {shortHeadline}
        </span>
      </nav>

      {/* Level switch: the synthesized central article vs. the framing dossier */}
      <div className="story-focus-bar" role="tablist" aria-label="Story view mode">
        <button
          type="button"
          role="tab"
          aria-selected={focus === 'article'}
          className={`story-focus-tab ${focus === 'article' ? 'active' : ''}`}
          onClick={() => onFocusChange('article')}
        >
          <Newspaper size={14} aria-hidden="true" />
          <span>
            <strong>Full Central Article</strong>
            <small>Neutral synthesis with every bias adjustment disclosed</small>
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={focus === 'dossier'}
          className={`story-focus-tab ${focus === 'dossier' ? 'active' : ''}`}
          onClick={() => onFocusChange('dossier')}
        >
          <Scale size={14} aria-hidden="true" />
          <span>
            <strong>Framing Dossier</strong>
            <small>Side-by-side camp comparison, lexicon diff &amp; rigor matrix</small>
          </span>
        </button>
      </div>

      {focus === 'article' ? (
        <ArticleView
          story={story}
          sourcesMap={sourcesMap}
          customOverrides={customOverrides}
          onBackToWire={onBackToWire}
        />
      ) : (
        <StoryDossier
          story={story}
          sourcesMap={sourcesMap}
          customOverrides={customOverrides}
          readArticleIds={readArticleIds}
          onRecordRead={onRecordRead}
          onBack={onBackToWire}
        />
      )}
    </div>
  );
};
