import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  GitBranch,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { ALGORITHM_CATALOG } from '../algorithms/registry';
import {
  ALGORITHM_PREREQS,
  MATH_CONCEPT_BY_ID,
  MATH_CONCEPTS,
  MATH_GROUPS,
  MathConcept,
  MathGroupId,
} from '../math/catalog';
import { MathProgressState } from '../math/progress';
import { AlgorithmId } from '../types/algorithms';

interface MathHomeViewProps {
  progress: MathProgressState;
  returnContext: { algorithm: AlgorithmId; stepIndex: number } | null;
  onOpenLesson: (conceptId: string) => void;
  onToggleShowOptional: () => void;
  onResetProgress: () => void;
  onReturnToSimulation: () => void;
}

interface NodePos {
  x: number;
  y: number;
  w: number;
  h: number;
}

const COL_W = 196;
const COL_GAP = 36;
const ROW_H = 74;
const ROW_GAP = 14;
const PAD_X = 16;
const HEADER_H = 56;
const PAD_Y = 16;

function collectAncestors(id: string, visited = new Set<string>()): Set<string> {
  const c = MATH_CONCEPT_BY_ID[id];
  if (!c) return visited;
  for (const pre of c.prerequisites) {
    if (!visited.has(pre)) {
      visited.add(pre);
      collectAncestors(pre, visited);
    }
  }
  return visited;
}

function collectDirectChildren(id: string, visibleSet: Set<string>): Set<string> {
  const out = new Set<string>();
  for (const c of MATH_CONCEPTS) {
    if (visibleSet.has(c.id) && c.prerequisites.includes(id)) {
      out.add(c.id);
    }
  }
  return out;
}

