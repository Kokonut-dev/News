import React from 'react';
import {
  Globe2,
  Landmark,
  LineChart,
  Cpu,
  Leaf,
  LayoutGrid,
  ArrowUpRight,
  FileText,
} from 'lucide-react';
import { StoryCategory, StoryCluster } from '../../shared/types';

interface DeskSpec {
  category: StoryCategory;
  label: string;
  description: string;
  Icon: React.ComponentType<{ size?: number; 'aria-hidden'?: boolean }>;
}

const DESKS: DeskSpec[] = [
  {
    category: 'World',
    label: 'World',
    description:
      'Geopolitics, conflicts, diplomacy and international institutions, cross-checked across wire and foreign desks.',
    Icon: Globe2,
  },
  {
    category: 'Policy & Law',
    label: 'Policy & Law',
    description:
      'Congress, courts, regulations, elections and civil liberties — newsroom reporting, not campaign talking points.',
    Icon: Landmark,
  },
  {
    category: 'Economy & Trade',
    label: 'Economy & Trade',
    description:
      'Markets, central banks, trade, labor and industry coverage separated from editorial opinion pages.',
    Icon: LineChart,
  },
  {
    category: 'Tech & Security',
    label: 'Tech & Security',
    description:
      'Platforms, AI, cybersecurity and surveillance — audited for vendor hype and partisan tech framing.',
    Icon: Cpu,
  },
  {
    category: 'Climate & Health',
    label: 'Climate & Health',
    description:
      'Climate science, public health and environment desks, weighted for primary-source scientific rigor.',
    Icon: Leaf,
  },
];

interface Props {
  stories: StoryCluster[];
  onOpenSection: (category: StoryCategory | 'All Desks') => void;
  onOpenStory: (storyId: string) => void;
}

export const SectionsView: React.FC<Props> = ({ stories, onOpenSection, onOpenStory }) => {
  const counts = new Map<StoryCategory, number>();
  for (const s of stories) {
    counts.set(s.category, (counts.get(s.category) || 0) + 1);
  }

  return (
    <div className="sections-view">
      <header className="sections-header">
        <div className="kicker-group">
          <LayoutGrid size={14} aria-hidden="true" />
          <span className="kicker-cat">Desk Directory</span>
        </div>
        <h1 className="sections-title">All sections of the wire</h1>
        <p className="sections-subhead">
          PARALLAX organises every cross-spectrum cluster into one of five newsroom desks. Pick a
          desk to see only its clusters — search, sort, and comparison tools carry over.
        </p>
      </header>

      <ul className="sections-grid">
        {DESKS.map(({ category, label, description, Icon }) => {
          const deskStories = stories.filter((s) => s.category === category);
          const count = counts.get(category) || 0;
          const latest = deskStories
            .slice()
            .sort(
              (a, b) =>
                new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
            )[0];

          return (
            <li key={category} className="section-card">
              <div className="section-card-top">
                <div
                  className="section-card-icon"
                  aria-hidden="true"
                >
                  <Icon size={22} aria-hidden={true} />
                </div>
                <div>
                  <h2 className="section-card-title">{label}</h2>
                  <span className="mono section-card-count">
                    {count} {count === 1 ? 'cluster' : 'clusters'}
                  </span>
                </div>
              </div>
              <p className="section-card-desc">{description}</p>

              {latest && (
                <div className="section-card-latest">
                  <span className="mono section-card-latest-kicker">
                    <FileText size={11} aria-hidden="true" /> LATEST
                  </span>
                  <button
                    type="button"
                    className="section-card-latest-btn"
                    onClick={() => onOpenStory(latest.id)}
                  >
                    {latest.neutralHeadline}
                  </button>
                </div>
              )}

              <button
                type="button"
                className="btn-editorial-solid section-card-cta"
                onClick={() => onOpenSection(category)}
              >
                Open {label} desk
                <ArrowUpRight size={13} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>

      <div className="sections-footer mono">
        <span>
          {stories.length} TOTAL CLUSTERS ACROSS {DESKS.length} DESKS
        </span>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          className="crumb-btn"
          onClick={() => onOpenSection('All Desks')}
        >
          View all desks combined
        </button>
      </div>
    </div>
  );
};
