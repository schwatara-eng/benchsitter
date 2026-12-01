import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import { REGION_LABELS, TIME_LABELS } from '../data/benches';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  BenchJournalNote,
  BenchMaterial,
  BenchSpot,
  BenchSubmission,
  OsmBenchCandidate,
  RegionKey,
  TimeMood,
} from '../types/bench';

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  return cleaned || `bench-${Date.now()}`;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function trunc(str: string, maxLen: number): string {
  return str.trim().slice(0, maxLen);
}

const MATERIAL_LABELS: Record<BenchMaterial, string> = {
  timber: '방부목 슬랫 + 스틸 프레임',
  stone: '화강석 기단 + 목재 좌판',
  'teak-concrete': '노출 콘크리트 + 티크 원목',
  deck: '연속형 천연목 데크',
};

function mapDocToBenchSpot(docId: string, data: DocumentData): BenchSpot {
  const region = (data.region as RegionKey) || 'seoul-center';
  const bestTime = (data.bestTime as TimeMood) || 'afternoon';
  const materialType = (data.materialType as BenchMaterial) || 'timber';

  return {
    id: docId,
    indexNumber: String(data.indexNumber || '00'),
    name: String(data.name || ''),
    shortName: String(data.shortName || data.name || ''),
    district: String(data.district || ''),
    region,
    regionLabel: String(data.regionLabel || REGION_LABELS[region] || '서울·수도권'),
    bestTime,
    bestTimeLabel: String(data.bestTimeLabel || TIME_LABELS[bestTime] || '오후 그늘'),
    tagline: String(data.tagline || ''),
    editorialEssay: String(data.editorialEssay || ''),
    transit: String(data.transit || ''),
    nearbyAmenities: String(data.nearbyAmenities || ''),
    noiseProfile: String(data.noiseProfile || ''),
    coordinatesText: String(data.coordinatesText || ''),
    lat: typeof data.lat === 'number' ? data.lat : 37.55,
    lng: typeof data.lng === 'number' ? data.lng : 126.98,
    mapX: typeof data.mapX === 'number' ? data.mapX : 500,
    mapY: typeof data.mapY === 'number' ? data.mapY : 380,
    imagePath: typeof data.imagePath === 'string' && data.imagePath ? data.imagePath : undefined,
    imageCaption: typeof data.imageCaption === 'string' && data.imageCaption ? data.imageCaption : undefined,
    source: data.source || 'editorial',
    osmId: typeof data.osmId === 'string' ? data.osmId : undefined,
    ergonomics: {
      materialLabel: String(data.materialLabel || MATERIAL_LABELS[materialType]),
      materialType,
      seatHeightCm: Number(data.seatHeightCm || 43),
      seatDepthCm: Number(data.seatDepthCm || 46),
      hasBackrest: Boolean(data.hasBackrest),
      backrestAngleDeg: data.hasBackrest ? Number(data.backrestAngleDeg || 100) : undefined,
      canopyType: data.canopyType || 'zelkova',
      shadeRatioPercent: Number(data.shadeRatioPercent ?? 70),
      sightlineLabel: String(data.sightlineLabel || '공원 및 산책로 전경'),
    },
    metrics: {
      sunlight: Number(data.sunlight || 4),
      quietness: Number(data.quietness || 4),
      ergonomics: Number(data.ergonomicsScore || 4),
      access: Number(data.accessScore || 4),
    },
    bookPairing: {
      title: String(data.bookTitle || '산문기행'),
      author: String(data.bookAuthor || '김훈'),
      publisher: String(data.bookPublisher || '문학동네'),
      quote: String(data.bookQuote || '잠시 멈춰 서서 읽는 한 페이지가 도시의 풍경을 바꾼다.'),
    },
  };
}

