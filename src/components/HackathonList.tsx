import { useEffect, useMemo, useState } from 'react';
import type { HackathonItem } from '../lib/hackathonList';
import { parseHackathonList } from '../lib/hackathonList';

interface HackathonListProps {
  items?: HackathonItem[];
  srcUrl?: string;
  limit?: number;
  title?: string;
}

export default function HackathonList({ items = [], srcUrl, limit, title = 'Hackathons' }: HackathonListProps) {
  const [sortMode, setSortMode] = useState<'soonest' | 'latest' | 'category' | 'title'>('soonest');
  const [clientItems, setClientItems] = useState<HackathonItem[]>(items);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    // Prefer server-provided items if present.
    if (items.length > 0) {
      setClientItems(items);
      setLoadError(null);
      return;
    }

    if (!srcUrl) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(srcUrl, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        const parsed = parseHackathonList(text);
        if (!cancelled) {
          setClientItems(parsed);
          setLoadError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setClientItems([]);
          setLoadError(err instanceof Error ? err.message : 'Failed to load');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [items, srcUrl]);

  const categoryClass = (category: string) => {
    const c = category.toLowerCase();
    if (c.includes('ai') || c.includes('ml') || c.includes('agent')) return 'bg-violet-600/20 text-violet-200 border-violet-600/40';
    if (c.includes('cloud') || c.includes('devops') || c.includes('enterprise')) return 'bg-sky-600/20 text-sky-200 border-sky-600/40';
    if (c.includes('web2') || c.includes('open source') || c.includes('developer')) return 'bg-emerald-600/20 text-emerald-200 border-emerald-600/40';
    if (c.includes('web3') || c.includes('blockchain') || c.includes('crypto')) return 'bg-amber-600/20 text-amber-200 border-amber-600/40';
    if (c.includes('space') || c.includes('science') || c.includes('hardware')) return 'bg-indigo-600/20 text-indigo-200 border-indigo-600/40';
    if (c.includes('student') || c.includes('national') || c.includes('large-scale')) return 'bg-fuchsia-600/20 text-fuchsia-200 border-fuchsia-600/40';
    if (c.includes('regional') || c.includes('community')) return 'bg-orange-600/20 text-orange-200 border-orange-600/40';
    if (c.includes('telecom') || c.includes('infra')) return 'bg-cyan-600/20 text-cyan-200 border-cyan-600/40';
    return 'bg-zinc-700/30 text-zinc-200 border-zinc-600/40';
  };

  const sortedItems = useMemo(() => {
    const base = clientItems;
    const normalized = [...base];

    if (sortMode === 'title') {
      return normalized.sort((a, b) => a.title.localeCompare(b.title));
    }

    if (sortMode === 'category') {
      return normalized.sort((a, b) => {
        const cat = a.category.localeCompare(b.category);
        if (cat !== 0) return cat;
        return a.sortKey - b.sortKey;
      });
    }

    if (sortMode === 'latest') {
      return normalized.sort((a, b) => {
        // Push unknown dates to the bottom in either direction
        const aUnknown = a.sortKey === Number.MAX_SAFE_INTEGER;
        const bUnknown = b.sortKey === Number.MAX_SAFE_INTEGER;
        if (aUnknown && !bUnknown) return 1;
        if (!aUnknown && bUnknown) return -1;
        return b.sortKey - a.sortKey;
      });
    }

    // soonest
    return normalized.sort((a, b) => {
      const aUnknown = a.sortKey === Number.MAX_SAFE_INTEGER;
      const bUnknown = b.sortKey === Number.MAX_SAFE_INTEGER;
      if (aUnknown && !bUnknown) return 1;
      if (!aUnknown && bUnknown) return -1;
      return a.sortKey - b.sortKey;
    });
  }, [clientItems, sortMode]);

  const visibleItems = useMemo(() => {
    if (!limit || limit <= 0) return sortedItems;
    return sortedItems.slice(0, limit);
  }, [sortedItems, limit]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="text-lg font-semibold">{title}</div>
        <div className="flex items-center gap-3">
          <label className="text-sm text-zinc-400">Sort</label>
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as 'soonest' | 'latest' | 'category' | 'title')}
            className="bg-zinc-900 border border-zinc-700 text-white px-3 py-2 text-sm outline-none"
          >
            <option value="soonest">Soonest</option>
            <option value="latest">Latest</option>
            <option value="category">Category</option>
            <option value="title">Title</option>
          </select>
        </div>
      </div>

      {visibleItems.length === 0 ? (
        <div className="text-sm text-red-100">
          {loadError
            ? `Failed to load hackathons (${loadError}).`
            : srcUrl
              ? 'Loading hackathons…'
              : 'No hackathons parsed from list.txt'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleItems.map((item) => (
            <div
              key={item.id}
              className="bg-zinc-950 border border-zinc-800 text-white p-4 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`text-[11px] uppercase tracking-wider px-2 py-1 border ${categoryClass(item.category)}`}>{item.category}</div>
                <div className="text-[11px] text-zinc-400">{item.dateText}</div>
              </div>
              <div className="text-base font-semibold leading-snug">{item.title}</div>
              <div className="text-sm text-zinc-300">{item.focus}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
