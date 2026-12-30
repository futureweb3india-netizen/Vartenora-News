import React, { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, Settings2, X, ChevronRight } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useUserProfile } from '../../hooks/useUserProfile';
import { useLanguage } from '../../context/LanguageContext';
import {
  HubNotificationItem,
  HubNotificationPreferences,
  NotificationModuleKey,
  notificationHubApi,
} from '../../services/notificationHubClient';

interface NotificationCenterDrawerProps {
  onNavigate: (view: string, payload?: any) => void;
}

const MODULE_FILTERS: { id: 'all' | NotificationModuleKey; hi: string; en: string }[] = [
  { id: 'all', hi: 'सभी', en: 'All' },
  { id: 'ecosystem', hi: 'अवसर', en: 'Ecosystem' },
  { id: 'vigyapan', hi: 'विज्ञापन', en: 'Ads' },
  { id: 'marketplace', hi: 'कार्य', en: 'Work' },
  { id: 'roles', hi: 'भूमिकाएँ', en: 'Roles' },
  { id: 'earnings', hi: 'आय', en: 'Earnings' },
  { id: 'disputes', hi: 'विवाद', en: 'Disputes' },
];

export const NotificationCenterDrawer: React.FC<NotificationCenterDrawerProps> = ({
  onNavigate,
}) => {
  const { currentUser, isAuthenticated } = useAuth();
  const { profile } = useUserProfile();
  const { currentLanguage } = useLanguage();
  const isHi = currentLanguage !== 'en';

  const [open, setOpen] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [moduleFilter, setModuleFilter] = useState<'all' | NotificationModuleKey>('all');
  const [items, setItems] = useState<HubNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [prefs, setPrefs] = useState<HubNotificationPreferences | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const actor =
    isAuthenticated && (currentUser?.uid || profile?.uid)
      ? {
          uid: currentUser?.uid || profile!.uid,
          role: profile?.role || 'user',
        }
      : null;

  const loadNotifications = useCallback(async () => {
    if (!actor) return;
    setLoading(true);
    setError(null);
    try {
      const res = await notificationHubApi.list(actor, moduleFilter, false);
      setItems(res.items);
      setUnreadCount(res.unreadCount);
      setPrefs(res.preferences);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load notifications');
    } finally {
      setLoading(false);
    }
  }, [actor?.uid, actor?.role, moduleFilter]);

  // Fetch unread count quietly when user signs in or drawer opens
  useEffect(() => {
    if (!actor) {
      setItems([]);
      setUnreadCount(0);
      return;
    }
    void loadNotifications();
  }, [actor?.uid, moduleFilter]);

  useEffect(() => {
    if (open && actor) {
      void loadNotifications();
    }
  }, [open]);

  if (!actor) return null;

  const handleMarkRead = async (item: HubNotificationItem) => {
    if (!item.read) {
      try {
        await notificationHubApi.markRead(actor, item.id);
        setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, read: true } : x)));
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // ignore transient error
      }
    }
    if (item.actionView) {
      setOpen(false);
      onNavigate(item.actionView, item.actionTab ? { tab: item.actionTab } : undefined);
    }
  };

  const handleMarkAll = async () => {
    try {
      await notificationHubApi.markAllRead(actor);
      setItems((prev) => prev.map((x) => ({ ...x, read: true })));
      setUnreadCount(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update');
    }
  };

  const handleToggleDigest = async () => {
    if (!prefs) return;
    try {
      const res = await notificationHubApi.savePreferences(actor, {
        emailDigest: !prefs.emailDigest,
      });
      setPrefs(res.preferences);
    } catch {
      // keep existing pref
    }
  };

  const handleToggleLang = async (lang: 'hi' | 'en') => {
    try {
      const res = await notificationHubApi.savePreferences(actor, { preferredLanguage: lang });
      setPrefs(res.preferences);
    } catch {
      // keep existing pref
    }
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', {
        day: 'numeric',
        month: 'short',
      });
    } catch {
      return '';
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={isHi ? 'सूचना केंद्र खोलें' : 'Open notifications'}
        className="relative inline-flex items-center justify-center rounded-md p-1.5 text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="ml-1 font-mono text-[11px] font-bold text-red-700 tabular-nums">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35">
          <div
            className="flex h-full w-full max-w-md flex-col bg-white shadow-xl border-l border-slate-200"
            role="dialog"
            aria-modal="true"
            aria-label={isHi ? 'एकीकृत सूचना केंद्र' : 'Unified Notification Center'}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {isHi ? 'सूचना केंद्र' : 'Notifications'}
                </h2>
                <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                  {isHi ? `${unreadCount} अपठित संदेश` : `${unreadCount} unread`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPrefs((v) => !v)}
                  aria-label={isHi ? 'प्राथमिकताएँ' : 'Preferences'}
                  className={`rounded-md p-2 text-xs font-medium transition-colors cursor-pointer ${
                    showPrefs ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Settings2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={isHi ? 'बंद करें' : 'Close'}
                  className="rounded-md p-2 text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Preferences Panel */}
            {showPrefs && prefs && (
              <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 space-y-3 text-xs">
                <p className="font-semibold text-slate-800">
                  {isHi ? 'सूचना प्राथमिकताएँ' : 'Notification Preferences'}
                </p>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-600">
                    {isHi ? 'संदेश भाषा' : 'Message language'}
                  </span>
                  <div className="flex items-center gap-1 rounded-md bg-slate-200/70 p-0.5">
                    <button
                      type="button"
                      onClick={() => handleToggleLang('hi')}
                      className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                        prefs.preferredLanguage === 'hi' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      हिंदी
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleLang('en')}
                      className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                        prefs.preferredLanguage === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      English
                    </button>
                  </div>
                </div>
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-slate-600">
                    {isHi ? 'साप्ताहिक ईमेल सारांश (वैकल्पिक)' : 'Optional email digest'}
                  </span>
                  <input
                    type="checkbox"
                    checked={prefs.emailDigest}
                    onChange={handleToggleDigest}
                    className="h-4 w-4 accent-slate-900"
                  />
                </label>
              </div>
            )}

            {/* Module Filters + Mark All Read */}
            <div className="border-b border-slate-200 px-5 py-3 space-y-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {MODULE_FILTERS.map((f) => {
                  const active = moduleFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setModuleFilter(f.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                      }`}
                    >
                      {isHi ? f.hi : f.en}
                    </button>
                  );
                })}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAll}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 hover:text-amber-900 cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>{isHi ? 'सभी पठित चिह्नित करें' : 'Mark all read'}</span>
                </button>
              )}
            </div>

            {/* Feed */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
              {error && (
                <div className="m-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {error}
                </div>
              )}
              {loading && items.length === 0 ? (
                <div className="px-5 py-10 text-center text-xs text-slate-500">
                  {isHi ? 'लोड हो रहा है...' : 'Loading notifications...'}
                </div>
              ) : items.length === 0 ? (
                <div className="px-5 py-12 text-center text-xs text-slate-500">
                  {isHi ? 'इस श्रेणी में कोई सूचना नहीं है।' : 'No notifications in this filter.'}
                </div>
              ) : (
                items.map((item) => {
                  const showHi = (prefs?.preferredLanguage || (isHi ? 'hi' : 'en')) === 'hi';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleMarkRead(item)}
                      className={`w-full text-left px-5 py-4 transition-colors hover:bg-slate-50 cursor-pointer ${
                        item.read ? 'bg-white' : 'bg-amber-50/45'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 text-[11px] text-slate-500">
                            <span className="font-medium text-slate-700 capitalize">{item.module}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatTime(item.createdAt)}</span>
                            {!item.read && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-amber-800">
                                  {isHi ? 'नया' : 'New'}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="text-sm font-semibold text-slate-900">
                            {showHi ? item.titleHi : item.titleEn}
                          </p>
                          <p className="text-xs leading-relaxed text-slate-600">
                            {showHi ? item.bodyHi : item.bodyEn}
                          </p>
                        </div>
                        {item.actionView && (
                          <ChevronRight className="h-4 w-4 text-slate-400 shrink-0 mt-1" />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
