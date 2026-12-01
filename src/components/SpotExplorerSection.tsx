import { ArrowUpRight, BookOpen, Bookmark, LayoutGrid, Map as MapIcon, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { REGION_LABELS, TIME_LABELS } from '../data/benches';
import type { BenchSpot, RegionKey, TimeMood } from '../types/bench';
import { BenchCardVisual } from './BenchVisual';
import { InteractiveMetroMap } from './InteractiveMetroMap';

interface SpotExplorerSectionProps {
  spots: BenchSpot[];
  selectedSpotId: string | null;
  bookmarkedIds: string[];
  onSelectSpot: (spot: BenchSpot) => void;
  onOpenDetail: (spot: BenchSpot) => void;
  onToggleBookmark: (spotId: string) => void;
}

export function SpotExplorerSection({
  spots,
  selectedSpotId,
  bookmarkedIds,
  onSelectSpot,
  onOpenDetail,
  onToggleBookmark,
}: SpotExplorerSectionProps) {
  const [regionFilter, setRegionFilter] = useState<RegionKey | 'all'>('all');
  const [timeFilter, setTimeFilter] = useState<TimeMood | 'all'>('all');
  const [requireBackrest, setRequireBackrest] = useState(false);
  const [requireQuiet, setRequireQuiet] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'split' | 'grid'>('split');

  const filteredSpots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return spots.filter((spot) => {
      if (regionFilter !== 'all' && spot.region !== regionFilter) return false;
      if (timeFilter !== 'all' && spot.bestTime !== timeFilter) return false;
      if (requireBackrest && !spot.ergonomics.hasBackrest) return false;
      if (requireQuiet && spot.metrics.quietness < 4) return false;
      if (q) {
        const searchable = `${spot.name} ${spot.district} ${spot.tagline} ${spot.bookPairing.title} ${spot.bookPairing.author}`.toLowerCase();
        if (!searchable.includes(q)) return false;
      }
      return true;
    });
  }, [spots, regionFilter, timeFilter, requireBackrest, requireQuiet, searchQuery]);

  const resetFilters = () => {
    setRegionFilter('all');
    setTimeFilter('all');
    setRequireBackrest(false);
    setRequireQuiet(false);
    setSearchQuery('');
  };

  const hasActiveFilters =
    regionFilter !== 'all' || timeFilter !== 'all' || requireBackrest || requireQuiet || searchQuery.trim() !== '';

  return (
    <section id="archive-explorer" className="border-b border-[#DEDAD0] bg-[#EFECE3]/45">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#DEDAD0]">
          <div>
            <p className="text-xs font-medium tracking-wider text-[#1B4332]">
              PART II · 조건별 벤치 아카이브
            </p>
            <h2
              className="mt-2 font-serif text-2xl sm:text-3xl font-bold text-[#1A1D1A]"
              style={{ textWrap: 'balance' }}
            >
              빛의 시간과 착석 조건으로 찾는 내 자리
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#EAE6DC] border border-[#DEDAD0] self-start md:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'split'
                  ? 'bg-white text-[#1A1D1A] shadow-xs'
                  : 'text-[#5A6058] hover:text-[#1A1D1A]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>지도·목록 보기</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white text-[#1A1D1A] shadow-xs'
                  : 'text-[#5A6058] hover:text-[#1A1D1A]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>아카이브 격자</span>
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="mt-6 bg-white border border-[#DEDAD0] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Region Tabs */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="권역 필터">
              {(Object.keys(REGION_LABELS) as Array<RegionKey | 'all'>).map((key) => {
                const active = regionFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRegionFilter(key)}
                    className={`px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#1B4332] text-[#F7F6F2] border-[#1B4332]'
                        : 'bg-[#F7F6F2] text-[#5A6058] border-[#DEDAD0] hover:text-[#1A1D1A]'
                    }`}
                  >
                    {REGION_LABELS[key]}
                  </button>
                );
              })}
            </div>

            {/* Search Box */}
            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-[#5A6058] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="벤치명, 지역, 추천 도서 검색"
                aria-label="벤치명, 지역, 추천 도서 검색"
                className="w-full pl-9 pr-8 py-2 text-xs bg-[#F7F6F2] border border-[#DEDAD0] text-[#1A1D1A] placeholder:text-[#7A7E78] focus:outline-none focus:border-[#1B4332]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5A6058] hover:text-[#1A1D1A] cursor-pointer"
                  aria-label="검색어 지우기"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-[#EAE6DC] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#5A6058] mr-1">추천 시간:</span>
              {(Object.keys(TIME_LABELS) as Array<TimeMood | 'all'>).map((tKey) => {
                const active = timeFilter === tKey;
                return (
                  <button
                    key={tKey}
                    type="button"
                    onClick={() => setTimeFilter(tKey)}
                    className={`px-2.5 py-1 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#8C6239] text-white font-medium'
                        : 'bg-[#F7F6F2] text-[#5A6058] hover:text-[#1A1D1A]'
                    }`}
                  >
                    {TIME_LABELS[tKey]}
                  </button>
                );
              })}

              <span className="hidden sm:inline text-[#DEDAD0] mx-1">|</span>

              <button
                type="button"
                onClick={() => setRequireBackrest((prev) => !prev)}
                className={`px-2.5 py-1 text-xs border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  requireBackrest
                    ? 'border-[#1B4332] bg-[#1B4332]/10 text-[#1B4332] font-medium'
                    : 'border-[#DEDAD0] text-[#5A6058] hover:text-[#1A1D1A]'
                }`}
              >
                등받이 있음
              </button>

              <button
                type="button"
                onClick={() => setRequireQuiet((prev) => !prev)}
                className={`px-2.5 py-1 text-xs border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  requireQuiet
                    ? 'border-[#1B4332] bg-[#1B4332]/10 text-[#1B4332] font-medium'
                    : 'border-[#DEDAD0] text-[#5A6058] hover:text-[#1A1D1A]'
                }`}
              >
                정적 4점 이상
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs text-[#5A6058]">
              <span className="tabular-nums">
                검색 결과 <strong className="text-[#1A1D1A]">{filteredSpots.length}</strong> / {spots.length}곳
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-[#1B4332] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  조건 초기화
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Empty State */}
        {filteredSpots.length === 0 ? (
          <div className="mt-8 bg-white border border-[#DEDAD0] p-12 text-center">
            <p className="font-serif text-lg text-[#1A1D1A]">조건에 맞는 벤치 스폿이 없습니다.</p>
            <p className="mt-2 text-sm text-[#5A6058]">
              필터 조건을 완화하거나 검색어를 변경해 다른 권역의 벤치를 살펴보세요.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 px-4 py-2 text-xs font-medium bg-[#1B4332] text-white hover:bg-[#143326] transition-colors cursor-pointer"
            >
              전체 {spots.length}곳 다시 보기
            </button>
          </div>
        ) : viewMode === 'split' ? (
          /* Split Interactive Map + Scrollable List */
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 min-h-[460px] lg:h-[640px]">
              <InteractiveMetroMap
                spots={spots}
                highlightedSpotIds={filteredSpots.map((s) => s.id)}
                selectedSpotId={selectedSpotId}
                bookmarkedIds={bookmarkedIds}
                camera={{ x: 500, y: 390, zoom: 1.0 }}
                interactivePanZoom
                onSelectSpot={onSelectSpot}
                onOpenDetail={onOpenDetail}
                onToggleBookmark={onToggleBookmark}
              />
            </div>

            <div className="lg:col-span-5 lg:h-[640px] overflow-y-auto space-y-3 pr-1">
              {filteredSpots.map((spot) => {
                const isSelected = selectedSpotId === spot.id;
                const isBookmarked = bookmarkedIds.includes(spot.id);
                return (
                  <article
                    key={spot.id}
                    className={`border bg-white p-4 transition-colors ${
                      isSelected ? 'border-[#8C6239]' : 'border-[#DEDAD0] hover:border-[#1B4332]/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectSpot(spot)}
                        className="text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A6058]">
                          <span className="font-mono tabular-nums font-medium text-[#1B4332]">
                            NO.{spot.indexNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{spot.district}</span>
                          <span aria-hidden="true">·</span>
                          <span>{spot.ergonomics.hasBackrest ? '등받이 있음' : '평상·데크형'}</span>
                        </div>
                        <h3 className="mt-1 font-serif text-base font-semibold text-[#1A1D1A] hover:text-[#1B4332] transition-colors">
                          {spot.name}
                        </h3>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleBookmark(spot.id)}
                        className={`p-2 border transition-colors shrink-0 cursor-pointer ${
                          isBookmarked
                            ? 'border-[#8C6239] bg-[#8C6239]/10 text-[#8C6239]'
                            : 'border-[#DEDAD0] text-[#5A6058] hover:text-[#1A1D1A]'
                        }`}
                        aria-label={isBookmarked ? `${spot.shortName} 저장 취소` : `${spot.shortName} 저장`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-[#4B504A]">{spot.tagline}</p>

                    <div className="mt-3 pt-2.5 border-t border-[#EAE6DC] flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 text-[#5A6058] min-w-0">
                        <BookOpen className="w-3.5 h-3.5 shrink-0 text-[#8C6239]" />
                        <span className="truncate">
                          《{spot.bookPairing.title}》 · {spot.bookPairing.author}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenDetail(spot)}
                        className="inline-flex items-center gap-1 font-medium text-[#1B4332] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>상세 보기</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          /* Editorial Archive Grid */
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSpots.map((spot) => {
              const isBookmarked = bookmarkedIds.includes(spot.id);
              return (
                <article
                  key={spot.id}
                  className="group bg-white border border-[#DEDAD0] flex flex-col justify-between hover:border-[#1B4332]/50 transition-colors"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenDetail(spot)}
                      className="w-full aspect-[4/3] overflow-hidden block cursor-pointer border-b border-[#DEDAD0]"
                      aria-label={`${spot.name} 상세 아카이브 열기`}
                    >
                      <BenchCardVisual spot={spot} />
                    </button>

                    <div className="p-5">
                      {/* Zero-Pill Inline Metadata */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A6058]">
                        <span className="font-mono tabular-nums font-medium text-[#1B4332]">
                          NO.{spot.indexNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{spot.district}</span>
                        <span aria-hidden="true">·</span>
                        <span>{spot.bestTimeLabel}</span>
                      </div>

                      <h3 className="mt-2 font-serif text-lg font-bold text-[#1A1D1A] leading-snug">
                        <button
                          type="button"
                          onClick={() => onOpenDetail(spot)}
                          className="text-left hover:text-[#1B4332] transition-colors cursor-pointer"
                        >
                          {spot.name}
                        </button>
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-[#4B504A] line-clamp-2">
                        {spot.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-[#EAE6DC] flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#5A6058] truncate">
                      추천: <strong className="font-medium text-[#1A1D1A]">《{spot.bookPairing.title}》</strong>
                    </span>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(spot.id)}
                        className={`p-1.5 border transition-colors cursor-pointer ${
                          isBookmarked
                            ? 'border-[#8C6239] bg-[#8C6239]/10 text-[#8C6239]'
                            : 'border-[#DEDAD0] text-[#5A6058] hover:text-[#1A1D1A]'
                        }`}
                        aria-label={isBookmarked ? '저장 취소' : '저장'}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenDetail(spot)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 font-medium bg-[#1B4332] text-[#F7F6F2] hover:bg-[#143326] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>기록 열기</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
