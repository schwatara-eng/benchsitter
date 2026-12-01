export type RegionKey = 'seoul-center' | 'hangang' | 'forest-trail' | 'gyeonggi';

export type TimeMood = 'morning' | 'afternoon' | 'sunset';

export type BenchMaterial = 'timber' | 'stone' | 'teak-concrete' | 'deck';

export type BenchSource = 'editorial' | 'osm-imported' | 'community';

export interface BenchMetrics {
  sunlight: number; // 1-5 채광 쾌적도
  quietness: number; // 1-5 정적 수준
  ergonomics: number; // 1-5 좌석 안락함
  access: number; // 1-5 대중교통·편의성
}

export interface BenchErgonomicsSpec {
  materialLabel: string;
  materialType: BenchMaterial;
  seatHeightCm: number;
  seatDepthCm: number;
  hasBackrest: boolean;
  backrestAngleDeg?: number;
  canopyType: 'zelkova' | 'pine' | 'willow' | 'pergola' | 'open-sky' | 'cherry' | 'reed';
  shadeRatioPercent: number;
  sightlineLabel: string;
}

export interface BookPairing {
  title: string;
  author: string;
  publisher: string;
  quote: string;
}

export interface BenchSpot {
  id: string;
  indexNumber: string;
  name: string;
  shortName: string;
  district: string;
  region: RegionKey;
  regionLabel: string;
  bestTime: TimeMood;
  bestTimeLabel: string;
  tagline: string;
  editorialEssay: string;
  transit: string;
  nearbyAmenities: string;
  noiseProfile: string;
  coordinatesText: string;
  lat?: number;
  lng?: number;
  mapX: number; // 0-1000 SVG coordinate
  mapY: number; // 0-760 SVG coordinate
  imagePath?: string;
  imageCaption?: string;
  source?: BenchSource;
  osmId?: string;
  ergonomics: BenchErgonomicsSpec;
  metrics: BenchMetrics;
  bookPairing: BookPairing;
}

export interface StoryChapter {
  id: string;
  number: string;
  kicker: string;
  title: string;
  lead: string;
  paragraphs: string[];
  pullQuote: string;
  focusSpotIds: string[];
  camera: {
    x: number;
    y: number;
    zoom: number;
  };
}

export interface BenchJournalNote {
  id: string;
  spotId: string;
  spotName?: string;
  bookTitle: string;
  memo: string;
  visitedDate: string;
}

export interface OsmBenchCandidate {
  osmId: string;
  name: string;
  district: string;
  region: RegionKey;
  lat: number;
  lng: number;
  mapX: number;
  mapY: number;
  hasBackrest: boolean;
  materialType: BenchMaterial;
  materialTag: string;
  seats: string;
  lit: boolean;
  covered: boolean;
}

export interface BenchSubmission {
  id: string;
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
  osmId: string;
  status: 'pending' | 'approved' | 'rejected';
  submitterId: string;
  submitterName: string;
}
