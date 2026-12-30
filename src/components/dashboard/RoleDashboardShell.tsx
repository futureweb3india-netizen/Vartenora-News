import React, { useState } from 'react';
import {
  ChevronRight,
  CreditCard,
  Home,
  LogOut,
  Menu,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import { UserProfile } from '../../types/user';
import { ROLE_PANEL_CONFIGS } from '../../config/rolePermissions';
import { useAuth } from '../../hooks/useAuth';
import { VartenoraLogo } from '../common/VartenoraLogo';
import { PressIdCardModal, ROLE_CARD_THEMES } from './PressIdCard';

export interface DashboardNavItem {
  id: string;
  label: string;
  labelSub?: string;
  icon: React.FC<{ className?: string }>;
  count?: number;
}

interface RoleDashboardShellProps {
  panelRole: UserProfile['role'];
  profile: UserProfile | null;
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  navItems: DashboardNavItem[];
  onBack: () => void;
  onNavigate?: (view: string, payload?: any) => void;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export const RoleDashboardShell: React.FC<RoleDashboardShellProps> = ({
  panelRole,
  profile,
  activeTab,
  onSelectTab,
  navItems,
  onBack,
  onNavigate,
  headerActions,
  children,
}) => {
  const { currentUser, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pressCardOpen, setPressCardOpen] = useState(false);

  const config = ROLE_PANEL_CONFIGS[panelRole];
  const cardTheme = ROLE_CARD_THEMES[panelRole] || ROLE_CARD_THEMES.reporter;
  const effectiveProfile: Partial<UserProfile> = {
    ...(profile || {}),
    role: profile?.role || panelRole,
    name: profile?.name || currentUser?.displayName || cardTheme.defaultName,
    email: profile?.email || currentUser?.email || '',
    photoURL: profile?.photoURL || cardTheme.defaultPortrait,
  };
  const displayName = profile?.name || currentUser?.displayName || config.panelTitleEn;
  const displayEmail = profile?.email || currentUser?.email || 'Not signed in';
  const sidebarAvatarSrc = profile?.photoURL || cardTheme.defaultPortrait;

  const activeNav = navItems.find((item) => item.id === activeTab);

  const handleTabClick = (id: string) => {
    onSelectTab(id);
    setMobileMenuOpen(false);
  };

  const handleSignOut = async () => {
    try {
      onBack();
      await logout();
    } catch {
      onBack();
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white text-slate-900">
      {/* Brand + Home */}
      <div className={`px-5 pt-5 pb-4 border-b border-slate-200 ${config.theme.headerRule} border-t-2 lg:border-t-0`}>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="text-left cursor-pointer hover:opacity-80 transition-opacity min-w-0"
            title="मुख्य पृष्ठ पर जाएं"
          >
            <VartenoraLogo variant="compact" size="sm" showTagline={false} />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close panel menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 pt-3 border-t border-slate-100">
          <p className={`text-xs font-bold ${config.theme.accentText}`}>
            {config.panelTitleEn}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {config.levelCode} · {config.panelTitleHi}
          </p>
        </div>
      </div>

      {/* Signed-in Account Snapshot (Right inside panel!) */}
      <div className="px-5 py-4 border-b border-slate-100 space-y-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={sidebarAvatarSrc}
            alt={displayName}
            referrerPolicy="no-referrer"
            className="h-11 w-11 rounded-full object-cover object-top border border-slate-200 shadow-xs shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-900 truncate">{displayName}</p>
            <p className="text-[11px] text-slate-500 truncate">{displayEmail}</p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="font-semibold capitalize">{profile?.status || 'active'}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{config.allowedRights.length} rights</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            setPressCardOpen(true);
            setMobileMenuOpen(false);
          }}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#12151B] hover:bg-slate-800 text-amber-200 px-3 py-2 text-[11px] font-bold transition-colors cursor-pointer"
        >
          <CreditCard className="h-3.5 w-3.5 text-amber-400 shrink-0" />
          <span className="truncate">डिजिटल प्रेस कार्ड ({cardTheme.passLabelEn})</span>
        </button>
      </div>

      {/* Role-scoped Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label={`${config.panelTitleEn} navigation`}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTabClick(item.id)}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-left text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? `${config.theme.sidebarActiveBg} ${config.theme.sidebarActiveText}`
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? config.theme.accentText : 'text-slate-500'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && (
                <span
                  className={`text-[11px] tabular-nums font-bold shrink-0 ${
                    isActive ? config.theme.accentText : 'text-slate-400'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom utility links */}
      <div className="px-3 py-3 border-t border-slate-200 space-y-1 text-xs">
        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('leaderboards')}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 font-medium transition-colors cursor-pointer"
          >
            <Trophy className="h-4 w-4 text-amber-600 shrink-0" />
            <span className="truncate">Public Leaderboard</span>
          </button>
        )}
        <button
          type="button"
          onClick={onBack}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 font-medium transition-colors cursor-pointer"
        >
          <Home className="h-4 w-4 text-slate-500 shrink-0" />
          <span className="truncate">Back to News Portal</span>
        </button>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-rose-700 hover:bg-rose-50 font-medium transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span className="truncate">Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50">
      <div className="mx-auto max-w-[1440px] flex min-h-[calc(100vh-4rem)]">
        {/* Desktop Persistent Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 bg-white sticky top-0 h-screen">
          {sidebarContent}
        </aside>

        {/* Mobile Slide-Over Sidebar */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          >
            <aside
              className="w-72 max-w-[85vw] h-full bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Content Viewport */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Clean Contextual Top Bar (single line, subtle border) */}
          <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0 text-xs">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-1.5 -ml-1.5 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                aria-label="Open panel menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="hidden sm:inline text-slate-500 whitespace-nowrap shrink-0">
                {config.panelTitleEn}
              </span>
              <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="font-bold text-slate-900 truncate">
                {activeNav?.label || 'Overview'}
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {headerActions}
              <button
                type="button"
                onClick={() => onSelectTab('rights')}
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="View account details & role rights"
              >
                <ShieldCheck className={`h-3.5 w-3.5 ${config.theme.accentText}`} />
                <span>{config.levelCode}</span>
              </button>
            </div>
          </div>

          {/* Mobile Horizontal Quick Tab Bar */}
          <div className="lg:hidden bg-white border-b border-slate-200 overflow-x-auto px-4 py-2">
            <div className="flex items-center gap-1.5 min-w-max">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? `${config.theme.sidebarActiveBg} ${config.theme.sidebarActiveText}`
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inner Workspace Canvas */}
          <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <div className="max-w-6xl mx-auto space-y-6">{children}</div>
          </main>
        </div>
      </div>

      {/* Dynamic Role-Specific Press ID Card Modal */}
      <PressIdCardModal
        open={pressCardOpen}
        onClose={() => setPressCardOpen(false)}
        profile={effectiveProfile}
      />
    </div>
  );
};