export function MathHomeView({
  progress,
  returnContext,
  onOpenLesson,
  onToggleShowOptional,
  onResetProgress,
  onReturnToSimulation,
}: MathHomeViewProps) {
  const [query, setQuery] = useState('');
  const [algoFilter, setAlgoFilter] = useState<AlgorithmId | 'all'>('all');
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && focusedId) {
        setFocusedId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusedId]);

  const completedSet = useMemo(() => new Set(progress.completedIds), [progress.completedIds]);

  const returnAlgoMeta = returnContext
    ? ALGORITHM_CATALOG.find((a) => a.id === returnContext.algorithm)
    : null;

  // Map conceptId -> whether it is optional in the active algorithm filter
  const algoOptionalMap = useMemo(() => {
    const map = new Map<string, boolean>();
    if (algoFilter === 'all') return map;
    for (const entry of ALGORITHM_PREREQS[algoFilter]) {
      map.set(entry.conceptId, Boolean(entry.optional));
    }
    return map;
  }, [algoFilter]);

  const normalizedQuery = query.trim().toLowerCase();

  // Which concepts exist in the tree (respecting optional switch + algorithm filter)
  const visibleConcepts = useMemo(() => {
    return MATH_CONCEPTS.filter((c) => {
      if (algoFilter !== 'all') {
        if (!algoOptionalMap.has(c.id)) return false;
        const isOptHere = algoOptionalMap.get(c.id) || Boolean(c.optional);
        if (isOptHere && !progress.showOptional) return false;
      } else if (c.optional && !progress.showOptional) {
        return false;
      }

      if (!normalizedQuery) return true;
      const haystack = [
        c.title,
        c.shortTitle,
        c.summary,
        c.id,
        ...c.symbols,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [algoFilter, algoOptionalMap, progress.showOptional, normalizedQuery]);

  const visibleSet = useMemo(() => new Set(visibleConcepts.map((c) => c.id)), [visibleConcepts]);

  const conceptsByGroup = useMemo(() => {
    const buckets: Record<MathGroupId, MathConcept[]> = {
      A: [],
      B: [],
      C: [],
      D: [],
      E: [],
      F: [],
    };
    for (const c of visibleConcepts) {
      buckets[c.group].push(c);
    }
    return buckets;
  }, [visibleConcepts]);

  // Progress counts over currently shown non-optional total (or all visible)
  const coreTotal = useMemo(
    () => MATH_CONCEPTS.filter((c) => !c.optional).length,
    []
  );
  const coreDone = useMemo(
    () => MATH_CONCEPTS.filter((c) => !c.optional && completedSet.has(c.id)).length,
    [completedSet]
  );
  const optionalTotal = useMemo(
    () => MATH_CONCEPTS.filter((c) => c.optional).length,
    []
  );
  const totalPct = coreTotal > 0 ? Math.round((coreDone / coreTotal) * 100) : 0;

  // Compute deterministic skill tree coordinates dynamically from catalog.ts
  const layout = useMemo(() => {
    const positions = new Map<string, NodePos>();
    let maxRows = 1;
    MATH_GROUPS.forEach((group, colIdx) => {
      const list = conceptsByGroup[group.id];
      if (list.length > maxRows) maxRows = list.length;
      const x = PAD_X + colIdx * (COL_W + COL_GAP);
      list.forEach((c, rowIdx) => {
        const y = HEADER_H + PAD_Y + rowIdx * (ROW_H + ROW_GAP);
        positions.set(c.id, { x, y, w: COL_W, h: ROW_H });
      });
    });

    const width = PAD_X * 2 + MATH_GROUPS.length * COL_W + (MATH_GROUPS.length - 1) * COL_GAP;
    const height = HEADER_H + PAD_Y * 2 + maxRows * ROW_H + Math.max(0, maxRows - 1) * ROW_GAP;

    const edges: { from: string; to: string; path: string; crossGroup: boolean }[] = [];
    for (const c of visibleConcepts) {
      const dst = positions.get(c.id);
      if (!dst) continue;
      for (const preId of c.prerequisites) {
        if (!visibleSet.has(preId)) continue;
        const src = positions.get(preId);
        if (!src) continue;
        const sameCol = Math.abs(src.x - dst.x) < 1;
        if (sameCol) {
          // Draw neat vertical/side link inside the same group column
          const sx = src.x + src.w / 2;
          const sy = src.y + src.h;
          const ex = dst.x + dst.w / 2;
          const ey = dst.y;
          const directNeighbor = ey - sy <= ROW_H + ROW_GAP;
          const path = directNeighbor
            ? `M${sx},${sy} L${ex},${ey}`
            : `M${src.x + src.w},${src.y + src.h / 2} C${src.x + src.w + 18},${src.y + src.h / 2} ${dst.x + dst.w + 18},${dst.y + dst.h / 2} ${dst.x + dst.w},${dst.y + dst.h / 2}`;
          edges.push({ from: preId, to: c.id, path, crossGroup: false });
        } else {
          const sx = src.x + src.w;
          const sy = src.y + src.h / 2;
          const ex = dst.x;
          const ey = dst.y + dst.h / 2;
          const dx = Math.max(24, (ex - sx) * 0.45);
          const path = `M${sx},${sy} C${sx + dx},${sy} ${ex - dx},${ey} ${ex},${ey}`;
          edges.push({ from: preId, to: c.id, path, crossGroup: true });
        }
      }
    }

    return { positions, edges, width, height };
  }, [conceptsByGroup, visibleConcepts, visibleSet]);

  const highlighted = useMemo(() => {
    if (!focusedId || !visibleSet.has(focusedId)) return null;
    const ancestors = collectAncestors(focusedId);
    const children = collectDirectChildren(focusedId, visibleSet);
    return { active: focusedId, ancestors, children };
  }, [focusedId, visibleSet]);

  return (
    <div className="max-w-[1440px] mx-auto px-6 py-8 space-y-6">
      {/* Return banner if navigated from a simulation */}
      {returnContext && returnAlgoMeta && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3">
          <div className="text-sm text-sky-950">
            Paused <strong>{returnAlgoMeta.shortTitle}</strong> at step{' '}
            <span className="font-mono font-semibold">{returnContext.stepIndex + 1}</span> — your
            inputs and playback position are saved.
          </div>
          <button
            type="button"
            onClick={onReturnToSimulation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to {returnAlgoMeta.shortTitle}</span>
          </button>
        </div>
      )}

      {/* Header + Progress Summary */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-5 border-b border-slate-200">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-800">
            <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Math Prerequisites Skill Tree · Class 12 Starting Point</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
            Learn Only the Math You Need
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Follow arrows from left to right (<span className="font-medium text-slate-800">learn this first</span>).
            Hover any node to trace its prerequisites, filter by simulation, or click any card to open the lesson.
          </p>
        </div>

        {/* Saved Progress Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 min-w-[260px] shrink-0 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-700">Saved Progress</span>
            <span className="text-xs font-mono font-semibold text-emerald-700 tabular-nums">
              {coreDone} / {coreTotal} core ({totalPct}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${totalPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span>Saved in this browser</span>
            {progress.completedIds.length > 0 && (
              confirmReset ? (
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                    }}
                    className="font-semibold text-rose-700 hover:underline cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-700 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {/* Controls Bar: Search, Filter by Algorithm, Optional Switch */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search input */}
          <div className="relative min-w-[230px] flex-1 sm:flex-none">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search concept or symbol…"
              aria-label="Search math concepts"
              className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600 focus:border-sky-600"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Filter by simulation */}
          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/60 rounded-lg"
            role="group"
            aria-label="Filter math concepts by algorithm"
          >
            <button
              type="button"
              onClick={() => setAlgoFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                algoFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({progress.showOptional ? MATH_CONCEPTS.length : coreTotal})
            </button>
            {ALGORITHM_CATALOG.map((algo) => (
              <button
                key={algo.id}
                type="button"
                onClick={() => setAlgoFilter(algo.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  algoFilter === algo.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {algo.shortTitle}
              </button>
            ))}
          </div>
        </div>

        {/* Optional topics ON/OFF switch */}
        <button
          type="button"
          role="switch"
          aria-checked={progress.showOptional}
          onClick={onToggleShowOptional}
          className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors self-start lg:self-auto cursor-pointer whitespace-nowrap ${
            progress.showOptional
              ? 'bg-amber-50 border-amber-300 text-amber-900'
              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Optional extras ({optionalTotal})</span>
          <span
            aria-hidden="true"
            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
              progress.showOptional ? 'bg-amber-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                progress.showOptional ? 'translate-x-4.5' : 'translate-x-1'
              }`}
            />
          </span>
        </button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-emerald-600" aria-hidden="true" />
          Learned
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm border-2 border-sky-600 bg-sky-50" aria-hidden="true" />
          Learn this first (on hover)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm border-2 border-amber-500 bg-amber-50" aria-hidden="true" />
          Unlocks next (on hover)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm border border-dashed border-amber-400 bg-amber-50/50" aria-hidden="true" />
          Optional topic
        </span>
        <span className="text-slate-400 ml-auto hidden sm:inline">
          Showing {visibleConcepts.length} concept{visibleConcepts.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Empty state */}
      {visibleConcepts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">
            No math concepts match <strong>“{query}”</strong> with the current filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setAlgoFilter('all');
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Interactive Skill Tree with SVG Prerequisite Edges */}
          <div className="hidden lg:block bg-white border border-slate-200 rounded-xl overflow-x-auto subtle-scroll">
            <div
              className="relative"
              style={{ width: layout.width, height: layout.height }}
              onMouseLeave={() => setFocusedId(null)}
            >
              {/* Column Group Headers */}
              {MATH_GROUPS.map((group, colIdx) => {
                const x = PAD_X + colIdx * (COL_W + COL_GAP);
                const count = conceptsByGroup[group.id].length;
                return (
                  <div
                    key={group.id}
                    className={`absolute top-3 rounded-lg border px-2.5 py-1.5 flex items-center justify-between ${group.accentBg} ${group.accentBorder}`}
                    style={{ left: x, width: COL_W }}
                  >
                    <span className={`text-xs font-semibold ${group.accentText}`}>
                      {group.shortTitle}
                    </span>
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      {count}
                    </span>
                  </div>
                );
              })}

              {/* SVG Edges ("learn this first" directed curves) */}
              <svg
                width={layout.width}
                height={layout.height}
                className="absolute inset-0 pointer-events-none"
                aria-hidden="true"
              >
                <defs>
                  <marker
                    id="math-arrow-muted"
                    viewBox="0 0 8 8"
                    refX="7"
                    refY="4"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto"
                  >
                    <path d="M0,1 L7,4 L0,7 z" fill="#cbd5e1" />
                  </marker>
                  <marker
                    id="math-arrow-pre"
                    viewBox="0 0 8 8"
                    refX="7"
                    refY="4"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto"
                  >
                    <path d="M0,1 L7,4 L0,7 z" fill="#0369a1" />
                  </marker>
                  <marker
                    id="math-arrow-next"
                    viewBox="0 0 8 8"
                    refX="7"
                    refY="4"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto"
                  >
                    <path d="M0,1 L7,4 L0,7 z" fill="#d97706" />
                  </marker>
                </defs>

                {layout.edges.map((edge) => {
                  let state: 'idle' | 'pre' | 'next' | 'dim' = 'idle';
                  if (highlighted) {
                    if (
                      edge.to === highlighted.active ||
                      (highlighted.ancestors.has(edge.from) && highlighted.ancestors.has(edge.to))
                    ) {
                      state = 'pre';
                    } else if (edge.from === highlighted.active && highlighted.children.has(edge.to)) {
                      state = 'next';
                    } else {
                      state = 'dim';
                    }
                  }
                  const stroke =
                    state === 'pre'
                      ? '#0369a1'
                      : state === 'next'
                        ? '#d97706'
                        : state === 'dim'
                          ? '#e2e8f0'
                          : '#cbd5e1';
                  const marker =
                    state === 'pre'
                      ? 'url(#math-arrow-pre)'
                      : state === 'next'
                        ? 'url(#math-arrow-next)'
                        : 'url(#math-arrow-muted)';
                  return (
                    <path
                      key={`${edge.from}->${edge.to}`}
                      d={edge.path}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={state === 'pre' || state === 'next' ? 2 : 1.25}
                      strokeOpacity={state === 'dim' ? 0.45 : state === 'idle' ? 0.75 : 1}
                      markerEnd={marker}
                    />
                  );
                })}
              </svg>

              {/* Node Cards */}
              {visibleConcepts.map((c) => {
                const pos = layout.positions.get(c.id);
                if (!pos) return null;
                const isDone = completedSet.has(c.id);
                const isOptHere = Boolean(c.optional) || Boolean(algoOptionalMap.get(c.id));
                const isActive = highlighted?.active === c.id;
                const isAncestor = highlighted?.ancestors.has(c.id) ?? false;
                const isChild = highlighted?.children.has(c.id) ?? false;
                const isDimmed = Boolean(highlighted) && !isActive && !isAncestor && !isChild;

                let cardClasses = 'bg-white border-slate-200 hover:border-slate-400';
                if (isActive) {
                  cardClasses = 'bg-slate-900 text-white border-slate-900 shadow-md';
                } else if (isAncestor) {
                  cardClasses = 'bg-sky-50 border-sky-500 ring-1 ring-sky-200';
                } else if (isChild) {
                  cardClasses = 'bg-amber-50 border-amber-500 ring-1 ring-amber-200';
                } else if (isDone) {
                  cardClasses = 'bg-emerald-50/60 border-emerald-300 hover:border-emerald-500';
                } else if (isOptHere) {
                  cardClasses = 'bg-amber-50/40 border-dashed border-amber-300 hover:border-amber-500';
                }

                return (
                  <button
                    key={c.id}
                    type="button"
                    onMouseEnter={() => setFocusedId(c.id)}
                    onFocus={() => setFocusedId(c.id)}
                    onBlur={() => setFocusedId(null)}
                    onClick={() => onOpenLesson(c.id)}
                    aria-label={`${c.title}${isDone ? ' (learned)' : ''}${isOptHere ? ' (optional)' : ''}`}
                    style={{ left: pos.x, top: pos.y, width: pos.w, height: pos.h }}
                    className={`absolute rounded-xl border px-3 py-2 text-left transition-all flex flex-col justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${cardClasses} ${
                      isDimmed ? 'opacity-40' : 'opacity-100'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`text-xs font-semibold leading-snug line-clamp-2 ${
                          isActive ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {c.shortTitle}
                      </span>
                      {isDone ? (
                        <span
                          className={`shrink-0 w-4 h-4 rounded-full inline-flex items-center justify-center ${
                            isActive ? 'bg-emerald-400 text-slate-950' : 'bg-emerald-600 text-white'
                          }`}
                          aria-label="Completed"
                        >
                          <Check className="w-2.5 h-2.5" aria-hidden="true" />
                        </span>
                      ) : isOptHere ? (
                        <span
                          className={`shrink-0 text-xs font-medium ${
                            isActive ? 'text-amber-300' : 'text-amber-700'
                          }`}
                        >
                          Opt
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-mono truncate ${
                          isActive ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {c.symbols.slice(0, 2).join(' · ')}
                      </span>
                      <span
                        className={`text-xs shrink-0 ${
                          isActive
                            ? 'text-sky-300'
                            : c.lessonStatus === 'ready'
                              ? 'text-emerald-700 font-medium'
                              : 'text-slate-400'
                        }`}
                      >
                        {c.lessonStatus === 'ready' ? 'Ready' : `${c.estMinutes}m`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile / Tablet Stacked Group Skill List */}
          <div className="lg:hidden space-y-5">
            {MATH_GROUPS.map((group) => {
              const items = conceptsByGroup[group.id];
              if (items.length === 0) return null;
              return (
                <section key={group.id} className="space-y-2.5">
                  <div
                    className={`rounded-lg border px-3.5 py-2 flex items-center justify-between ${group.accentBg} ${group.accentBorder}`}
                  >
                    <div>
                      <h2 className={`text-sm font-semibold ${group.accentText}`}>
                        {group.id}. {group.title}
                      </h2>
                      <p className="text-xs text-slate-600 mt-0.5">{group.description}</p>
                    </div>
                    <span className="text-xs font-mono text-slate-600 tabular-nums shrink-0">
                      {items.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {items.map((c) => {
                      const isDone = completedSet.has(c.id);
                      const isOptHere = Boolean(c.optional) || Boolean(algoOptionalMap.get(c.id));
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => onOpenLesson(c.id)}
                          className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                            isDone
                              ? 'bg-emerald-50/60 border-emerald-300'
                              : isOptHere
                                ? 'bg-amber-50/40 border-dashed border-amber-300'
                                : 'bg-white border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              {c.title}
                            </span>
                            {isDone ? (
                              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white inline-flex items-center justify-center shrink-0">
                                <Check className="w-3 h-3" aria-hidden="true" />
                              </span>
                            ) : (
                              <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                            )}
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">{c.summary}</p>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-mono text-slate-500">
                              {c.symbols.join(' · ')}
                            </span>
                            {isOptHere && (
                              <span className="text-amber-700 font-medium">Optional</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
