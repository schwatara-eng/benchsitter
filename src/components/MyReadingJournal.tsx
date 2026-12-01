import { ArrowUpRight, Bookmark, Check, Copy, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { BenchJournalNote, BenchSpot } from '../types/bench';

interface MyReadingJournalProps {
  spots: BenchSpot[];
  bookmarkedIds: string[];
  notes: BenchJournalNote[];
  onOpenDetail: (spot: BenchSpot) => void;
  onToggleBookmark: (spotId: string) => void;
  onDeleteNote: (noteId: string) => void;
}

export function MyReadingJournal({
  spots,
  bookmarkedIds,
  notes,
  onOpenDetail,
  onToggleBookmark,
  onDeleteNote,
}: MyReadingJournalProps) {
  const [copied, setCopied] = useState(false);

  const bookmarkedSpots = bookmarkedIds
    .map((id) => spots.find((s) => s.id === id))
    .filter(Boolean) as BenchSpot[];

  const handleCopyRoute = async () => {
    if (bookmarkedSpots.length === 0) return;
    const summary = bookmarkedSpots
      .map(
        (spot, i) =>
          `${i + 1}. ${spot.name} (${spot.district})\n   - 추천 시간: ${spot.bestTimeLabel}\n   - 교통: ${spot.transit}\n   - 추천 도서: 《${spot.bookPairing.title}》`,
      )
      .join('\n\n');

    try {
      await navigator.clipboard.writeText(`[앉아서 읽는 서울·수도권 — 내 독서 벤치 루트]\n\n${summary}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard fallback ignored gracefully
    }
  };

  return (
    <section id="reading-journal" className="border-b border-[#DEDAD0] bg-[#F7F6F2]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#DEDAD0]">
          <div>
            <p className="text-xs font-medium tracking-wider text-[#1B4332]">
              PART III · 나만의 벤치 독서 수첩
            </p>
            <h2
              className="mt-2 font-serif text-2xl sm:text-3xl font-bold text-[#1A1D1A]"
              style={{ textWrap: 'balance' }}
            >
              저장한 벤치와 현장 독서 기록
            </h2>
          </div>

          {bookmarkedSpots.length > 0 && (
            <button
              type="button"
              onClick={handleCopyRoute}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#1B4332] text-[#1B4332] hover:bg-[#1B4332] hover:text-white transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? '루트 복사됨' : '저장한 독서 루트 복사'}</span>
            </button>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Saved Benches Column */}
          <div className="lg:col-span-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-serif text-base font-bold text-[#1A1D1A]">
                가고 싶은 독서 벤치 ({bookmarkedSpots.length})
              </h3>
            </div>

            {bookmarkedSpots.length === 0 ? (
              <div className="bg-white border border-[#DEDAD0] p-6 text-sm text-[#5A6058] leading-relaxed">
                아직 저장한 벤치가 없습니다. 지도 핀이나 벤치 카드에서 <Bookmark className="inline w-3.5 h-3.5 mx-0.5 text-[#8C6239]" /> 저장 버튼을 눌러 나만의 주말 독서 루트를 만들어 보세요.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {bookmarkedSpots.map((spot) => (
                  <li
                    key={spot.id}
                    className="bg-white border border-[#DEDAD0] px-4 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-[#5A6058]">
                        <span className="font-mono tabular-nums text-[#1B4332] mr-1.5">NO.{spot.indexNumber}</span>
                        <span>{spot.district}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{spot.bestTimeLabel}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenDetail(spot)}
                        className="mt-0.5 font-serif text-sm font-semibold text-[#1A1D1A] hover:text-[#1B4332] truncate block text-left cursor-pointer"
                      >
                        {spot.name}
                      </button>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(spot)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1B4332] hover:underline underline-offset-4 cursor-pointer"
                      >
                        <span>열기</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(spot.id)}
                        className="p-1.5 text-[#5A6058] hover:text-[#9A3412] cursor-pointer"
                        aria-label={`${spot.shortName} 저장 해제`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Recorded Notes Column */}
          <div className="lg:col-span-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-serif text-base font-bold text-[#1A1D1A]">
                남긴 독서 메모 ({notes.length})
              </h3>
            </div>

            {notes.length === 0 ? (
              <div className="bg-white border border-[#DEDAD0] p-6 text-sm text-[#5A6058] leading-relaxed">
                아직 작성한 현장 독서 메모가 없습니다. 벤치 상세 창을 열어 그 자리에서 읽은 책과 그날의 빛·바람을 짧게 기록해 보세요.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {notes.map((note) => {
                  const spot = spots.find((s) => s.id === note.spotId);
                  return (
                    <li key={note.id} className="bg-white border border-[#DEDAD0] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-xs text-[#5A6058]">
                          {spot ? (
                            <button
                              type="button"
                              onClick={() => onOpenDetail(spot)}
                              className="font-medium text-[#1B4332] hover:underline underline-offset-4 cursor-pointer"
                            >
                              {spot.shortName}
                            </button>
                          ) : (
                            <span className="font-medium text-[#1B4332]">{note.spotName || '독서 벤치'}</span>
                          )}
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono tabular-nums">{note.visitedDate}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteNote(note.id)}
                          className="text-xs text-[#5A6058] hover:text-[#9A3412] cursor-pointer"
                          aria-label="독서 메모 삭제"
                        >
                          삭제
                        </button>
                      </div>
                      <p className="mt-1 font-serif text-sm font-semibold text-[#1A1D1A]">《{note.bookTitle}》</p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#4B504A]">{note.memo}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
