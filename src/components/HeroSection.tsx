import { ArrowDownRight } from 'lucide-react';
import { HERO_IMAGE } from '../data/benches';
import { useState } from 'react';

interface HeroSectionProps {
  onStartStory: () => void;
  onExploreMap: () => void;
}

export function HeroSection({ onStartStory, onExploreMap }: HeroSectionProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <section id="prologue" className="border-b border-[#DEDAD0]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        {/* Top Kicker Line (Zero-Pill Unboxed Metadata) */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tracking-wider text-[#5A6058] mb-5">
          <span className="font-medium text-[#1B4332]">서울·수도권 공공디자인 답사 기획</span>
          <span aria-hidden="true">·</span>
          <span>인터랙티브 독서 벤치 아카이브</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">EDITION 2026</span>
        </div>

        {/* Editorial Headline & Lead Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <h1
                className="font-serif text-3xl sm:text-4xl lg:text-[2.45rem] font-bold leading-[1.3] tracking-tight text-[#1A1D1A] break-keep"
                style={{ textWrap: 'balance' }}
              >
                도시의 속도를 잠시 멈추고, 책 한 권과 마주 앉는 자리
              </h1>
              <p className="mt-5 text-[15px] sm:text-base leading-[1.85] text-[#3F443E] break-keep">
                카페의 유리벽 안쪽이 아니라, 바람과 나무 그늘, 그리고 도시의 생활 소음이 적당히 섞여 드는 공공 벤치에서 읽는 문장은 결이 다릅니다. 서울 도심의 돌담길부터 한강의 수변 데크, 파주와 수원의 샛강과 성곽까지—혼자 앉아 책장을 넘기기 좋은 수도권 12곳의 벤치를 물성과 조망, 빛의 각도로 기록했습니다.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-[#DEDAD0] flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onStartStory}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1B4332] text-[#F7F6F2] hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
              >
                <span>스토리 지도로 읽기</span>
                <ArrowDownRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onExploreMap}
                className="inline-flex items-center px-5 py-2.5 text-sm font-medium border border-[#1A1D1A]/25 text-[#1A1D1A] hover:bg-[#EAE6DC] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
              >
                12개 벤치 조건별 찾기
              </button>
            </div>
          </div>

          {/* 16:9 Editorial Documentary Frame */}
          <div className="lg:col-span-7 flex flex-col">
            <figure className="relative flex-1 min-h-[260px] lg:min-h-[420px] bg-[#E5E1D6] overflow-hidden border border-[#DEDAD0]">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMAGE}
                  alt="나뭇잎 그늘이 드리워진 서울 남산 산책로의 목재 독서 벤치와 펼쳐진 책"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#EAE6DA] to-[#D6D2C4] p-8 text-center">
                  <p className="font-serif text-lg text-[#1B4332]">서울·수도권 공공 벤치 독서 아카이브</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-5 sm:p-6">
                <p className="text-xs sm:text-sm text-[#F7F6F2]/95 font-serif">
                  햇빛이 나뭇잎에 부서져 좌판 위에 내려앉는 오후 2시, 소월로의 오래된 목재 벤치.
                </p>
              </div>
            </figure>
            <figcaption className="mt-2.5 flex items-center justify-between text-xs text-[#5A6058]">
              <span className="font-serif italic">Fig. 00 — 서울 중구 남산 소월로 인근 숲길 벤치 현장 기록</span>
              <span className="font-mono tabular-nums">37.5518° N, 126.9825° E</span>
            </figcaption>
          </div>
        </div>

        {/* 4-Column Field Audit Strip Below Split */}
        <dl className="mt-10 pt-8 border-t border-[#DEDAD0] grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          <div>
            <dt className="text-xs text-[#5A6058]">현장 실측 벤치</dt>
            <dd className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#1A1D1A] tabular-nums">12개소</dd>
            <p className="mt-1 text-xs text-[#5A6058]">서울 도심·한강·숲·경기 주요 거점</p>
          </div>
          <div>
            <dt className="text-xs text-[#5A6058]">착석 물성 분류</dt>
            <dd className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#1A1D1A] tabular-nums">4가지 형태</dd>
            <p className="mt-1 text-xs text-[#5A6058]">방부목·티크 콘크리트·화강석·계단 데크</p>
          </div>
          <div>
            <dt className="text-xs text-[#5A6058]">주변 소음 분포</dt>
            <dd className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#1A1D1A] tabular-nums">39–52 dB</dd>
            <p className="mt-1 text-xs text-[#5A6058]">물소리·바람·도심 백색소음 기준</p>
          </div>
          <div>
            <dt className="text-xs text-[#5A6058]">장소별 문학 큐레이션</dt>
            <dd className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#1A1D1A] tabular-nums">12권</dd>
            <p className="mt-1 text-xs text-[#5A6058]">빛과 공간의 결에 맞춘 추천 도서</p>
          </div>
        </dl>
      </div>
    </section>
  );
}
