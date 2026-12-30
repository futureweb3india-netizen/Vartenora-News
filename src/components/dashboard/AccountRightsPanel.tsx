import React from 'react';
import { CheckCircle2, Lock, Mail, MapPin, Phone, Shield, User as UserIcon } from 'lucide-react';
import { UserProfile, STATUS_LABELS } from '../../types/user';
import { ROLE_PANEL_CONFIGS } from '../../config/rolePermissions';
import { useAuth } from '../../hooks/useAuth';

interface AccountRightsPanelProps {
  panelRole: UserProfile['role'];
  profile: UserProfile | null;
}

export const AccountRightsPanel: React.FC<AccountRightsPanelProps> = ({ panelRole, profile }) => {
  const { currentUser } = useAuth();
  const config = ROLE_PANEL_CONFIGS[panelRole];
  const statusInfo = STATUS_LABELS[profile?.status || 'active'] || STATUS_LABELS.active;

  const formatTimestamp = (value: UserProfile['lastLoginAt']) => {
    if (!value) return 'Current session';
    try {
      const date =
        typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function'
          ? value.toDate()
          : new Date(value as string | number);
      return Number.isNaN(date.getTime()) ? 'Current session' : date.toLocaleString('en-IN');
    } catch {
      return 'Current session';
    }
  };

  const territoryParts = [
    profile?.assignedStateId,
    profile?.assignedDistrictId,
    profile?.assignedTalukaId,
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-slate-200 pb-4">
        <p className={`text-xs font-bold ${config.theme.accentText}`}>
          {config.panelTitleHi} · {config.levelCode}
        </p>
        <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
          Account Details &amp; Panel Rights
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Complete identity profile, assigned coverage scope, and exact permissions enforced inside this panel.
        </p>
      </div>

      {/* Identity & Scope Grid */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <h3 className="font-editorial text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <UserIcon className="h-4 w-4 text-slate-600" />
          <span>Signed-In Profile</span>
        </h3>
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-5 text-xs">
          <div>
            <dt className="text-slate-500 font-medium">Full Name</dt>
            <dd className="text-sm font-bold text-slate-900 mt-0.5">
              {profile?.name || currentUser?.displayName || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium flex items-center gap-1">
              <Mail className="h-3.5 w-3.5" /> Email Address
            </dt>
            <dd className="text-sm font-semibold text-slate-900 mt-0.5 break-all">
              {profile?.email || currentUser?.email || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium flex items-center gap-1">
              <Phone className="h-3.5 w-3.5" /> Phone
            </dt>
            <dd className="text-sm font-semibold text-slate-900 mt-0.5 tabular-nums">
              {profile?.phone || 'Not provided'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">Assigned Role &amp; Level</dt>
            <dd className="text-sm font-bold text-slate-900 mt-0.5">
              {config.panelTitleEn} · {config.levelCode}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">Account Status</dt>
            <dd className="text-sm font-semibold text-emerald-700 mt-0.5">
              {statusInfo.en} ({statusInfo.hi})
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> Coverage Territory
            </dt>
            <dd className="text-sm font-semibold text-slate-900 mt-0.5">
              {territoryParts.length > 0 ? territoryParts.join(' · ') : 'National / All India'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">Designation</dt>
            <dd className="text-sm font-semibold text-slate-900 mt-0.5">
              {profile?.designation || config.panelTitleHi}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">Account Reference</dt>
            <dd className="text-xs font-mono text-slate-700 mt-1 truncate tabular-nums">
              {profile?.uid || currentUser?.uid || 'local-session'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500 font-medium">Last Active Session</dt>
            <dd className="text-sm font-semibold text-slate-900 mt-0.5 tabular-nums">
              {formatTimestamp(profile?.lastLoginAt)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Allowed vs Restricted Permissions Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
            <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Authorized Powers</span>
            </h3>
            <span className="text-xs font-bold text-emerald-700 tabular-nums">
              {config.allowedRights.length} granted
            </span>
          </div>
          <ul className="divide-y divide-slate-100">
            {config.allowedRights.map((right) => (
              <li key={right.id} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-bold text-slate-900">
                  {right.labelEn}
                  {right.exclusive && (
                    <span className="ml-2 text-[11px] font-semibold text-amber-700">
                      · Exclusive
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">{right.labelHi}</p>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{right.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
            <h3 className="font-editorial text-lg font-bold text-slate-900 flex items-center gap-2">
              <Lock className="h-4 w-4 text-slate-500" />
              <span>Restricted / Higher-Authority Only</span>
            </h3>
            <span className="text-xs font-bold text-slate-500 tabular-nums">
              {config.restrictedRights.length} locked
            </span>
          </div>
          {config.restrictedRights.length === 0 ? (
            <div className="py-6 text-center space-y-2">
              <Shield className="h-7 w-7 text-amber-600 mx-auto" />
              <p className="text-sm font-bold text-slate-900">
                Full Universal Clearance Active
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                This Super Admin panel holds Level 100 governance rights across every newsroom, editorial, reward, role assignment, and security module.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {config.restrictedRights.map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-sm font-semibold text-slate-700">
                    {item.labelEn}
                    <span className="ml-2 text-[11px] font-medium text-slate-400">
                      · Locked
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{item.labelHi}</p>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
