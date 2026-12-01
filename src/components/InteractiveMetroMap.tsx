import { Bookmark, Globe, Layers, Minus, Plus, RotateCcw, Maximize2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { BenchSpot } from '../types/bench';
import { GoogleSatelliteMap, type GoogleBaseMapType } from './GoogleSatelliteMap';

export type MapLayerMode = 'illustrated' | GoogleBaseMapType;

interface InteractiveMetroMapProps {
  spots: BenchSpot[];
  highlightedSpotIds?: string[];
  selectedSpotId: string | null;
  bookmarkedIds: string[];
  camera?: { x: number; y: number; zoom: number };
  interactivePanZoom?: boolean;
  onSelectSpot: (spot: BenchSpot) => void;
  onOpenDetail: (spot: BenchSpot) => void;
  onToggleBookmark: (spotId: string) => void;
}

const REGION_ZONES = [
  { label: '파주 출판도시', x: 145, y: 102 },
  { label: '북한산 · 인왕산', x: 455, y: 205 },
  { label: '서울 도심 (종로·중구)', x: 495, y: 312 },
  { label: '한강 본류', x: 375, y: 416 },
  { label: '과천 · 청계산', x: 558, y: 556 },
  { label: '성남 · 분당', x: 815, y: 575 },
  { label: '수원 화성', x: 575, y: 658 },
];

function parseSpotLatLng(spot: BenchSpot): { lat: number; lng: number } {
  if (typeof spot.lat === 'number' && typeof spot.lng === 'number') {
    return { lat: spot.lat, lng: spot.lng };
  }
  const match = spot.coordinatesText.match(/([\d.]+)°\s*N,\s*([\d.]+)°\s*E/);
  if (match) {
    return { lat: Number(match[1]), lng: Number(match[2]) };
  }
  return { lat: 37.5518, lng: 126.9825 };
}

export function InteractiveMetroMap({
  spots,
  highlightedSpotIds,
  selectedSpotId,
  bookmarkedIds,
  camera,
  interactivePanZoom = false,
  onSelectSpot,
  onOpenDetail,
  onToggleBookmark,
}: InteractiveMetroMapProps) {
  const hasMapsKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);
  const [layerMode, setLayerMode] = useState<MapLayerMode>('illustrated');
  const [zoom, setZoom] = useState(camera?.zoom ?? 1.05);
  const [pan, setPan] = useState({ x: camera?.x ?? 500, y: camera?.y ?? 390 });
  const [hoveredSpotId, setHoveredSpotId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragOrigin = useRef<{ clientX: number; clientY: number; panX: number; panY: number } | null>(null);

  useEffect(() => {
    if (camera) {
      setZoom(camera.zoom);
      setPan({ x: camera.x, y: camera.y });
    }
  }, [camera?.x, camera?.y, camera?.zoom]);

  const handleZoomIn = () => setZoom((z) => Math.min(2.8, Number((z + 0.35).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(0.95, Number((z - 0.35).toFixed(2))));
  const handleReset = () => {
    setZoom(camera?.zoom ?? 1.05);
    setPan({ x: camera?.x ?? 500, y: camera?.y ?? 390 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactivePanZoom || layerMode !== 'illustrated') return;
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragOrigin.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOrigin.current) return;
    const dx = (e.clientX - dragOrigin.current.clientX) / zoom;
    const dy = (e.clientY - dragOrigin.current.clientY) / zoom;
    setPan({
      x: Math.max(120, Math.min(880, dragOrigin.current.panX - dx)),
      y: Math.max(100, Math.min(680, dragOrigin.current.panY - dy)),
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragOrigin.current = null;
  };

  const activeSpot =
    spots.find((s) => s.id === selectedSpotId) ??
    spots.find((s) => highlightedSpotIds?.includes(s.id)) ??
    spots[0];

  const googleFocusCenter = useMemo(() => {
    // If a specific spot is selected and highlighted, center near it when chapter changes or spot is clicked
    const targetSpots =
      highlightedSpotIds && highlightedSpotIds.length > 0
        ? spots.filter((s) => highlightedSpotIds.includes(s.id))
        : spots;

    if (selectedSpotId) {
      const chosen = spots.find((s) => s.id === selectedSpotId);
      if (chosen && (!highlightedSpotIds || highlightedSpotIds.includes(chosen.id))) {
        const coords = parseSpotLatLng(chosen);
        return { lat: coords.lat, lng: coords.lng, zoom: 15 };
      }
    }

    if (targetSpots.length > 0) {
      const coords = targetSpots.map(parseSpotLatLng);
      const avgLat = coords.reduce((acc, c) => acc + c.lat, 0) / coords.length;
      const avgLng = coords.reduce((acc, c) => acc + c.lng, 0) / coords.length;
      const computedZoom = targetSpots.length <= 3 ? 13 : 10;
      return { lat: avgLat, lng: avgLng, zoom: computedZoom };
    }

    return { lat: 37.5518, lng: 126.9825, zoom: 11 };
  }, [spots, highlightedSpotIds, selectedSpotId]);

  // Calculate SVG CSS transform centered on (pan.x, pan.y) inside 1000x760 viewBox
  const translateXPercent = 50 - (pan.x / 1000) * 100;
  const translateYPercent = 50 - (pan.y / 760) * 100;

  return (
    <div className="relative w-full h-full bg-[#EFECE3] border border-[#DEDAD0] overflow-hidden flex flex-col select-none">
      {/* Top Cartography & Layer Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-[#F7F6F2]/95 backdrop-blur-sm border-b border-[#DEDAD0] text-xs">
        <div className="flex items-center gap-1 p-0.5 bg-[#EAE6DC] border border-[#DEDAD0]" role="group" aria-label="지도 배경 선택">
          <button
            type="button"
            onClick={() => setLayerMode('illustrated')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
              layerMode === 'illustrated'
                ? 'bg-white text-[#1A1D1A] shadow-xs'
                : 'text-[#5A6058] hover:text-[#1A1D1A]'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>일러스트 지형도</span>
          </button>

          {hasMapsKey && (
            <>
              <button
                type="button"
                onClick={() => setLayerMode('hybrid')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  layerMode === 'hybrid'
                    ? 'bg-[#1B4332] text-[#F7F6F2]'
                    : 'text-[#5A6058] hover:text-[#1A1D1A]'
                }`}
              >
                <Globe className="w-3 h-3" />
                <span>위성 지도</span>
              </button>
              <button
                type="button"
                onClick={() => setLayerMode('satellite')}
                className={`px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  layerMode === 'satellite'
                    ? 'bg-[#1B4332] text-[#F7F6F2]'
                    : 'text-[#5A6058] hover:text-[#1A1D1A]'
                }`}
              >
                순수 위성
              </button>
              <button
                type="button"
                onClick={() => setLayerMode('terrain')}
                className={`px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  layerMode === 'terrain'
                    ? 'bg-[#1B4332] text-[#F7F6F2]'
                    : 'text-[#5A6058] hover:text-[#1A1D1A]'
                }`}
              >
                지형도
              </button>
            </>
          )}
        </div>

        {layerMode === 'illustrated' ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleZoomOut}
              className="w-7 h-7 inline-flex items-center justify-center border border-[#DEDAD0] bg-white text-[#1A1D1A] hover:bg-[#EAE6DC] transition-colors cursor-pointer"
              aria-label="지도 축소"
              title="지도 축소"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              className="w-7 h-7 inline-flex items-center justify-center border border-[#DEDAD0] bg-white text-[#1A1D1A] hover:bg-[#EAE6DC] transition-colors cursor-pointer"
              aria-label="지도 확대"
              title="지도 확대"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="w-7 h-7 inline-flex items-center justify-center border border-[#DEDAD0] bg-white text-[#1A1D1A] hover:bg-[#EAE6DC] transition-colors cursor-pointer"
              aria-label="지도 위치 초기화"
              title="초기화"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <span className="text-[11px] text-[#5A6058] font-mono hidden sm:inline">
            Google Satellite · Terrain
          </span>
        )}
      </div>

      {/* Map Viewport */}
      {layerMode === 'illustrated' ? (
        <div
          className={`relative flex-1 min-h-[360px] overflow-hidden ${interactivePanZoom ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <div
            className="w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
            style={{
              transform: `scale(${zoom}) translate(${translateXPercent}%, ${translateYPercent}%)`,
              transformOrigin: 'center center',
            }}
          >
            <svg
              viewBox="0 0 1000 760"
              className="w-full h-full"
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label="서울 및 수도권 책 읽기 좋은 벤치 스폿 인터랙티브 지도"
            >
              <defs>
                <pattern id="carto-grid" width="50" height="50" patternUnits="userSpaceOnUse">
                  <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#1A1D1A" strokeOpacity="0.04" strokeWidth="0.8" />
                </pattern>
              </defs>

              <rect width="1000" height="760" fill="#EFECE3" />
              <rect width="1000" height="760" fill="url(#carto-grid)" />

              <g fill="#DFDDD2" fillOpacity="0.65" stroke="#B6B2A4" strokeWidth="0.9" strokeDasharray="3 3">
                <ellipse cx="455" cy="210" rx="88" ry="52" />
                <ellipse cx="445" cy="222" rx="52" ry="30" fill="#D5D2C5" />
                <ellipse cx="506" cy="364" rx="44" ry="25" />
                <ellipse cx="450" cy="575" rx="75" ry="40" />
                <ellipse cx="590" cy="592" rx="64" ry="38" />
                <ellipse cx="620" cy="675" rx="56" ry="26" />
              </g>

              <path
                d="M 275 330 L 320 265 L 395 225 L 470 175 L 575 185 L 655 245 L 705 320 L 690 420 L 675 495 L 580 520 L 470 520 L 365 505 L 285 450 L 250 385 Z"
                fill="#F7F6F2"
                fillOpacity="0.58"
                stroke="#8D8A7E"
                strokeWidth="1.2"
                strokeDasharray="5 4"
              />

              <g fill="none" stroke="#9EB9B5" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.75">
                <path d="M 105 90 Q 135 125, 165 155 Q 200 185, 225 225" />
                <path d="M 620 180 Q 608 275, 602 380" />
                <path d="M 300 620 Q 290 500, 295 395" />
                <path d="M 818 615 Q 745 535, 682 472 Q 655 445, 635 415" />
                <path d="M 555 535 Q 612 510, 668 485" />
              </g>

              <path
                d="M 40 205 Q 140 250, 225 315 Q 285 370, 345 402 Q 415 442, 495 432 Q 575 422, 645 392 Q 735 372, 865 398 L 960 415"
                fill="none"
                stroke="#B8D0CC"
                strokeWidth="22"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 40 205 Q 140 250, 225 315 Q 285 370, 345 402 Q 415 442, 495 432 Q 575 422, 645 392 Q 735 372, 865 398 L 960 415"
                fill="none"
                stroke="#7FA39E"
                strokeWidth="1.2"
                strokeOpacity="0.65"
              />

              <g fill="none" stroke="#1A1D1A" strokeOpacity="0.14" strokeWidth="1" strokeDasharray="2 4">
                <path d="M 145 132 L 356 336 L 472 342" />
                <path d="M 472 342 L 505 365 L 558 585 L 575 690" />
                <path d="M 605 382 L 642 505 L 818 605" />
              </g>

              <g fontFamily="IBM Plex Sans KR, sans-serif" fontSize="11" fill="#5A6058" fillOpacity="0.85">
                {REGION_ZONES.map((zone) => (
                  <text key={zone.label} x={zone.x} y={zone.y} textAnchor="middle" fontWeight={500}>
                    {zone.label}
                  </text>
                ))}
              </g>

              {spots.map((spot) => {
                const isHighlighted = !highlightedSpotIds || highlightedSpotIds.includes(spot.id);
                const isSelected = selectedSpotId === spot.id;
                const isHovered = hoveredSpotId === spot.id;
                const isBookmarked = bookmarkedIds.includes(spot.id);

                return (
                  <g
                    key={spot.id}
                    transform={`translate(${spot.mapX}, ${spot.mapY})`}
                    className="cursor-pointer"
                    onClick={() => onSelectSpot(spot)}
                    onMouseEnter={() => setHoveredSpotId(spot.id)}
                    onMouseLeave={() => setHoveredSpotId(null)}
                  >
                    {isSelected && (
                      <circle
                        r="20"
                        fill="none"
                        stroke="#8C6239"
                        strokeWidth="1.8"
                        strokeDasharray="3 2"
                      />
                    )}
                    <circle r="18" fill="transparent" />
                    <circle
                      r={isSelected ? 13 : isHighlighted ? 11 : 8}
                      fill={isSelected ? '#8C6239' : isHighlighted ? '#1B4332' : '#B9B5A8'}
                      stroke="#F7F6F2"
                      strokeWidth="2"
                    />
                    <text
                      y="3.5"
                      textAnchor="middle"
                      fill="#F7F6F2"
                      fontFamily="IBM Plex Mono, monospace"
                      fontSize={isSelected ? '9.5' : isHighlighted ? '8.5' : '7'}
                      fontWeight="500"
                    >
                      {spot.indexNumber}
                    </text>

                    {isBookmarked && (
                      <circle cx="9" cy="-9" r="3.5" fill="#8C6239" stroke="#F7F6F2" strokeWidth="1.2" />
                    )}

                    {(isSelected || isHovered || (highlightedSpotIds && highlightedSpotIds.includes(spot.id))) && (
                      <g transform="translate(0, -19)">
                        <rect
                          x="-58"
                          y="-18"
                          width="116"
                          height="17"
                          rx="2"
                          fill="#1A1D1A"
                          fillOpacity={isSelected || isHovered ? 0.92 : 0.78}
                        />
                        <text
                          y="-6.5"
                          textAnchor="middle"
                          fill="#F7F6F2"
                          fontFamily="IBM Plex Sans KR, sans-serif"
                          fontSize="9.5"
                          fontWeight="500"
                        >
                          {spot.shortName}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="pointer-events-none absolute top-3 left-3 bg-[#F7F6F2]/92 border border-[#DEDAD0] px-3 py-2 text-[11px] text-[#5A6058] space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#1B4332]" />
              <span>현재 챕터·필터 벤치</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#8C6239]" />
              <span>선택된 자리</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-[360px]">
          <GoogleSatelliteMap
            spots={spots}
            highlightedSpotIds={highlightedSpotIds}
            selectedSpotId={selectedSpotId}
            bookmarkedIds={bookmarkedIds}
            mapTypeId={layerMode}
            focusCenter={googleFocusCenter}
            onSelectSpot={onSelectSpot}
            onOpenDetail={onOpenDetail}
          />
        </div>
      )}

      {/* Bottom Active Spot Quick-Inspection Bar */}
      {activeSpot && (
        <div className="relative z-10 bg-[#F7F6F2] border-t border-[#DEDAD0] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#5A6058]">
              <span className="font-mono tabular-nums text-[#1B4332] font-medium">
                NO. {activeSpot.indexNumber}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{activeSpot.district}</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{activeSpot.bestTimeLabel}</span>
            </div>
            <h4 className="font-serif text-sm sm:text-base font-semibold text-[#1A1D1A] truncate mt-0.5">
              {activeSpot.name}
            </h4>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleBookmark(activeSpot.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                bookmarkedIds.includes(activeSpot.id)
                  ? 'border-[#8C6239] bg-[#8C6239]/10 text-[#8C6239]'
                  : 'border-[#DEDAD0] bg-white text-[#5A6058] hover:text-[#1A1D1A]'
              }`}
              aria-label={bookmarkedIds.includes(activeSpot.id) ? '저장 취소' : '가고 싶은 벤치 저장'}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{bookmarkedIds.includes(activeSpot.id) ? '저장됨' : '저장'}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenDetail(activeSpot)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1B4332] text-[#F7F6F2] hover:bg-[#143326] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>상세 기록 보기</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