export function subscribePublishedBenches(
  onData: (benches: BenchSpot[]) => void,
): Unsubscribe {
  const path = 'benches';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapDocToBenchSpot(d.id, d.data()));
      items.sort((a, b) => a.indexNumber.localeCompare(b.indexNumber, 'ko'));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeUserBookmarks(
  uid: string,
  onData: (ids: string[]) => void,
): Unsubscribe {
  const path = `users/${uid}/bookmarks`;
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.id));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function toggleUserBookmarkInDb(
  uid: string,
  spot: BenchSpot,
  currentlyBookmarked: boolean,
): Promise<void> {
  const benchId = sanitizeId(spot.id);
  const path = `users/${uid}/bookmarks/${benchId}`;
  try {
    if (currentlyBookmarked) {
      await deleteDoc(doc(db, 'users', uid, 'bookmarks', benchId));
    } else {
      await setDoc(doc(db, 'users', uid, 'bookmarks', benchId), {
        benchId,
        benchName: trunc(spot.name, 120),
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, currentlyBookmarked ? OperationType.DELETE : OperationType.CREATE, path);
  }
}

export function subscribeUserNotes(
  uid: string,
  onData: (notes: BenchJournalNote[]) => void,
): Unsubscribe {
  const path = `users/${uid}/notes`;
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const notes: BenchJournalNote[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          spotId: String(data.spotId || ''),
          spotName: String(data.spotName || ''),
          bookTitle: String(data.bookTitle || ''),
          memo: String(data.memo || ''),
          visitedDate: String(data.visitedDate || ''),
        };
      });
      notes.sort((a, b) => b.visitedDate.localeCompare(a.visitedDate));
      onData(notes);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function createUserNoteInDb(
  uid: string,
  note: Omit<BenchJournalNote, 'id'>,
): Promise<void> {
  const noteId = sanitizeId(`note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const path = `users/${uid}/notes/${noteId}`;
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(note.visitedDate)
    ? note.visitedDate
    : new Date().toISOString().slice(0, 10);

  try {
    await setDoc(doc(db, 'users', uid, 'notes', noteId), {
      spotId: sanitizeId(note.spotId),
      spotName: trunc(note.spotName || '서울 독서 벤치', 120),
      bookTitle: trunc(note.bookTitle || '산문집', 120),
      memo: trunc(note.memo || '고요한 오후의 독서 기록', 600),
      visitedDate: validDate,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserNoteInDb(uid: string, noteId: string): Promise<void> {
  const cleanId = sanitizeId(noteId);
  const path = `users/${uid}/notes/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeSubmissions(
  uid: string,
  isAdminUser: boolean,
  onData: (submissions: BenchSubmission[]) => void,
): Unsubscribe {
  const path = 'submissions';
  const q = isAdminUser
    ? collection(db, path)
    : query(collection(db, path), where('submitterId', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: BenchSubmission[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          district: String(data.district || ''),
          region: (data.region as RegionKey) || 'seoul-center',
          bestTime: (data.bestTime as TimeMood) || 'afternoon',
          tagline: String(data.tagline || ''),
          transit: String(data.transit || ''),
          lat: Number(data.lat || 37.55),
          lng: Number(data.lng || 126.98),
          mapX: Number(data.mapX || 500),
          mapY: Number(data.mapY || 380),
          hasBackrest: Boolean(data.hasBackrest),
          materialType: (data.materialType as BenchMaterial) || 'timber',
          quietness: Number(data.quietness || 4),
          sunlight: Number(data.sunlight || 4),
          bookTitle: String(data.bookTitle || ''),
          bookAuthor: String(data.bookAuthor || ''),
          source: data.source === 'osm-import' ? 'osm-import' : 'community',
          osmId: String(data.osmId || ''),
          status: (data.status as BenchSubmission['status']) || 'pending',
          submitterId: String(data.submitterId || ''),
          submitterName: String(data.submitterName || ''),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export interface CreateSubmissionInput {
  name: string;
  district: string;
  region: RegionKey;
  bestTime: TimeMood;
  tagline: string;
  transit: string;
  lat: number;
  lng: number;
  mapX: number;
  mapY: number;
  hasBackrest: boolean;
  materialType: BenchMaterial;
  quietness: number;
  sunlight: number;
  bookTitle: string;
  bookAuthor: string;
  source: 'community' | 'osm-import';
  osmId?: string;
}

export async function submitBenchProposal(
  uid: string,
  submitterName: string,
  input: CreateSubmissionInput,
): Promise<void> {
  const submissionId = sanitizeId(`sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const path = `submissions/${submissionId}`;

  try {
    await setDoc(doc(db, 'submissions', submissionId), {
      name: trunc(input.name, 120),
      district: trunc(input.district, 80),
      region: input.region,
      bestTime: input.bestTime,
      tagline: trunc(input.tagline, 200),
      transit: trunc(input.transit || '인근 대중교통 도보 이용', 300),
      lat: clamp(Number(input.lat) || 37.55, 36.5, 38.3),
      lng: clamp(Number(input.lng) || 126.98, 126.3, 127.8),
      mapX: clamp(Math.round(input.mapX), 0, 1000),
      mapY: clamp(Math.round(input.mapY), 0, 760),
      hasBackrest: Boolean(input.hasBackrest),
      materialType: input.materialType,
      quietness: clamp(Math.round(input.quietness), 1, 5),
      sunlight: clamp(Math.round(input.sunlight), 1, 5),
      bookTitle: trunc(input.bookTitle || '서울의 시간을 걷다', 120),
      bookAuthor: trunc(input.bookAuthor || '권기봉', 80),
      source: input.source,
      osmId: trunc(input.osmId || '', 64),
      status: 'pending',
      submitterId: sanitizeId(uid),
      submitterName: trunc(submitterName || '독서 산책자', 80),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function approveSubmissionAndPublish(
  adminUid: string,
  submission: BenchSubmission,
  nextIndexNumber: string,
): Promise<void> {
  const benchId = sanitizeId(
    submission.osmId ? submission.osmId : `spot-${Date.now()}-${submission.id.slice(-4)}`,
  );
  const path = `benches/${benchId}`;

  try {
    const batch = writeBatch(db);
    const subRef = doc(db, 'submissions', submission.id);
    const benchRef = doc(db, 'benches', benchId);

    batch.update(subRef, {
      status: 'approved',
      updatedAt: serverTimestamp(),
    });

    batch.set(benchRef, {
      id: benchId,
      indexNumber: trunc(nextIndexNumber, 16),
      name: trunc(submission.name, 120),
      shortName: trunc(submission.name, 60),
      district: trunc(submission.district, 80),
      region: submission.region,
      regionLabel: REGION_LABELS[submission.region],
      bestTime: submission.bestTime,
      bestTimeLabel: TIME_LABELS[submission.bestTime],
      tagline: trunc(submission.tagline, 200),
      editorialEssay: trunc(
        `${submission.tagline}. 시민 제보 및 오픈맵 좌표를 기반으로 아카이브에 등재된 수도권 독서 벤치입니다.`,
        2000,
      ),
      transit: trunc(submission.transit || '인근 지하철역 및 버스 정류장 이용', 300),
      nearbyAmenities: '인근 공원 공공 화장실 및 산책로 편의시설 이용 가능',
      noiseProfile:
        submission.quietness >= 4 ? '숲·수변 중심의 차분한 환경 (약 42~45dB)' : '생활 소음이 섞인 도심 산책로 (약 48~52dB)',
      coordinatesText: `${submission.lat.toFixed(4)}° N, ${submission.lng.toFixed(4)}° E`,
      lat: clamp(submission.lat, 36.5, 38.3),
      lng: clamp(submission.lng, 126.3, 127.8),
      mapX: clamp(Math.round(submission.mapX), 0, 1000),
      mapY: clamp(Math.round(submission.mapY), 0, 760),
      hasBackrest: submission.hasBackrest,
      materialLabel: MATERIAL_LABELS[submission.materialType],
      materialType: submission.materialType,
      seatHeightCm: 43,
      seatDepthCm: submission.hasBackrest ? 46 : 55,
      backrestAngleDeg: submission.hasBackrest ? 100 : 90,
      canopyType: submission.region === 'hangang' ? 'willow' : 'zelkova',
      shadeRatioPercent: submission.bestTime === 'afternoon' ? 78 : 55,
      sightlineLabel: `${submission.district} 산책로 및 주변 수목 조망`,
      sunlight: clamp(submission.sunlight, 1, 5),
      quietness: clamp(submission.quietness, 1, 5),
      ergonomicsScore: submission.hasBackrest ? 4 : 3,
      accessScore: 4,
      bookTitle: trunc(submission.bookTitle || '산문기행', 120),
      bookAuthor: trunc(submission.bookAuthor || '김훈', 80),
      bookPublisher: '추천 아카이브',
      bookQuote: '도시의 한 구석, 제보자가 발견해 공유한 고요한 독서의 자리.',
      source: submission.source === 'osm-import' ? 'osm-imported' : 'community',
      osmId: trunc(submission.osmId || '', 64),
      authorId: sanitizeId(adminUid),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function rejectSubmission(submissionId: string): Promise<void> {
  const path = `submissions/${submissionId}`;
  try {
    await updateDoc(doc(db, 'submissions', submissionId), {
      status: 'rejected',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function importOsmCandidateDirectlyToDb(
  adminUid: string,
  candidate: OsmBenchCandidate,
  nextIndexNumber: string,
): Promise<void> {
  const benchId = sanitizeId(candidate.osmId);
  const path = `benches/${benchId}`;
  const bestTime: TimeMood = candidate.covered ? 'afternoon' : 'morning';

  try {
    await setDoc(doc(db, 'benches', benchId), {
      id: benchId,
      indexNumber: trunc(nextIndexNumber, 16),
      name: trunc(candidate.name, 120),
      shortName: trunc(candidate.name, 60),
      district: trunc(candidate.district, 80),
      region: candidate.region,
      regionLabel: REGION_LABELS[candidate.region],
      bestTime,
      bestTimeLabel: TIME_LABELS[bestTime],
      tagline: trunc(
        `OpenStreetMap(${candidate.osmId}) 실좌표 기반 수집 · ${candidate.hasBackrest ? '등받이 있음' : '등받이 없음'}`,
        200,
      ),
      editorialEssay: trunc(
        `OpenStreetMap Overpass API를 통해 수집된 실제 수도권 공공 벤치 좌표(${candidate.lat}, ${candidate.lng})입니다. 현장 태그 기준 재질은 '${candidate.materialTag}', 야간 조명은 '${candidate.lit ? '있음' : '미기재'}'으로 기록되어 있습니다.`,
        2000,
      ),
      transit: `${candidate.district} 일대 도보 및 대중교통 접근`,
      nearbyAmenities: candidate.lit ? '야간 조명 설치 구간 · 인근 공원 편의시설' : '주간 독서 권장 · 공원 산책로 인근',
      noiseProfile: 'OpenStreetMap 수집 후보 · 현장 소음 측정 대기',
      coordinatesText: `${candidate.lat.toFixed(4)}° N, ${candidate.lng.toFixed(4)}° E`,
      lat: clamp(candidate.lat, 36.5, 38.3),
      lng: clamp(candidate.lng, 126.3, 127.8),
      mapX: clamp(Math.round(candidate.mapX), 0, 1000),
      mapY: clamp(Math.round(candidate.mapY), 0, 760),
      hasBackrest: candidate.hasBackrest,
      materialLabel: MATERIAL_LABELS[candidate.materialType],
      materialType: candidate.materialType,
      seatHeightCm: 43,
      seatDepthCm: 46,
      backrestAngleDeg: candidate.hasBackrest ? 100 : 90,
      canopyType: candidate.region === 'hangang' ? 'willow' : 'pine',
      shadeRatioPercent: candidate.covered ? 85 : 60,
      sightlineLabel: `${candidate.district} 오픈맵 등록 벤치 위치`,
      sunlight: 4,
      quietness: 4,
      ergonomicsScore: candidate.hasBackrest ? 4 : 3,
      accessScore: 4,
      bookTitle: '서울의 시간을 걷다',
      bookAuthor: '권기봉',
      bookPublisher: '알마',
      bookQuote: '지도 위 작은 점 하나가 누군가에게는 한 권의 책을 끝까지 읽어내는 자리가 된다.',
      source: 'osm-imported',
      osmId: trunc(candidate.osmId, 64),
      authorId: sanitizeId(adminUid),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedEditorialBenchesToDb(
  adminUid: string,
  editorialSpots: BenchSpot[],
): Promise<void> {
  const path = 'benches';
  try {
    const batch = writeBatch(db);
    for (const spot of editorialSpots) {
      const benchId = sanitizeId(spot.id);
      const ref = doc(db, 'benches', benchId);
      const coordMatch = spot.coordinatesText.match(/([\d.]+)°\s*N,\s*([\d.]+)°\s*E/);
      const lat = coordMatch ? Number(coordMatch[1]) : 37.55;
      const lng = coordMatch ? Number(coordMatch[2]) : 126.98;

      const payload: Record<string, unknown> = {
        id: benchId,
        indexNumber: trunc(spot.indexNumber, 16),
        name: trunc(spot.name, 120),
        shortName: trunc(spot.shortName, 60),
        district: trunc(spot.district, 80),
        region: spot.region,
        regionLabel: trunc(spot.regionLabel, 30),
        bestTime: spot.bestTime,
        bestTimeLabel: trunc(spot.bestTimeLabel, 40),
        tagline: trunc(spot.tagline, 200),
        editorialEssay: trunc(spot.editorialEssay, 2000),
        transit: trunc(spot.transit, 300),
        nearbyAmenities: trunc(spot.nearbyAmenities, 300),
        noiseProfile: trunc(spot.noiseProfile, 200),
        coordinatesText: trunc(spot.coordinatesText, 60),
        lat: clamp(lat, 36.5, 38.3),
        lng: clamp(lng, 126.3, 127.8),
        mapX: clamp(Math.round(spot.mapX), 0, 1000),
        mapY: clamp(Math.round(spot.mapY), 0, 760),
        hasBackrest: Boolean(spot.ergonomics.hasBackrest),
        materialLabel: trunc(spot.ergonomics.materialLabel, 120),
        materialType: spot.ergonomics.materialType,
        seatHeightCm: clamp(spot.ergonomics.seatHeightCm, 20, 70),
        seatDepthCm: clamp(spot.ergonomics.seatDepthCm, 25, 120),
        backrestAngleDeg: clamp(spot.ergonomics.backrestAngleDeg ?? 90, 85, 135),
        canopyType: spot.ergonomics.canopyType,
        shadeRatioPercent: clamp(spot.ergonomics.shadeRatioPercent, 0, 100),
        sightlineLabel: trunc(spot.ergonomics.sightlineLabel, 160),
        sunlight: clamp(spot.metrics.sunlight, 1, 5),
        quietness: clamp(spot.metrics.quietness, 1, 5),
        ergonomicsScore: clamp(spot.metrics.ergonomics, 1, 5),
        accessScore: clamp(spot.metrics.access, 1, 5),
        bookTitle: trunc(spot.bookPairing.title, 120),
        bookAuthor: trunc(spot.bookPairing.author, 80),
        bookPublisher: trunc(spot.bookPairing.publisher, 80),
        bookQuote: trunc(spot.bookPairing.quote, 400),
        source: 'editorial',
        authorId: sanitizeId(adminUid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (spot.imagePath) payload.imagePath = trunc(spot.imagePath, 300);
      if (spot.imageCaption) payload.imageCaption = trunc(spot.imageCaption, 200);

      batch.set(ref, payload);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
