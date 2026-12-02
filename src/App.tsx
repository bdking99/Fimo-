import {AdminPanel} from './components/AdminPanel';
import {AuthGate} from './components/AuthGate';
import {BottomNav} from './components/BottomNav';
import {ChatSection} from './components/ChatSection';
import {ErrorBoundary} from './components/ErrorBoundary';
import {HomeSection} from './components/HomeSection';
import {KycPage} from './components/KycPage';
import {MeSection} from './components/MeSection';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PartyRoomScreen} from './components/PartyRoomScreen';
import {ReelsSection} from './components/ReelsSection';
import {SettingsSection} from './components/SettingsSection';
import {ShopSection} from './components/ShopSection';
import {SvipSection} from './components/SvipSection';
import {UserProfileModal} from './components/UserProfileModal';
import {WalletSection} from './components/WalletSection';
import {FimoProvider, useFimo} from './contexts/FimoContext';
import {FIMO_UI_COPY} from './data/fimoData';

function FimoShell() {
  const {
    authReady,
    isLoggedIn,
    currentPage,
    userPrivate,
    toasts,
    activeRoom,
    isGlobalPower,
    canAccessAdminPanel,
    appConfig,
    logout,
    signInWithGoogle,
  } = useFimo();
  const copy = FIMO_UI_COPY[userPrivate.language || 'en'];
  const isLight = userPrivate.theme === 'light';

  return (
    <div
      data-fimo-theme={isLight ? 'light' : 'dark'}
      className={`min-h-screen w-full transition-colors ${
        isLight ? 'bg-[#f1f5fb] text-slate-900' : 'bg-[#04142c] text-[#eef6ff]'
      }`}
    >
      <OfflineIndicator label={copy.offlineText} />

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[25000] flex flex-col gap-2 w-[92%] max-w-sm pointer-events-none"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`rounded-xl px-4 py-2.5 text-xs font-bold shadow-2xl border backdrop-blur-md text-center ${
                t.tone === 'error'
                  ? 'bg-red-950/95 border-red-400/50 text-red-100'
                  : t.tone === 'success'
                    ? 'bg-emerald-950/95 border-emerald-400/50 text-emerald-100'
                    : 'bg-[#0a2752]/95 border-[#38a5ff]/50 text-white'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}

      {!authReady ? (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#04142c] text-white gap-3">
          <img
            src="/fimo-logo.png"
            alt="Fimo"
            className="w-16 h-16 rounded-full shadow-lg animate-pulse"
          />
          <p className="text-sm font-bold tracking-wide text-[#9cc0eb]">Loading Fimo...</p>
        </div>
      ) : !isLoggedIn ? (
        <AuthGate />
      ) : userPrivate.isSuspended && !isGlobalPower ? (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#04142c] text-white p-6">
          <div className="w-full max-w-sm rounded-3xl border border-red-400/35 bg-[#0a234c] p-6 text-center space-y-4">
            <h2 className="text-xl font-extrabold text-red-300">Account Suspended</h2>
            <p className="text-xs text-[#cde1fa] leading-relaxed">
              আপনার Fimo অ্যাকাউন্টটি সাময়িকভাবে স্থগিত করা হয়েছে। সহায়তার জন্য WhatsApp:{' '}
              {appConfig.whatsappNumber} নম্বরে যোগাযোগ করুন।
            </p>
            <button
              type="button"
              onClick={() => void logout()}
              className="w-full py-2.5 rounded-xl bg-red-600 font-bold text-sm"
            >
              Log Out
            </button>
          </div>
        </div>
      ) : appConfig.maintenanceMode && !isGlobalPower ? (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#04142c] text-white p-6">
          <div className="w-full max-w-sm rounded-3xl border border-amber-400/35 bg-[#0a234c] p-6 text-center space-y-4">
            <img src="/fimo-logo.png" alt="Fimo" className="w-14 h-14 mx-auto rounded-full" />
            <h2 className="text-xl font-extrabold text-amber-300">Fimo Maintenance Mode</h2>
            <p className="text-xs text-[#cde1fa] leading-relaxed">
              অ্যাপটির মান উন্নয়নের কাজ চলছে। কিছুক্ষণ পর আবার চেষ্টা করুন।
            </p>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="w-full py-2.5 rounded-xl bg-[#1685f8] font-bold text-xs"
            >
              Admin Google Sign-In
            </button>
          </div>
        </div>
      ) : (
        <>
          <main>
            {currentPage === 'home' && <HomeSection />}
            {currentPage === 'reels' && <ReelsSection />}
            {currentPage === 'chat' && <ChatSection />}
            {currentPage === 'me' && <MeSection />}
            {currentPage === 'settings' && <SettingsSection />}
            {currentPage === 'wallet' && <WalletSection />}
            {currentPage === 'shop' && <ShopSection />}
            {currentPage === 'svip' && <SvipSection />}
            {currentPage === 'kyc' && <KycPage />}
            {currentPage === 'admin' && (canAccessAdminPanel ? <AdminPanel /> : <HomeSection />)}
            {currentPage === 'partyRoom' && activeRoom && <PartyRoomScreen />}
            {currentPage === 'partyRoom' && !activeRoom && <HomeSection />}
          </main>
          <BottomNav />
          <UserProfileModal />
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FimoProvider>
        <FimoShell />
      </FimoProvider>
    </ErrorBoundary>
  );
}
