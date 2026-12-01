import { APIProvider } from '@vis.gl/react-google-maps';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { useEffect, useMemo, useState } from 'react';
import { DataPipelineSection } from './components/DataPipelineSection';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MyReadingJournal } from './components/MyReadingJournal';
import { ScrollytellingSection } from './components/ScrollytellingSection';
import { SpotDetailModal } from './components/SpotDetailModal';
import { SpotExplorerSection } from './components/SpotExplorerSection';
import { BENCH_SPOTS } from './data/benches';
import { ADMIN_EMAIL, auth, googleProvider } from './firebase';
import {
  createUserNoteInDb,
  deleteUserNoteInDb,
  subscribePublishedBenches,
  subscribeSubmissions,
  subscribeUserBookmarks,
  subscribeUserNotes,
  toggleUserBookmarkInDb,
} from './services/benchService';
import type { BenchJournalNote, BenchSpot, BenchSubmission } from './types/bench';

const LOCAL_BOOKMARKS_KEY = 'seoul-reading-bench-bookmarks-v1';
const LOCAL_NOTES_KEY = 'seoul-reading-bench-notes-v1';
const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const [dbBenches, setDbBenches] = useState<BenchSpot[]>([]);
  const [submissions, setSubmissions] = useState<BenchSubmission[]>([]);

  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(BENCH_SPOTS[0].id);
  const [detailSpot, setDetailSpot] = useState<BenchSpot | null>(null);

  const [localBookmarks, setLocalBookmarks] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_BOOKMARKS_KEY);
      return raw ? (JSON.parse(raw) as string[]) : ['namsan-sowol', 'seonyudo-time-garden'];
    } catch {
      return ['namsan-sowol', 'seonyudo-time-garden'];
    }
  });
  const [dbBookmarks, setDbBookmarks] = useState<string[]>([]);

  const [localNotes, setLocalNotes] = useState<BenchJournalNote[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_NOTES_KEY);
      return raw ? (JSON.parse(raw) as BenchJournalNote[]) : [];
    } catch {
      return [];
    }
  });
  const [dbNotes, setDbNotes] = useState<BenchJournalNote[]>([]);

  const isAdmin = Boolean(user?.email && user.email === ADMIN_EMAIL && user.emailVerified);

  useEffect(() => {
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Merge Firestore /benches with initial 12 editorial spots
  const allSpots = useMemo(() => {
    const merged = new window.Map<string, BenchSpot>();
    for (const spot of BENCH_SPOTS) {
      merged.set(spot.id, spot);
    }
    for (const dbSpot of dbBenches) {
      merged.set(dbSpot.id, dbSpot);
    }
    return Array.from(merged.values()).sort((a, b) =>
      a.indexNumber.localeCompare(b.indexNumber, 'ko', { numeric: true }),
    );
  }, [dbBenches]);

  const activeBookmarks = user ? dbBookmarks : localBookmarks;
  const activeNotes = user ? dbNotes : localNotes;

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsubAuth();
  }, []);

  // Public published benches stream
  useEffect(() => {
    const unsubBenches = subscribePublishedBenches(setDbBenches);
    return () => unsubBenches();
  }, []);

  // User-scoped Firestore listeners (only active when authReady && user)
  useEffect(() => {
    if (!authReady || !user) {
      setDbBookmarks([]);
      setDbNotes([]);
      setSubmissions([]);
      return;
    }

    const unsubBookmarks = subscribeUserBookmarks(user.uid, setDbBookmarks);
    const unsubNotes = subscribeUserNotes(user.uid, setDbNotes);
    const unsubSubs = subscribeSubmissions(user.uid, isAdmin, setSubmissions);

    return () => {
      unsubBookmarks();
      unsubNotes();
      unsubSubs();
    };
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(LOCAL_BOOKMARKS_KEY, JSON.stringify(localBookmarks));
      } catch {
        // Ignore
      }
    }
  }, [localBookmarks, user]);

  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(localNotes));
      } catch {
        // Ignore
      }
    }
  }, [localNotes, user]);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google sign-in cancelled or failed:', err);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleJumpToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectSpot = (spot: BenchSpot) => {
    setSelectedSpotId(spot.id);
  };

  const handleOpenDetail = (spot: BenchSpot) => {
    setSelectedSpotId(spot.id);
    setDetailSpot(spot);
  };

  const handleToggleBookmark = async (spotId: string) => {
    const spot = allSpots.find((s) => s.id === spotId);
    if (!spot) return;

    if (user) {
      const currentlySaved = dbBookmarks.includes(spotId);
      await toggleUserBookmarkInDb(user.uid, spot, currentlySaved);
    } else {
      setLocalBookmarks((prev) =>
        prev.includes(spotId) ? prev.filter((id) => id !== spotId) : [...prev, spotId],
      );
    }
  };

  const handleAddNote = async (noteInput: Omit<BenchJournalNote, 'id'>) => {
    const spot = allSpots.find((s) => s.id === noteInput.spotId);
    if (user) {
      await createUserNoteInDb(user.uid, {
        ...noteInput,
        spotName: spot?.name || noteInput.spotName,
      });
    } else {
      const newNote: BenchJournalNote = {
        ...noteInput,
        spotName: spot?.name,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      };
      setLocalNotes((prev) => [newNote, ...prev]);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (user) {
      await deleteUserNoteInDb(user.uid, noteId);
    } else {
      setLocalNotes((prev) => prev.filter((n) => n.id !== noteId));
    }
  };

  const content = (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#1A1D1A]">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Header
        savedCount={activeBookmarks.length}
        user={user}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onJumpToSection={handleJumpToSection}
      />

      <main className="flex-1">
        <HeroSection
          onStartStory={() => handleJumpToSection('story-map')}
          onExploreMap={() => handleJumpToSection('archive-explorer')}
        />

        <ScrollytellingSection
          selectedSpotId={selectedSpotId}
          bookmarkedIds={activeBookmarks}
          onSelectSpot={handleSelectSpot}
          onOpenDetail={handleOpenDetail}
          onToggleBookmark={handleToggleBookmark}
        />

        <SpotExplorerSection
          spots={allSpots}
          selectedSpotId={selectedSpotId}
          bookmarkedIds={activeBookmarks}
          onSelectSpot={handleSelectSpot}
          onOpenDetail={handleOpenDetail}
          onToggleBookmark={handleToggleBookmark}
        />

        <DataPipelineSection
          user={user}
          isAdmin={isAdmin}
          publishedSpots={allSpots}
          dbBenchCount={dbBenches.length}
          submissions={submissions}
          onSignIn={handleSignIn}
          onSelectSpot={(spot) => {
            setSelectedSpotId(spot.id);
            handleJumpToSection('archive-explorer');
          }}
        />

        <MyReadingJournal
          spots={allSpots}
          bookmarkedIds={activeBookmarks}
          notes={activeNotes}
          onOpenDetail={handleOpenDetail}
          onToggleBookmark={handleToggleBookmark}
          onDeleteNote={handleDeleteNote}
        />
      </main>

      <footer className="bg-[#EFECE3] border-t border-[#DEDAD0] py-10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#5A6058]">
          <div>
            <p className="font-serif font-semibold text-sm text-[#1A1D1A]">
              앉아서 읽는 서울·수도권 — 공공 벤치 독서 지도
            </p>
            <p className="mt-1">
              OpenStreetMap Overpass 실좌표 수집 · Google Maps 위성·지형 전환 · Firestore 클라우드 아카이브
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => handleJumpToSection('prologue')}
              className="hover:text-[#1A1D1A] transition-colors cursor-pointer"
            >
              맨 위로
            </button>
            <span aria-hidden="true">·</span>
            <span>© 2026 Seoul Public Bench Atlas</span>
          </div>
        </div>
      </footer>

      <SpotDetailModal
        spot={detailSpot}
        allSpots={allSpots}
        isBookmarked={detailSpot ? activeBookmarks.includes(detailSpot.id) : false}
        notes={activeNotes}
        onClose={() => setDetailSpot(null)}
        onNavigateSpot={handleOpenDetail}
        onToggleBookmark={handleToggleBookmark}
        onAddNote={handleAddNote}
        onDeleteNote={handleDeleteNote}
      />
    </div>
  );

  if (!MAPS_API_KEY) {
    return content;
  }

  return (
    <APIProvider
      apiKey={MAPS_API_KEY}
      libraries={['marker']}
      language="ko"
      region="KR"
    >
      {content}
    </APIProvider>
  );
}
