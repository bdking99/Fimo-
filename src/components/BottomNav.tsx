import {Home, MessageCircle, Radio, Sparkles} from 'lucide-react';
import {useFimo} from '../contexts/FimoContext';
import {FIMO_UI_COPY} from '../data/fimoData';

export function BottomNav() {
  const {
    currentPage,
    navigateTo,
    totalUnreadChats,
    myProfile,
    userPrivate,
    activeRoom,
    minimizedRoomId,
    setCurrentPage,
  } = useFimo();

  // Hide bottom nav inside full-screen party room, settings, wallet, shop, svip, kyc, admin
  if (
    currentPage === 'partyRoom' ||
    currentPage === 'settings' ||
    currentPage === 'wallet' ||
    currentPage === 'shop' ||
    currentPage === 'svip' ||
    currentPage === 'kyc' ||
    currentPage === 'admin'
  ) {
    return null;
  }

  const copy = FIMO_UI_COPY[userPrivate.language || 'en'];
  const isLight = userPrivate.theme === 'light';

  return (
    <>
      {activeRoom && minimizedRoomId === activeRoom.roomId && (
        <button
          type="button"
          onClick={() => setCurrentPage('partyRoom')}
          className="fixed bottom-[82px] right-3 z-[490] flex items-center gap-2 rounded-full border border-[#38a5ff]/60 bg-[#0b2a5c]/95 px-3.5 py-2 text-xs font-bold text-white shadow-xl backdrop-blur-md animate-pulse"
        >
          <Radio className="w-4 h-4 text-[#22e879]" />
          <span className="max-w-[130px] truncate">{activeRoom.name}</span>
        </button>
      )}

      <nav
        aria-label="Main navigation"
        className={`fixed bottom-0 left-0 right-0 z-[500] h-[68px] border-t px-2 flex items-center justify-around ${
          isLight
            ? 'bg-white/95 border-slate-200 text-slate-600'
            : 'bg-[#08275d]/95 border-[#164b91] text-[#b8cce8]'
        } backdrop-blur-md`}
      >
        <button
          type="button"
          aria-label={copy.nav.home}
          onClick={() => navigateTo('home')}
          className={`flex flex-col items-center justify-center min-w-[56px] py-1 transition ${
            currentPage === 'home' ? 'text-[#38a5ff] font-bold' : ''
          }`}
        >
          <span
            className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
              currentPage === 'home' ? 'bg-[#1685f8] text-white shadow-md' : ''
            }`}
          >
            <Home className="w-5 h-5" />
          </span>
          <span className="text-[10px] mt-0.5">{copy.nav.home}</span>
        </button>

        <button
          type="button"
          aria-label={copy.nav.reels}
          onClick={() => navigateTo('reels')}
          className={`flex flex-col items-center justify-center min-w-[56px] py-1 transition ${
            currentPage === 'reels' ? 'text-[#38a5ff] font-bold' : ''
          }`}
        >
          <span
            className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
              currentPage === 'reels' ? 'bg-[#1685f8] text-white shadow-md' : ''
            }`}
          >
            <Sparkles className="w-5 h-5" />
          </span>
          <span className="text-[10px] mt-0.5">{copy.nav.reels}</span>
        </button>

        <button
          type="button"
          aria-label={copy.nav.chat}
          onClick={() => navigateTo('chat')}
          className={`relative flex flex-col items-center justify-center min-w-[56px] py-1 transition ${
            currentPage === 'chat' ? 'text-[#38a5ff] font-bold' : ''
          }`}
        >
          <span
            className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
              currentPage === 'chat' ? 'bg-[#1685f8] text-white shadow-md' : ''
            }`}
          >
            <MessageCircle className="w-5 h-5" />
          </span>
          {totalUnreadChats > 0 && (
            <span className="absolute top-0.5 right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ef4444] text-white text-[10px] font-bold flex items-center justify-center">
              {totalUnreadChats}
            </span>
          )}
          <span className="text-[10px] mt-0.5">{copy.nav.chat}</span>
        </button>

        <button
          type="button"
          aria-label={copy.nav.me}
          onClick={() => navigateTo('me')}
          className={`flex flex-col items-center justify-center min-w-[56px] py-1 transition ${
            currentPage === 'me' ? 'text-[#38a5ff] font-bold' : ''
          }`}
        >
          <span
            className={`w-9 h-9 rounded-full overflow-hidden flex items-center justify-center border-2 ${
              currentPage === 'me'
                ? 'border-[#38a5ff] bg-[#1685f8] text-white shadow-md'
                : 'border-transparent bg-[#154280] text-white'
            }`}
          >
            {myProfile.avatarUrl ? (
              <img
                src={myProfile.avatarUrl}
                alt={myProfile.displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm font-bold">
                {(myProfile.displayName || 'F').charAt(0).toUpperCase()}
              </span>
            )}
          </span>
          <span className="text-[10px] mt-0.5">{copy.nav.me}</span>
        </button>
      </nav>
    </>
  );
}
