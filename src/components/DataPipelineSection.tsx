import type { User } from 'firebase/auth';
import { CheckCircle2, Database, Globe, Loader2, MapPin, PlusCircle, Send, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BENCH_SPOTS, REGION_LABELS, TIME_LABELS } from '../data/benches';
import {
  approveSubmissionAndPublish,
  importOsmCandidateDirectlyToDb,
  rejectSubmission,
  seedEditorialBenchesToDb,
  submitBenchProposal,
} from '../services/benchService';
import type {
  BenchMaterial,
  BenchSpot,
  BenchSubmission,
  OsmBenchCandidate,
  RegionKey,
  TimeMood,
} from '../types/bench';

interface OsmZoneOption {
  key: string;
  label: string;
  district: string;
  region: RegionKey;
}

interface DataPipelineSectionProps {
  user: User | null;
  isAdmin: boolean;
  publishedSpots: BenchSpot[];
  dbBenchCount: number;
  submissions: BenchSubmission[];
  onSignIn: () => void;
  onSelectSpot: (spot: BenchSpot) => void;
}

export function DataPipelineSection({
  user,
  isAdmin,
  publishedSpots,
  dbBenchCount,
  submissions,
  onSignIn,
  onSelectSpot,
}: DataPipelineSectionProps) {
  const [activeTab, setActiveTab] = useState<'osm' | 'submit' | 'review'>('osm');
  const [zones, setZones] = useState<OsmZoneOption[]>([]);
  const [selectedZone, setSelectedZone] = useState('namsan');
  const [osmLoading, setOsmLoading] = useState(false);
  const [osmError, setOsmError] = useState<string | null>(null);
  const [osmZoneLabel, setOsmZoneLabel] = useState('');
  const [osmCandidates, setOsmCandidates] = useState<OsmBenchCandidate[]>([]);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Manual submission form state
  const [subName, setSubName] = useState('');
  const [subDistrict, setSubDistrict] = useState('서울 종로구');
  const [subRegion, setSubRegion] = useState<RegionKey>('seoul-center');
  const [subBestTime, setSubBestTime] = useState<TimeMood>('afternoon');
  const [subTagline, setSubTagline] = useState('');
  const [subTransit, setSubTransit] = useState('');
  const [subHasBackrest, setSubHasBackrest] = useState(true);
  const [subMaterial, setSubMaterial] = useState<BenchMaterial>('timber');
  const [subQuietness, setSubQuietness] = useState(4);
  const [subSunlight, setSubSunlight] = useState(4);
  const [subBookTitle, setSubBookTitle] = useState('');
  const [subBookAuthor, setSubBookAuthor] = useState('');
  const [subCoords, setSubCoords] = useState({ lat: 37.5665, lng: 126.978, mapX: 480, mapY: 350 });

  useEffect(() => {
    fetch('/api/osm-zones')
      .then((res) => res.json())
      .then((data: { zones?: OsmZoneOption[] }) => {
        if (Array.isArray(data.zones)) {
          setZones(data.zones);
        }
      })
      .catch(() => {
        // Ignore if zones fail on initial boot
      });
  }, []);

  const showTempMessage = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const handleFetchOsm = async () => {
    setOsmLoading(true);
    setOsmError(null);
    try {
      const res = await fetch(`/api/osm-benches?zone=${encodeURIComponent(selectedZone)}`);
      const data = (await res.json()) as {
        zoneLabel?: string;
        candidates?: OsmBenchCandidate[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'OpenStreetMap 데이터를 불러오지 못했습니다.');
      }
      setOsmZoneLabel(data.zoneLabel || '');
      setOsmCandidates(data.candidates || []);
    } catch (err) {
      setOsmError(err instanceof Error ? err.message : '수집 중 오류가 발생했습니다.');
    } finally {
      setOsmLoading(false);
    }
  };

  const nextIndexString = () => String(publishedSpots.length + 1).padStart(2, '0');

  const handleImportOsmDirect = async (candidate: OsmBenchCandidate) => {
    if (!user || !isAdmin) return;
    setActionBusyId(candidate.osmId);
    try {
      await importOsmCandidateDirectlyToDb(user.uid, candidate, nextIndexString());
      showTempMessage(`"${candidate.name}" 좌표를 Firestore DB에 게시했습니다.`);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSubmitOsmCandidate = async (candidate: OsmBenchCandidate) => {
    if (!user) {
      onSignIn();
      return;
    }
    setActionBusyId(candidate.osmId);
    try {
      await submitBenchProposal(user.uid, user.displayName || user.email || '독서 산책자', {
        name: candidate.name,
        district: candidate.district,
        region: candidate.region,
        bestTime: candidate.covered ? 'afternoon' : 'morning',
        tagline: `OpenStreetMap(${candidate.osmId}) 실좌표 수집 · ${candidate.hasBackrest ? '등받이 있음' : '평상형'}`,
        transit: `${candidate.district} 일대 도보 접근`,
        lat: candidate.lat,
        lng: candidate.lng,
        mapX: candidate.mapX,
        mapY: candidate.mapY,
        hasBackrest: candidate.hasBackrest,
        materialType: candidate.materialType,
        quietness: 4,
        sunlight: 4,
        bookTitle: '서울의 시간을 걷다',
        bookAuthor: '권기봉',
        source: 'osm-import',
        osmId: candidate.osmId,
      });
      showTempMessage(`"${candidate.name}" 제보가 검수 대기열에 등록되었습니다.`);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleMapClickPick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mapX = Math.round(((e.clientX - rect.left) / rect.width) * 1000);
    const mapY = Math.round(((e.clientY - rect.top) / rect.height) * 760);
    const lng = Number((126.978 + (mapX - 480) / 1350).toFixed(5));
    const lat = Number((37.558 - (mapY - 350) / 1320).toFixed(5));
    setSubCoords({ lat, lng, mapX, mapY });
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onSignIn();
      return;
    }
    if (!subName.trim() || !subTagline.trim()) return;

    setActionBusyId('manual-submit');
    try {
      await submitBenchProposal(user.uid, user.displayName || user.email || '독서 산책자', {
        name: subName,
        district: subDistrict,
        region: subRegion,
        bestTime: subBestTime,
        tagline: subTagline,
        transit: subTransit,
        lat: subCoords.lat,
        lng: subCoords.lng,
        mapX: subCoords.mapX,
        mapY: subCoords.mapY,
        hasBackrest: subHasBackrest,
        materialType: subMaterial,
        quietness: subQuietness,
        sunlight: subSunlight,
        bookTitle: subBookTitle || '산문기행',
        bookAuthor: subBookAuthor || '김훈',
        source: 'community',
      });
      setSubName('');
      setSubTagline('');
      setSubTransit('');
      setSubBookTitle('');
      setSubBookAuthor('');
      setActiveTab('review');
      showTempMessage('새 독서 벤치 제보가 Firestore DB에 저장되었습니다.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSeedEditorial = async () => {
    if (!user || !isAdmin) return;
    setActionBusyId('seed-editorial');
    try {
      await seedEditorialBenchesToDb(user.uid, BENCH_SPOTS);
      showTempMessage('초기 큐레이션 벤치 12곳을 Firestore DB에 적재했습니다.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleApprove = async (sub: BenchSubmission) => {
    if (!user || !isAdmin) return;
    setActionBusyId(sub.id);
    try {
      await approveSubmissionAndPublish(user.uid, sub, nextIndexString());
      showTempMessage(`"${sub.name}" 제보를 승인하고 아카이브 지도에 게시했습니다.`);
    } finally {
      setActionBusyId(null);
    }
  };

  const handleReject = async (subId: string) => {
    if (!user || !isAdmin) return;
    setActionBusyId(subId);
    try {
      await rejectSubmission(subId);
      showTempMessage('제보를 반려 처리했습니다.');
    } finally {
      setActionBusyId(null);
    }
  };

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;

  return (
    <section id="data-pipeline" className="border-b border-[#DEDAD0] bg-[#EFECE3]/60">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[#DEDAD0]">
          <div>
            <p className="text-xs font-medium tracking-wider text-[#1B4332]">
              PART IV · 수도권 벤치 데이터 수집 & DB 아카이브
            </p>
            <h2
              className="mt-2 font-serif text-2xl sm:text-3xl font-bold text-[#1A1D1A]"
              style={{ textWrap: 'balance' }}
            >
              OpenStreetMap 실제 좌표 수집과 시민 제보
            </h2>
            <p className="mt-2 text-sm text-[#4B504A]">
              실시간 오픈맵(Overpass API)에서 수도권 공공 벤치 좌표를 불러오거나, 직접 발견한 독서 벤치를 데이터베이스에 제보할 수 있습니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6058]">
            <span className="font-mono tabular-nums bg-white border border-[#DEDAD0] px-3 py-1.5 text-[#1A1D1A]">
              Firestore 게시 DB: <strong>{dbBenchCount}</strong>곳
            </span>
            {isAdmin && (
              <button
                type="button"
                onClick={handleSeedEditorial}
                disabled={actionBusyId === 'seed-editorial'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B4332] text-[#F7F6F2] hover:bg-[#143326] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5" />
                <span>
                  {actionBusyId === 'seed-editorial' ? '적재 중...' : '기본 12곳 DB 시드'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Feedback Banner */}
        {feedbackMsg && (
          <div className="mt-4 bg-[#1B4332] text-[#F7F6F2] px-4 py-2.5 text-xs flex items-center justify-between">
            <span>{feedbackMsg}</span>
            <button type="button" onClick={() => setFeedbackMsg(null)} className="underline cursor-pointer">
              닫기
            </button>
          </div>
        )}

        {/* Sub-navigation Tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-1.5 border-b border-[#DEDAD0] pb-4" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'osm'}
            onClick={() => setActiveTab('osm')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'osm'
                ? 'bg-[#1B4332] text-[#F7F6F2] border-[#1B4332]'
                : 'bg-white text-[#5A6058] border-[#DEDAD0] hover:text-[#1A1D1A]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>OpenStreetMap 실제 벤치 수집</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'submit'}
            onClick={() => setActiveTab('submit')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'submit'
                ? 'bg-[#1B4332] text-[#F7F6F2] border-[#1B4332]'
                : 'bg-white text-[#5A6058] border-[#DEDAD0] hover:text-[#1A1D1A]'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>새 벤치 직접 제보하기</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'review'}
            onClick={() => setActiveTab('review')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'review'
                ? 'bg-[#1B4332] text-[#F7F6F2] border-[#1B4332]'
                : 'bg-white text-[#5A6058] border-[#DEDAD0] hover:text-[#1A1D1A]'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>
              {isAdmin ? `제보 검수 대기열 (${pendingCount})` : `내 제보 내역 (${submissions.length})`}
            </span>
          </button>
        </div>

        {/* Tab 1: OSM Overpass Collector */}
        {activeTab === 'osm' && (
          <div className="mt-6 space-y-5">
            <div className="bg-white border border-[#DEDAD0] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
                <label htmlFor="osm-zone-select" className="text-xs font-medium text-[#1A1D1A] whitespace-nowrap">
                  수집 대상 권역
                </label>
                <select
                  id="osm-zone-select"
                  value={selectedZone}
                  onChange={(e) => setSelectedZone(e.target.value)}
                  className="px-3 py-2 text-xs bg-[#F7F6F2] border border-[#DEDAD0] text-[#1A1D1A] focus:outline-none focus:border-[#1B4332] sm:min-w-[260px]"
                >
                  {zones.length > 0 ? (
                    zones.map((z) => (
                      <option key={z.key} value={z.key}>
                        {z.label} ({z.district})
                      </option>
                    ))
                  ) : (
                    <option value="namsan">남산 공원 · 소월로 일대 (서울 중구·용산구)</option>
                  )}
                </select>
              </div>

              <button
                type="button"
                onClick={handleFetchOsm}
                disabled={osmLoading}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#1B4332] text-[#F7F6F2] hover:bg-[#143326] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {osmLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
                <span>{osmLoading ? 'Overpass API 수집 중...' : '실제 OSM 벤치 좌표 불러오기'}</span>
              </button>
            </div>

            {osmError && (
              <div className="bg-white border border-[#9A3412]/40 p-4 text-xs text-[#9A3412]">
                {osmError}
              </div>
            )}

            {!osmLoading && osmCandidates.length === 0 && !osmError && (
              <div className="bg-white border border-[#DEDAD0] p-8 text-center text-sm text-[#5A6058]">
                상단에서 수도권 권역을 선택하고 <strong>실제 OSM 벤치 좌표 불러오기</strong>를 누르면 OpenStreetMap에 등록된 실제 <code className="font-mono text-xs">amenity=bench</code> 좌표와 속성(등받이, 재질, 좌석 수)을 실시간으로 조회합니다.
              </div>
            )}

            {osmCandidates.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#5A6058]">
                  <span>
                    <strong className="text-[#1A1D1A]">{osmZoneLabel}</strong>에서 실제 벤치{' '}
                    <strong className="font-mono tabular-nums text-[#1B4332]">{osmCandidates.length}</strong>건 수집됨
                  </span>
                  {!user && (
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="text-[#1B4332] underline underline-offset-4 cursor-pointer"
                    >
                      Google 로그인 후 DB에 제보/저장하기
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {osmCandidates.map((cand) => {
                    const alreadyInDb = publishedSpots.some((s) => s.osmId === cand.osmId || s.id === cand.osmId);
                    const busy = actionBusyId === cand.osmId;

                    return (
                      <article key={cand.osmId} className="bg-white border border-[#DEDAD0] p-4 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between text-[11px] text-[#5A6058]">
                            <span className="font-mono text-[#1B4332]">{cand.osmId}</span>
                            <span>{cand.district}</span>
                          </div>
                          <h3 className="mt-1.5 font-serif text-sm font-semibold text-[#1A1D1A]">
                            {cand.name}
                          </h3>
                          <p className="mt-1.5 font-mono tabular-nums text-[11px] text-[#5A6058]">
                            {cand.lat.toFixed(5)}° N, {cand.lng.toFixed(5)}° E
                          </p>
                          <div className="mt-2 text-xs text-[#4B504A] flex flex-wrap gap-x-2 gap-y-0.5">
                            <span>{cand.hasBackrest ? '등받이 있음' : '등받이 없음'}</span>
                            <span aria-hidden="true">·</span>
                            <span>재질: {cand.materialTag}</span>
                            <span aria-hidden="true">·</span>
                            <span>좌석: {cand.seats}</span>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-[#EAE6DC] flex items-center justify-between gap-2">
                          {alreadyInDb ? (
                            <button
                              type="button"
                              onClick={() => {
                                const found = publishedSpots.find((s) => s.osmId === cand.osmId || s.id === cand.osmId);
                                if (found) onSelectSpot(found);
                              }}
                              className="text-xs font-medium text-[#1B4332] underline underline-offset-4 cursor-pointer"
                            >
                              아카이브 DB 등재됨 (지도 보기)
                            </button>
                          ) : (
                            <div className="flex items-center gap-2 w-full justify-end">
                              {isAdmin && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleImportOsmDirect(cand)}
                                  className="px-2.5 py-1.5 text-xs font-medium bg-[#1B4332] text-[#F7F6F2] hover:bg-[#143326] transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  {busy ? '처리 중...' : 'DB 즉시 게시'}
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleSubmitOsmCandidate(cand)}
                                className="px-2.5 py-1.5 text-xs font-medium border border-[#DEDAD0] text-[#1A1D1A] hover:bg-[#EAE6DC] transition-colors cursor-pointer disabled:opacity-50"
                              >
                                {user ? '검수 제보함 등록' : '로그인 후 제보'}
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Manual Submission Form */}
        {activeTab === 'submit' && (
          <div className="mt-6 bg-white border border-[#DEDAD0] p-5 sm:p-6">
            {!user ? (
              <div className="py-8 text-center">
                <p className="font-serif text-base font-semibold text-[#1A1D1A]">
                  새 독서 벤치를 제보하려면 Google 로그인이 필요합니다.
                </p>
                <p className="mt-1.5 text-xs text-[#5A6058]">
                  제보된 장소는 검수 대기열에 저장되며, 승인 후 수도권 독서 지도에 공식 등재됩니다.
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="mt-4 px-5 py-2.5 text-xs font-medium bg-[#1B4332] text-[#F7F6F2] hover:bg-[#143326] cursor-pointer"
                >
                  Google 계정으로 로그인하기
                </button>
              </div>
            ) : (
              <form onSubmit={handleManualSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Interactive Coordinate Picker Map */}
                <div className="lg:col-span-5 space-y-2">
                  <label className="block text-xs font-medium text-[#1A1D1A]">
                    1. 지도에서 벤치 위치 클릭 ({subCoords.lat}° N, {subCoords.lng}° E)
                  </label>
                  <div className="border border-[#DEDAD0] bg-[#EFECE3]">
                    <svg
                      viewBox="0 0 1000 760"
                      onClick={handleMapClickPick}
                      className="w-full aspect-[1000/760] cursor-crosshair"
                      role="img"
                      aria-label="제보할 벤치 위치 선택 지도"
                    >
                      <rect width="1000" height="760" fill="#EFECE3" />
                      <path
                        d="M 275 330 L 320 265 L 395 225 L 470 175 L 575 185 L 655 245 L 705 320 L 690 420 L 675 495 L 580 520 L 470 520 L 365 505 L 285 450 L 250 385 Z"
                        fill="#F7F6F2"
                        stroke="#8D8A7E"
                        strokeWidth="1.2"
                        strokeDasharray="4 4"
                      />
                      <path
                        d="M 40 205 Q 140 250, 225 315 Q 285 370, 345 402 Q 415 442, 495 432 Q 575 422, 645 392 Q 735 372, 865 398 L 960 415"
                        fill="none"
                        stroke="#B8D0CC"
                        strokeWidth="18"
                        strokeLinecap="round"
                      />
                      <g transform={`translate(${subCoords.mapX}, ${subCoords.mapY})`}>
                        <circle r="18" fill="#8C6239" fillOpacity="0.2" stroke="#8C6239" strokeWidth="1.5" />
                        <circle r="7" fill="#1B4332" stroke="#F7F6F2" strokeWidth="2" />
                      </g>
                    </svg>
                  </div>
                  <p className="text-[11px] text-[#5A6058]">
                    지도 위를 클릭하면 SVG 도면 위치와 위·경도가 자동 계산됩니다.
                  </p>
                </div>

                {/* Form Fields */}
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#1A1D1A] mb-1">벤치 이름 *</label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={subName}
                      onChange={(e) => setSubName(e.target.value)}
                      placeholder="예: 연희동 궁동근린공원 소나무 쉼터 벤치"
                      className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-[#DEDAD0] focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1A1D1A] mb-1">행정구역 *</label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={subDistrict}
                      onChange={(e) => setSubDistrict(e.target.value)}
                      placeholder="예: 서울 서대문구 연희동"
                      className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-[#DEDAD0] focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1A1D1A] mb-1">권역 분류</label>
                    <select
                      value={subRegion}
                      onChange={(e) => setSubRegion(e.target.value as RegionKey)}
                      className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-[#DEDAD0] focus:outline-none focus:border-[#1B4332]"
                    >
                      {(Object.keys(REGION_LABELS) as Array<RegionKey | 'all'>)
                        .filter((k): k is RegionKey => k !== 'all')
                        .map((key) => (
                          <option key={key} value={key}>
                            {REGION_LABELS[key]}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1A1D1A] mb-1">추천 독서 시간</label>
                    <select
                      value={subBestTime}
                      onChange={(e) => setSubBestTime(e.target.value as TimeMood)}
                      className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-[#DEDAD0] focus:outline-none focus:border-[#1B4332]"
                    >
                      {(Object.keys(TIME_LABELS) as Array<TimeMood | 'all'>)
                        .filter((k): k is TimeMood => k !== 'all')
                        .map((key) => (
                          <option key={key} value={key}>
                            {TIME_LABELS[key]}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1A1D1A] mb-1">벤치 재질 & 등받이</label>
                    <div className="flex items-center gap-2">
                      <select
                        value={subMaterial}
                        onChange={(e) => setSubMaterial(e.target.value as BenchMaterial)}
                        className="flex-1 px-3 py-2 text-xs bg-[#F7F6F2] border border-[#DEDAD0] focus:outline-none focus:border-[#1B4332]"
                      >
                        <option value="timber">방부목/목재</option>
                        <option value="stone">화강석/석재</option>
                        <option value="teak-concrete">콘크리트+원목</option>
                        <option value="deck">평상·데크형</option>
                      </select>
                      <label className="inline-flex items-center gap-1.5 text-xs text-[#1A1D1A] whitespace-nowrap cursor-pointer">
                        <input
                          type="checkbox"
                          checked={subHasBackrest}
                          onChange={(e) => setSubHasBackrest(e.target.checked)}
                        />
                        <span>등받이</span>
                      </label>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#1A1D1A] mb-1">한 줄 특징 *</label>
                    <input
                      type="text"
                      required
                      maxLength={200}
                      value={subTagline}
                      onChange={(e) => setSubTagline(e.target.value)}
                      placeholder="예: 언덕 위 큰 느티나무 아래에서 바람이 잘 통하고 인적이 드문 자리"
                      className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-[#DEDAD0] focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#1A1D1A] mb-1">대중교통 접근 정보</label>
                    <input
                      type="text"
                      maxLength={300}
                      value={subTransit}
                      onChange={(e) => setSubTransit(e.target.value)}
                      placeholder="예: 2호선 홍대입구역 3번 출구 도보 12분"
                      className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-[#DEDAD0] focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1A1D1A] mb-1">
                      정적 수준 ({subQuietness}/5)
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={subQuietness}
                      onChange={(e) => setSubQuietness(Number(e.target.value))}
                      className="w-full accent-[#1B4332]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1A1D1A] mb-1">
                      채광 쾌적도 ({subSunlight}/5)
                    </label>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={subSunlight}
                      onChange={(e) => setSubSunlight(Number(e.target.value))}
                      className="w-full accent-[#1B4332]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1A1D1A] mb-1">어울리는 추천 도서</label>
                    <input
                      type="text"
                      maxLength={120}
                      value={subBookTitle}
                      onChange={(e) => setSubBookTitle(e.target.value)}
                      placeholder="예: 보통의 존재"
                      className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-[#DEDAD0] focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1A1D1A] mb-1">저자</label>
                    <input
                      type="text"
                      maxLength={80}
                      value={subBookAuthor}
                      onChange={(e) => setSubBookAuthor(e.target.value)}
                      placeholder="예: 이석원"
                      className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-[#DEDAD0] focus:outline-none focus:border-[#1B4332]"
                    />
                  </div>

                  <div className="sm:col-span-2 flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={actionBusyId === 'manual-submit'}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#1B4332] text-[#F7F6F2] hover:bg-[#143326] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{actionBusyId === 'manual-submit' ? '저장 중...' : 'DB 검수 대기열에 제출하기'}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}

        {/* Tab 3: Review / Moderation Queue */}
        {activeTab === 'review' && (
          <div className="mt-6 space-y-3">
            {!user ? (
              <div className="bg-white border border-[#DEDAD0] p-8 text-center">
                <p className="text-sm text-[#5A6058]">
                  제보 내역 및 검수 상태를 확인하려면 Google 계정으로 로그인하세요.
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="mt-4 px-5 py-2 text-xs font-medium bg-[#1B4332] text-[#F7F6F2] cursor-pointer"
                >
                  Google 로그인
                </button>
              </div>
            ) : submissions.length === 0 ? (
              <div className="bg-white border border-[#DEDAD0] p-8 text-center text-sm text-[#5A6058]">
                현재 대기 중이거나 등록된 벤치 제보가 없습니다.
              </div>
            ) : (
              submissions.map((sub) => {
                const busy = actionBusyId === sub.id;
                const statusText =
                  sub.status === 'approved' ? '승인 및 게시됨' : sub.status === 'rejected' ? '반려됨' : '검수 대기 중';

                return (
                  <article
                    key={sub.id}
                    className="bg-white border border-[#DEDAD0] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A6058]">
                        <span
                          className={`font-medium ${
                            sub.status === 'approved'
                              ? 'text-[#1B4332]'
                              : sub.status === 'rejected'
                                ? 'text-[#9A3412]'
                                : 'text-[#8C6239]'
                          }`}
                        >
                          {statusText}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{sub.source === 'osm-import' ? 'OSM 수집 후보' : '직접 제보'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{sub.district}</span>
                        <span aria-hidden="true">·</span>
                        <span>제보자: {sub.submitterName}</span>
                      </div>

                      <h3 className="mt-1 font-serif text-base font-bold text-[#1A1D1A]">{sub.name}</h3>
                      <p className="mt-1 text-xs text-[#4B504A]">{sub.tagline}</p>
                      <p className="mt-1.5 font-mono tabular-nums text-[11px] text-[#5A6058] inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span>
                          {sub.lat.toFixed(5)}° N, {sub.lng.toFixed(5)}° E · 추천 도서 《{sub.bookTitle}》
                        </span>
                      </p>
                    </div>

                    {isAdmin && sub.status === 'pending' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleApprove(sub)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1B4332] text-[#F7F6F2] hover:bg-[#143326] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>승인 및 DB 게시</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleReject(sub.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#9A3412]/40 text-[#9A3412] hover:bg-[#9A3412]/10 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>반려</span>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        )}
      </div>
    </section>
  );
}
