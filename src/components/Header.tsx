import type { User } from 'firebase/auth';
import { LogIn, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  savedCount: number;
  user: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onJumpToSection: (sectionId: string) => void;
}

export function Header({ savedCount, user, onSignIn, onSignOut, onJumpToSection }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (sectionId: string) => {
    setMobileOpen(false);
    onJumpToSection(sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F7F6F2]/95 backdrop-blur-sm border-b border-[#DEDAD0]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#prologue"
          onClick={(e) => {
            e.preventDefault();
            handleNav('prologue');
          }}
          className="font-serif text-base sm:text-lg font-bold tracking-tight text-[#1A1D1A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4332]"
        >
          앉아서 읽는 서울·수도권
        </a>

        {/* Zone 2: 4 Single-line Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A6058]" aria-label="주요 섹션">
          <a
            href="#story-map"
            onClick={(e) => {
              e.preventDefault();
              handleNav('story-map');
            }}
            className="hover:text-[#1A1D1A] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4332]"
          >
            스토리 지도
          </a>
          <a
            href="#archive-explorer"
            onClick={(e) => {
              e.preventDefault();
              handleNav('archive-explorer');
            }}
            className="hover:text-[#1A1D1A] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4332]"
          >
            벤치 아카이브
          </a>
          <a
            href="#data-pipeline"
            onClick={(e) => {
              e.preventDefault();
              handleNav('data-pipeline');
            }}
            className="hover:text-[#1A1D1A] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4332]"
          >
            수집·제보
          </a>
          <a
            href="#reading-journal"
            onClick={(e) => {
              e.preventDefault();
              handleNav('reading-journal');
            }}
            className="hover:text-[#1A1D1A] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4332]"
          >
            독서 기록 ({savedCount})
          </a>
        </nav>

        {/* Zone 3: 1 Primary Auth/Action + Mobile Menu Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={user.email || ''}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#DEDAD0] bg-white text-[#1A1D1A] hover:bg-[#EAE6DC] transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[180px]"
            >
              <span className="truncate">{user.displayName || user.email}</span>
              <LogOut className="w-3.5 h-3.5 shrink-0 text-[#5A6058]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#1B4332] text-[#F7F6F2] hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Google 로그인</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#1A1D1A] hover:bg-[#EAE6DC] transition-colors cursor-pointer"
            aria-label={mobileOpen ? '메뉴 닫기' : '메뉴 열기'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#DEDAD0] bg-[#F7F6F2] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleNav('story-map')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#1A1D1A] border-b border-[#DEDAD0]/60"
          >
            스토리 지도
          </button>
          <button
            type="button"
            onClick={() => handleNav('archive-explorer')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#1A1D1A] border-b border-[#DEDAD0]/60"
          >
            벤치 아카이브
          </button>
          <button
            type="button"
            onClick={() => handleNav('data-pipeline')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#1A1D1A] border-b border-[#DEDAD0]/60"
          >
            수집·제보
          </button>
          <button
            type="button"
            onClick={() => handleNav('reading-journal')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#1A1D1A] border-b border-[#DEDAD0]/60"
          >
            내 독서 기록 ({savedCount})
          </button>
          <div className="pt-2">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut();
                }}
                className="w-full py-2.5 text-xs font-medium border border-[#DEDAD0] bg-white text-[#1A1D1A]"
              >
                로그아웃 ({user.displayName || user.email})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignIn();
                }}
                className="w-full py-2.5 text-xs font-medium bg-[#1B4332] text-[#F7F6F2]"
              >
                Google 로그인
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
