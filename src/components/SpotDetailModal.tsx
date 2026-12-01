import { BookOpen, Bookmark, ChevronLeft, ChevronRight, MapPin, Train, Volume2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { BenchJournalNote, BenchSpot } from '../types/bench';
import { BenchCardVisual, BenchErgonomicsDiagram } from './BenchVisual';

interface SpotDetailModalProps {
  spot: BenchSpot | null;
  allSpots: BenchSpot[];
  isBookmarked: boolean;
  notes: BenchJournalNote[];
  onClose: () => void;
  onNavigateSpot: (spot: BenchSpot) => void;
  onToggleBookmark: (spotId: string) => void;
  onAddNote: (note: Omit<BenchJournalNote, 'id'>) => void;
  onDeleteNote: (noteId: string) => void;
}

const METRIC_LABELS: Array<{ key: keyof BenchSpot['metrics']; label: string }> = [
  { key: 'sunlight', label: '채광 쾌적도' },
  { key: 'quietness', label: '정적·고요함' },
  { key: 'ergonomics', label: '좌석 안락함' },
  { key: 'access', label: '접근·편의성' },
];

export function SpotDetailModal({
  spot,
  allSpots,
  isBookmarked,
  notes,
  onClose,
  onNavigateSpot,
  onToggleBookmark,
  onAddNote,
  onDeleteNote,
}: SpotDetailModalProps) {
  const [bookInput, setBookInput] = useState('');
  const [memoInput, setMemoInput] = useState('');
  const [dateInput, setDateInput] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (!spot) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [spot, onClose]);

  if (!spot) return null;

  const currentIdx = allSpots.findIndex((s) => s.id === spot.id);
  const prevSpot = currentIdx > 0 ? allSpots[currentIdx - 1] : allSpots[allSpots.length - 1];
  const nextSpot = currentIdx < allSpots.length - 1 ? allSpots[currentIdx + 1] : allSpots[0];
  const spotNotes = notes.filter((n) => n.spotId === spot.id);

  const handleSubmitNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookInput.trim() && !memoInput.trim()) return;
    onAddNote({
      spotId: spot.id,
      bookTitle: bookInput.trim() || spot.bookPairing.title,
      memo: memoInput.trim() || '고요히 책장을 넘긴 오후의 기록.',
      visitedDate: dateInput,
    });
    setBookInput('');
    setMemoInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1A1D1A]/60 backdrop-blur-[2px] flex items-center justify-center p-0 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="spot-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-[#F7F6F2] border border-[#DEDAD0] shadow-2xl max-h-screen sm:max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between px-5 sm:px-8 py-3.5 bg-white border-b border-[#DEDAD0] shrink-0">
          <div className="flex items-center gap-2 text-xs text-[#5A6058] min-w-0">
            <span className="font-mono tabular-nums font-semibold text-[#1B4332]">
              ARCHIVE NO. {spot.indexNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{spot.regionLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate hidden sm:inline">{spot.district}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleBookmark(spot.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                isBookmarked
                  ? 'border-[#8C6239] bg-[#8C6239]/10 text-[#8C6239]'
                  : 'border-[#DEDAD0] text-[#5A6058] hover:text-[#1A1D1A]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{isBookmarked ? '저장됨' : '벤치 저장'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 inline-flex items-center justify-center border border-[#DEDAD0] text-[#1A1D1A] hover:bg-[#EAE6DC] transition-colors cursor-pointer"
              aria-label="상세 창 닫기"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-5 sm:px-8 py-6 sm:py-8 space-y-8">
          {/* Header & Visual Split */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-6">
              <div className="aspect-[4/3] border border-[#DEDAD0] overflow-hidden bg-[#EAE6DC]">
                <BenchCardVisual spot={spot} />
              </div>
              {spot.imageCaption && (
                <p className="mt-2 text-xs font-serif italic text-[#5A6058]">{spot.imageCaption}</p>
              )}
            </div>

            <div className="md:col-span-6 flex flex-col justify-between">
              <div>
                <p className="text-xs text-[#5A6058]">
                  {spot.district} · 추천 시간 {spot.bestTimeLabel}
                </p>
                <h2
                  id="spot-modal-title"
                  className="mt-1.5 font-serif text-2xl sm:text-[1.65rem] font-bold text-[#1A1D1A] leading-snug"
                  style={{ textWrap: 'balance' }}
                >
                  {spot.name}
                </h2>
                <p className="mt-3 text-sm font-medium text-[#1B4332]">{spot.tagline}</p>
                <p className="mt-3 text-sm leading-[1.8] text-[#3F443E]">{spot.editorialEssay}</p>
              </div>

              {/* 4-Axis Environment Audit */}
              <div className="mt-6 pt-5 border-t border-[#DEDAD0] grid grid-cols-2 gap-x-6 gap-y-3">
                {METRIC_LABELS.map(({ key, label }) => {
                  const val = spot.metrics[key];
                  return (
                    <div key={key}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-[#5A6058]">{label}</span>
                        <span className="font-mono tabular-nums font-medium text-[#1A1D1A]">{val} / 5</span>
                      </div>
                      <div className="h-1.5 bg-[#DEDAD0] overflow-hidden">
                        <div
                          className="h-full bg-[#1B4332]"
                          style={{ width: `${(val / 5) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Ergonomics Diagram & Field Specs */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-6">
              <BenchErgonomicsDiagram spot={spot} />
            </div>

            <dl className="md:col-span-6 bg-white border border-[#DEDAD0] p-4 sm:p-5 space-y-3.5 text-xs">
              <div className="pb-2.5 border-b border-[#EAE6DC]">
                <dt className="flex items-center gap-1.5 font-medium text-[#1A1D1A] mb-1">
                  <Train className="w-3.5 h-3.5 text-[#1B4332]" />
                  <span>대중교통 접근</span>
                </dt>
                <dd className="text-[#4B504A] leading-relaxed">{spot.transit}</dd>
              </div>

              <div className="pb-2.5 border-b border-[#EAE6DC]">
                <dt className="flex items-center gap-1.5 font-medium text-[#1A1D1A] mb-1">
                  <MapPin className="w-3.5 h-3.5 text-[#1B4332]" />
                  <span>주변 편의·독립서점</span>
                </dt>
                <dd className="text-[#4B504A] leading-relaxed">{spot.nearbyAmenities}</dd>
              </div>

              <div>
                <dt className="flex items-center gap-1.5 font-medium text-[#1A1D1A] mb-1">
                  <Volume2 className="w-3.5 h-3.5 text-[#1B4332]" />
                  <span>현장 소리 감각 & 좌표</span>
                </dt>
                <dd className="text-[#4B504A] leading-relaxed">
                  {spot.noiseProfile}
                  <span className="block mt-1 font-mono tabular-nums text-[11px] text-[#5A6058]">
                    {spot.coordinatesText}
                  </span>
                </dd>
              </div>
            </dl>
          </div>

          {/* Book Pairing Curatorial Box */}
          <div className="bg-white border border-[#DEDAD0] p-5 sm:p-6">
            <div className="flex items-center gap-2 text-xs font-medium text-[#8C6239]">
              <BookOpen className="w-4 h-4" />
              <span>이 벤치와 어울리는 한 권</span>
            </div>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <h3 className="font-serif text-lg font-bold text-[#1A1D1A]">《{spot.bookPairing.title}》</h3>
              <span className="text-xs text-[#5A6058]">
                {spot.bookPairing.author} · {spot.bookPairing.publisher}
              </span>
            </div>
            <p className="mt-3 font-serif italic text-sm leading-relaxed text-[#3F443E]">
              “{spot.bookPairing.quote}”
            </p>
          </div>

          {/* Personal Reading Log Form & Notes */}
          <div className="border-t border-[#DEDAD0] pt-6">
            <h3 className="font-serif text-base font-bold text-[#1A1D1A]">
              이 자리에서 남긴 내 독서 메모 ({spotNotes.length})
            </h3>

            <form onSubmit={handleSubmitNote} className="mt-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <input
                type="text"
                value={bookInput}
                onChange={(e) => setBookInput(e.target.value)}
                placeholder={`읽은 책 (기본: ${spot.bookPairing.title})`}
                className="sm:col-span-5 px-3 py-2 text-xs bg-white border border-[#DEDAD0] focus:outline-none focus:border-[#1B4332]"
              />
              <input
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="sm:col-span-3 px-3 py-2 text-xs font-mono bg-white border border-[#DEDAD0] focus:outline-none focus:border-[#1B4332]"
              />
              <input
                type="text"
                value={memoInput}
                onChange={(e) => setMemoInput(e.target.value)}
                placeholder="벤치의 빛, 바람, 기억에 남은 문장 한 줄"
                className="sm:col-span-12 px-3 py-2 text-xs bg-white border border-[#DEDAD0] focus:outline-none focus:border-[#1B4332]"
              />
              <div className="sm:col-span-12 flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium bg-[#1B4332] text-[#F7F6F2] hover:bg-[#143326] transition-colors cursor-pointer"
                >
                  독서 기록 저장
                </button>
              </div>
            </form>

            {spotNotes.length > 0 && (
              <ul className="mt-4 space-y-2">
                {spotNotes.map((note) => (
                  <li
                    key={note.id}
                    className="bg-white border border-[#DEDAD0] px-4 py-3 flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-[#5A6058]">
                        <span className="font-medium text-[#1A1D1A]">《{note.bookTitle}》</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{note.visitedDate}</span>
                      </div>
                      <p className="mt-1 text-[#3F443E] leading-relaxed">{note.memo}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(note.id)}
                      className="text-[#5A6058] hover:text-[#9A3412] shrink-0 cursor-pointer"
                      aria-label="메모 삭제"
                    >
                      삭제
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Bottom Prev / Next Bench Stepper */}
        <div className="flex items-center justify-between px-5 sm:px-8 py-3 bg-white border-t border-[#DEDAD0] text-xs shrink-0">
          <button
            type="button"
            onClick={() => onNavigateSpot(prevSpot)}
            className="inline-flex items-center gap-1.5 text-[#5A6058] hover:text-[#1A1D1A] transition-colors cursor-pointer truncate max-w-[45%]"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
            <span className="truncate">
              {prevSpot.indexNumber}. {prevSpot.shortName}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateSpot(nextSpot)}
            className="inline-flex items-center gap-1.5 text-[#5A6058] hover:text-[#1A1D1A] transition-colors cursor-pointer truncate max-w-[45%]"
          >
            <span className="truncate">
              {nextSpot.indexNumber}. {nextSpot.shortName}
            </span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
