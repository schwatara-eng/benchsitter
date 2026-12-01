import {
  AdvancedMarker,
  APILoadingStatus,
  Map as GoogleMap,
  InfoWindow,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { useEffect, useState } from 'react';
import type { BenchSpot } from '../types/bench';

export type GoogleBaseMapType = 'hybrid' | 'satellite' | 'terrain';

interface GoogleSatelliteMapProps {
  spots: BenchSpot[];
  highlightedSpotIds?: string[];
  selectedSpotId: string | null;
  bookmarkedIds: string[];
  mapTypeId: GoogleBaseMapType;
  focusCenter: { lat: number; lng: number; zoom: number };
  onSelectSpot: (spot: BenchSpot) => void;
  onOpenDetail: (spot: BenchSpot) => void;
}

function getSpotLatLng(spot: BenchSpot): { lat: number; lng: number } {
  if (typeof spot.lat === 'number' && typeof spot.lng === 'number') {
    return { lat: spot.lat, lng: spot.lng };
  }
  const match = spot.coordinatesText.match(/([\d.]+)°\s*N,\s*([\d.]+)°\s*E/);
  if (match) {
    return { lat: Number(match[1]), lng: Number(match[2]) };
  }
  return { lat: 37.5518, lng: 126.9825 };
}

function CameraController({ focusCenter }: { focusCenter: { lat: number; lng: number; zoom: number } }) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    map.panTo({ lat: focusCenter.lat, lng: focusCenter.lng });
    map.setZoom(focusCenter.zoom);
  }, [map, focusCenter.lat, focusCenter.lng, focusCenter.zoom]);

  return null;
}

function BenchAdvancedMarker({
  spot,
  isHighlighted,
  isSelected,
  isBookmarked,
  onSelect,
  onOpenDetail,
}: {
  spot: BenchSpot;
  isHighlighted: boolean;
  isSelected: boolean;
  isBookmarked: boolean;
  onSelect: (spot: BenchSpot) => void;
  onOpenDetail: (spot: BenchSpot) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(false);
  const pos = getSpotLatLng(spot);

  useEffect(() => {
    if (!isSelected) {
      setInfoOpen(false);
    }
  }, [isSelected]);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={pos}
        title={`${spot.indexNumber}. ${spot.name}`}
        zIndex={isSelected ? 30 : isHighlighted ? 20 : 10}
        onClick={() => {
          onSelect(spot);
          setInfoOpen(true);
        }}
      >
        <div
          className={`flex items-center justify-center rounded-full border-2 border-[#F7F6F2] font-mono text-[10px] font-semibold text-[#F7F6F2] shadow-md transition-transform cursor-pointer ${
            isSelected
              ? 'w-8 h-8 bg-[#8C6239] scale-110 ring-2 ring-[#8C6239]/50'
              : isHighlighted
                ? 'w-7 h-7 bg-[#1B4332] hover:scale-105'
                : 'w-5 h-5 bg-[#6E7068]/85 text-[8px]'
          }`}
        >
          <span>{spot.indexNumber}</span>
          {isBookmarked && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#8C6239] border border-[#F7F6F2]" />
          )}
        </div>
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={250} onCloseClick={() => setInfoOpen(false)}>
          <div className="p-1 text-[#1A1D1A]">
            <p className="text-[11px] font-mono text-[#1B4332] font-medium">
              NO.{spot.indexNumber} · {spot.district}
            </p>
            <h4 className="mt-0.5 font-serif text-sm font-bold leading-snug">{spot.name}</h4>
            <p className="mt-1 text-xs text-[#4B504A] leading-relaxed">{spot.tagline}</p>
            <button
              type="button"
              onClick={() => onOpenDetail(spot)}
              className="mt-2 px-2.5 py-1 text-[11px] font-medium bg-[#1B4332] text-[#F7F6F2] hover:bg-[#143326] cursor-pointer"
            >
              상세 기록 보기
            </button>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function GoogleSatelliteMap({
  spots,
  highlightedSpotIds,
  selectedSpotId,
  bookmarkedIds,
  mapTypeId,
  focusCenter,
  onSelectSpot,
  onOpenDetail,
}: GoogleSatelliteMapProps) {
  const loadingStatus = useApiLoadingStatus();

  if (loadingStatus === APILoadingStatus.FAILED || loadingStatus === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="w-full h-full min-h-[360px] bg-[#EFECE3] flex flex-col items-center justify-center p-6 text-center">
        <p className="font-serif text-base font-semibold text-[#1A1D1A]">
          위성 지도를 불러오지 못했습니다.
        </p>
        <p className="mt-1.5 text-xs text-[#5A6058]">
          네트워크 상태 또는 API 할당량을 확인한 뒤 다시 시도하거나, 상단에서 일러스트 지형도로 전환해 주세요.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-[360px] relative">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        mapTypeId={mapTypeId}
        defaultCenter={{ lat: focusCenter.lat, lng: focusCenter.lng }}
        defaultZoom={focusCenter.zoom}
        gestureHandling="greedy"
        tilt={mapTypeId === 'satellite' || mapTypeId === 'hybrid' ? 35 : 0}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{ width: '100%', height: '100%', minHeight: '360px' }}
      >
        <CameraController focusCenter={focusCenter} />
        {spots.map((spot) => (
          <BenchAdvancedMarker
            key={spot.id}
            spot={spot}
            isHighlighted={!highlightedSpotIds || highlightedSpotIds.includes(spot.id)}
            isSelected={selectedSpotId === spot.id}
            isBookmarked={bookmarkedIds.includes(spot.id)}
            onSelect={onSelectSpot}
            onOpenDetail={onOpenDetail}
          />
        ))}
      </GoogleMap>
    </div>
  );
}
