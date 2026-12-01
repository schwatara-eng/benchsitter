import { ArrowUpRight, MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BENCH_SPOTS, STORY_CHAPTERS } from '../data/benches';
import type { BenchSpot } from '../types/bench';
import { BenchCardVisual } from './BenchVisual';
import { InteractiveMetroMap } from './InteractiveMetroMap';

interface ScrollytellingSectionProps {
  selectedSpotId: string | null;
  bookmarkedIds: string[];
  onSelectSpot: (spot: BenchSpot) => void;
  onOpenDetail: (spot: BenchSpot) => void;
  onToggleBookmark: (spotId: string) => void;
}

export function ScrollytellingSection({
  selectedSpotId,
  bookmarkedIds,
  onSelectSpot,
  onOpenDetail,
  onToggleBookmark,
}: ScrollytellingSectionProps) {
  const [activeChapterId, setActiveChapterId] = useState<string>(STORY_CHAPTERS[0].id);
  const chapterRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    const elements = STORY_CHAPTERS.map((ch) => chapterRefs.current[ch.id]).filter(Boolean) as HTMLElement[];
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('data-chapter-id');
            if (id) setActiveChapterId(id);
          }
        }
      },
      {
        rootMargin: '-32% 0px -48% 0px',
        threshold: 0.05,
      },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const activeChapter = STORY_CHAPTERS.find((c) => c.id === activeChapterId) ?? STORY_CHAPTERS[0];

  const handleJumpChapter = (chapterId: string) => {
    setActiveChapterId(chapterId);
    const el = chapterRefs.current[chapterId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section id="story-map" className="border-b border-[#DEDAD0] bg-[#F7F6F2]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
        {/* Section Header + Chapter Index Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#DEDAD0]">
          <div>
            <p className="text-xs font-medium tracking-wider text-[#1B4332]">
              PART I · 인터랙티브 스토리텔링 지도
            </p>
            <h2
              className="mt-2 font-serif text-2xl sm:text-3xl font-bold text-[#1A1D1A]"
              style={{ textWrap: 'balance' }}
            >
              한강과 숲, 성곽을 따라 걷는 네 개의 독서 권역
            </h2>
          </div>

          {/* Chapter Navigation Tabs (Clickable Stepper) */}
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="스토리 챕터 선택">
            {STORY_CHAPTERS.map((chapter) => {
              const isActive = chapter.id === activeChapter.id;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleJumpChapter(chapter.id)}
                  className={`px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#1B4332] text-[#F7F6F2] border-[#1B4332]'
                      : 'bg-white text-[#5A6058] border-[#DEDAD0] hover:text-[#1A1D1A]'
                  }`}
                >
                  <span className="font-mono tabular-nums mr-1.5">{chapter.number}</span>
                  <span>
                    {chapter.id === 'ch-01'
                      ? '서울 도심'
                      : chapter.id === 'ch-02'
                        ? '한강·지천'
                        : chapter.id === 'ch-03'
                          ? '도시 숲길'
                          : '경기 수도권'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollytelling Split Layout */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left Stage: Sticky Cartographic Map on Desktop / Inline Stage on Mobile */}
          <div className="lg:col-span-7 lg:sticky lg:top-[4.5rem] lg:h-[calc(100vh-5.75rem)] min-h-[420px]">
            <InteractiveMetroMap
              spots={BENCH_SPOTS}
              highlightedSpotIds={activeChapter.focusSpotIds}
              selectedSpotId={selectedSpotId}
              bookmarkedIds={bookmarkedIds}
              camera={activeChapter.camera}
              interactivePanZoom={false}
              onSelectSpot={onSelectSpot}
              onOpenDetail={onOpenDetail}
              onToggleBookmark={onToggleBookmark}
            />
          </div>

          {/* Right Column: Narrative Chapters */}
          <div className="lg:col-span-5 space-y-16 lg:space-y-24 lg:py-4">
            {STORY_CHAPTERS.map((chapter) => {
              const chapterSpots = chapter.focusSpotIds
                .map((id) => BENCH_SPOTS.find((s) => s.id === id))
                .filter(Boolean) as BenchSpot[];
              const isCurrent = chapter.id === activeChapter.id;

              return (
                <article
                  key={chapter.id}
                  ref={(el) => {
                    chapterRefs.current[chapter.id] = el;
                  }}
                  data-chapter-id={chapter.id}
                  className={`scroll-mt-24 transition-opacity duration-300 ${
                    isCurrent ? 'opacity-100' : 'lg:opacity-65 hover:opacity-100'
                  }`}
                >
                  {/* Chapter Kicker */}
                  <div className="flex items-center justify-between text-xs text-[#5A6058] pb-3 border-b border-[#DEDAD0]">
                    <span className="font-medium text-[#1B4332]">{chapter.kicker}</span>
                    <button
                      type="button"
                      onClick={() => setActiveChapterId(chapter.id)}
                      className="text-xs text-[#5A6058] hover:text-[#1B4332] underline underline-offset-4 cursor-pointer"
                    >
                      지도 초점 맞추기
                    </button>
                  </div>

                  <h3
                    className="mt-4 font-serif text-xl sm:text-2xl font-bold leading-snug text-[#1A1D1A]"
                    style={{ textWrap: 'balance' }}
                  >
                    {chapter.title}
                  </h3>

                  <p className="mt-3 text-[15px] font-medium leading-relaxed text-[#2F352E]">
                    {chapter.lead}
                  </p>

                  <div className="mt-4 space-y-3 text-sm leading-[1.8] text-[#4B504A]">
                    {chapter.paragraphs.map((paragraph, idx) => (
                      <p key={idx}>{paragraph}</p>
                    ))}
                  </div>

                  {/* Pull Quote (Clean Top/Bottom Hairlines, No Thick Left Bar) */}
                  <blockquote className="my-6 py-4 border-y border-[#DEDAD0] font-serif italic text-base leading-relaxed text-[#1A1D1A] text-center px-2">
                    {chapter.pullQuote}
                  </blockquote>

                  {/* Chapter Spot Cards */}
                  <div className="space-y-4">
                    <p className="text-xs font-medium text-[#5A6058]">이 권역의 추천 벤치 ({chapterSpots.length}곳)</p>
                    {chapterSpots.map((spot) => {
                      const isSpotSelected = selectedSpotId === spot.id;
                      return (
                        <div
                          key={spot.id}
                          className={`group border transition-colors bg-white ${
                            isSpotSelected
                              ? 'border-[#8C6239]'
                              : 'border-[#DEDAD0] hover:border-[#1B4332]/50'
                          }`}
                        >
                          <div className="grid grid-cols-12">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveChapterId(chapter.id);
                                onSelectSpot(spot);
                              }}
                              className="col-span-5 relative aspect-[4/3] overflow-hidden cursor-pointer text-left"
                              aria-label={`${spot.name} 지도에서 보기`}
                            >
                              <BenchCardVisual spot={spot} />
                            </button>

                            <div className="col-span-7 p-3.5 sm:p-4 flex flex-col justify-between min-w-0">
                              <div>
                                <div className="flex items-center gap-1.5 text-[11px] text-[#5A6058]">
                                  <span className="font-mono tabular-nums font-medium text-[#1B4332]">
                                    NO.{spot.indexNumber}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="truncate">{spot.district}</span>
                                </div>
                                <h4 className="mt-1 font-serif text-sm sm:text-[15px] font-semibold text-[#1A1D1A] leading-snug line-clamp-2">
                                  {spot.name}
                                </h4>
                                <p className="mt-1.5 text-xs text-[#5A6058] line-clamp-2">
                                  {spot.tagline}
                                </p>
                              </div>

                              <div className="mt-3 pt-2.5 border-t border-[#EAE6DC] flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveChapterId(chapter.id);
                                    onSelectSpot(spot);
                                  }}
                                  className="inline-flex items-center gap-1 text-xs text-[#5A6058] hover:text-[#1B4332] cursor-pointer whitespace-nowrap"
                                >
                                  <MapPin className="w-3.5 h-3.5" />
                                  <span>지도 핀</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenDetail(spot)}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1B4332] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                                >
                                  <span>상세 기록</span>
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
