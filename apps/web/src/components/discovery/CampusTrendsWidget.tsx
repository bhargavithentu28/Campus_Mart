import React from 'react';

export interface CampusTrendsWidgetProps {
  onSelectCategory?: (slug: string) => void;
  onSelectTag?: (tag: string) => void;
}

export function CampusTrendsWidget({ onSelectCategory, onSelectTag }: CampusTrendsWidgetProps) {
  const trendingTags = [
    { label: '🚲 Bicycles', slug: 'cycles' },
    { label: '📚 Textbooks (CLRS & M1/M2)', slug: 'books' },
    { label: '💻 MacBooks & iPads', slug: 'electronics' },
    { label: '📐 Drawing Boards & Kits', slug: 'lab-equipment' },
    { label: '🪑 Hostel Study Tables', slug: 'furniture' },
    { label: '📄 Handwritten Lecture Notes', slug: 'notes' }
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 py-1">
      <span className="text-xs font-display font-bold text-[#FAFAF9] uppercase tracking-wider">
        Popular on Campus:
      </span>
      {trendingTags.map((tag) => (
        <button
          key={tag.slug}
          onClick={() => {
            if (onSelectCategory) onSelectCategory(tag.slug);
            if (onSelectTag) onSelectTag(tag.slug);
          }}
          className="px-3 py-1 rounded-lg bg-[#14161C] hover:bg-[#1C1E26] border border-[#262934] text-xs font-medium text-[#FAFAF9] hover:border-[#D4FF00]/40 transition-colors"
        >
          {tag.label}
        </button>
      ))}
    </div>
  );
}
