import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

interface OsmZoneConfig {
  label: string;
  district: string;
  region: 'seoul-center' | 'hangang' | 'forest-trail' | 'gyeonggi';
  bbox: [number, number, number, number]; // [south, west, north, east]
}

const OSM_ZONES: Record<string, OsmZoneConfig> = {
  namsan: {
    label: '남산 공원 · 소월로 일대',
    district: '서울 중구·용산구',
    region: 'seoul-center',
    bbox: [37.543, 126.976, 37.558, 127.002],
  },
  'seochon-jeongdong': {
    label: '서촌 · 정동 · 경복궁 일대',
    district: '서울 종로구·중구',
    region: 'seoul-center',
    bbox: [37.562, 126.960, 37.586, 126.985],
  },
  'hangang-yeouido': {
    label: '선유도 · 여의도 · 노들섬 한강변',
    district: '서울 영등포구·용산구',
    region: 'hangang',
    bbox: [37.512, 126.895, 37.548, 126.965],
  },
  'seoul-forest': {
    label: '서울숲 · 뚝섬 한강변',
    district: '서울 성동구 성수동',
    region: 'forest-trail',
    bbox: [37.536, 127.028, 37.552, 127.052],
  },
  yangjaecheon: {
    label: '양재천 · 도곡·개포 수변',
    district: '서울 서초구·강남구',
    region: 'hangang',
    bbox: [37.474, 127.032, 37.496, 127.072],
  },
  'suwon-hwaseong': {
    label: '수원 화성 · 방화수류정 일대',
    district: '경기 수원시 팔달구',
    region: 'gyeonggi',
    bbox: [37.274, 127.005, 37.296, 127.030],
  },
  'bundang-yuldong': {
    label: '분당 율동공원 · 중앙공원',
    district: '경기 성남시 분당구',
    region: 'gyeonggi',
    bbox: [37.368, 127.118, 37.388, 127.160],
  },
  'paju-bookcity': {
    label: '파주 출판도시 · 샛강 일대',
    district: '경기 파주시 문발동',
    region: 'gyeonggi',
    bbox: [37.698, 126.678, 37.720, 126.700],
  },
  'gwacheon-park': {
    label: '과천 서울대공원 · 호숫가',
    district: '경기 과천시 막계동',
    region: 'forest-trail',
    bbox: [37.422, 127.005, 37.442, 127.032],
  },
};

function projectToSvgMap(lat: number, lng: number): { mapX: number; mapY: number } {
  const rawX = Math.round(480 + (lng - 126.978) * 1350);
  const rawY = Math.round(350 + (37.558 - lat) * 1320);
  return {
    mapX: Math.max(40, Math.min(960, rawX)),
    mapY: Math.max(40, Math.min(720, rawY)),
  };
}

function mapOsmMaterial(material?: string): 'timber' | 'stone' | 'teak-concrete' | 'deck' {
  if (!material) return 'timber';
  const m = material.toLowerCase();
  if (m.includes('stone') || m.includes('granite') || m.includes('concrete')) return 'stone';
  if (m.includes('metal') || m.includes('steel')) return 'teak-concrete';
  return 'timber';
}

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OsmBenchCandidate {
  osmId: string;
  name: string;
  district: string;
  region: 'seoul-center' | 'hangang' | 'forest-trail' | 'gyeonggi';
  lat: number;
  lng: number;
  mapX: number;
  mapY: number;
  hasBackrest: boolean;
  materialType: 'timber' | 'stone' | 'teak-concrete' | 'deck';
  materialTag: string;
  seats: string;
  lit: boolean;
  covered: boolean;
}

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

async function fetchOverpassBenches(zoneKey: string): Promise<{
  zoneLabel: string;
  candidates: OsmBenchCandidate[];
}> {
  const zone = OSM_ZONES[zoneKey];
  if (!zone) {
    throw new Error('지원되지 않는 권역 코드입니다.');
  }

  const [south, west, north, east] = zone.bbox;
  const overpassQuery = `[out:json][timeout:15];
(
  node["amenity"="bench"](${south},${west},${north},${east});
  way["amenity"="bench"](${south},${west},${north},${east});
);
out center 40;`;

  let lastError: unknown = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 14000);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'User-Agent': 'SeoulReadingBenchAtlas/1.0',
        },
        body: `data=${encodeURIComponent(overpassQuery)}`,
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!response.ok) {
        lastError = new Error(`Overpass HTTP ${response.status}`);
        continue;
      }

      const payload = (await response.json()) as { elements?: OverpassElement[] };
      const elements = Array.isArray(payload.elements) ? payload.elements : [];

      const candidates: OsmBenchCandidate[] = [];
      for (let i = 0; i < elements.length; i += 1) {
        const el = elements[i];
        const lat = el.lat ?? el.center?.lat;
        const lng = el.lon ?? el.center?.lon;
        if (typeof lat !== 'number' || typeof lng !== 'number') continue;

        const tags = el.tags ?? {};
        const { mapX, mapY } = projectToSvgMap(lat, lng);
        const rawName = tags.name || tags['name:ko'] || `${zone.label} 벤치 #${String(i + 1).padStart(2, '0')}`;
        const backrestTag = (tags.backrest || '').toLowerCase();
        const hasBackrest = backrestTag !== 'no' && backrestTag !== 'false';

        candidates.push({
          osmId: `osm-${el.type}-${el.id}`,
          name: rawName.slice(0, 100),
          district: zone.district,
          region: zone.region,
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          mapX,
          mapY,
          hasBackrest,
          materialType: mapOsmMaterial(tags.material),
          materialTag: tags.material || 'unspecified',
          seats: tags.seats || '미기재',
          lit: tags.lit === 'yes',
          covered: tags.covered === 'yes',
        });
      }

      return {
        zoneLabel: zone.label,
        candidates,
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('OpenStreetMap Overpass 서버 응답을 가져오지 못했습니다.');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/osm-zones', (_req, res) => {
    const zones = Object.entries(OSM_ZONES).map(([key, cfg]) => ({
      key,
      label: cfg.label,
      district: cfg.district,
      region: cfg.region,
    }));
    res.json({ zones });
  });

  app.get('/api/osm-benches', async (req, res) => {
    const rawZone = typeof req.query.zone === 'string' ? req.query.zone : 'namsan';
    if (!Object.prototype.hasOwnProperty.call(OSM_ZONES, rawZone)) {
      res.status(400).json({ error: '유효한 수도권 권역 키가 아닙니다.' });
      return;
    }

    try {
      const result = await fetchOverpassBenches(rawZone);
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'OSM 수집 중 오류가 발생했습니다.';
      res.status(502).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
