'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ClientUser } from './HomeClient';
import AdminPolicyManager from './AdminPolicyManager';
import AdminPromptManager from './AdminPromptManager';
import AdminDigitalMaterialsManager from './AdminDigitalMaterialsManager';

type MenuKey =
  | 'dashboard'
  | 'users'
  | 'roles'
  | 'ai-config'
  | 'quotas'
  | 'ai-jobs'
  | 'modules'
  | 'templates'
  | 'catalogs'
  | 'digital-materials'
  | 'audit-logs'
  | 'system';

const MENU_ITEMS: { key: MenuKey; label: string }[] = [
  { key: 'dashboard', label: 'Tổng quan' },
  { key: 'users', label: 'Người dùng' },
  { key: 'roles', label: 'Vai trò & Quyền' },
  { key: 'ai-config', label: 'Cấu hình AI' },
  { key: 'quotas', label: 'Hạn mức & Sử dụng' },
  { key: 'ai-jobs', label: 'Tác vụ AI (Jobs)' },
  { key: 'modules', label: 'Quản lý Module' },
  { key: 'templates', label: 'Mẫu biểu & Prompt' },
  { key: 'catalogs', label: 'Chính sách & Mã NLS/ATM' },
  { key: 'digital-materials', label: 'Học liệu số' },
  { key: 'audit-logs', label: 'Nhật ký hệ thống' },
  { key: 'system', label: 'Cài đặt hệ thống' },
];

export default function AdminWorkspace({ user }: { user: ClientUser }) {
  const router = useRouter();
  const [activeMenu, setActiveMenu] = useState<MenuKey>('dashboard');
  const [notice, setNotice] = useState<{ text: string; type: 'info' | 'error' } | null>(null);
  const [loading, setLoading] = useState(false);

  // Dashboard
  const [dashRange, setDashRange] = useState<'today' | '7d' | '30d'>('7d');
  const [dashData, setDashData] = useState<any>(null);

  // Users
  const [userQuery, setUserQuery] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('');
  const [usersList, setUsersList] = useState<any[]>([]);
  const [lockModalUser, setLockModalUser] = useState<any>(null);
  const [lockReason, setLockReason] = useState('');

  // Roles
  const [rolesData, setRolesData] = useState<{ roles: any[]; permissions: any[] }>({ roles: [], permissions: [] });

  // AI Config
  const [aiProviders, setAiProviders] = useState<any[]>([]);
  const [activeModel, setActiveModel] = useState<{ modelCode: string; source: string } | null>(null);
  const [modelInput, setModelInput] = useState('');

  // Quotas
  const [quotas, setQuotas] = useState<any[]>([]);
  const [editingQuota, setEditingQuota] = useState<{ id: string; limitRequests: number; limitTokens: number } | null>(null);

  // AI Jobs
  const [aiJobs, setAiJobs] = useState<any[]>([]);
  const [jobStatusFilter, setJobStatusFilter] = useState('');

  // Modules
  const [modulesList, setModulesList] = useState<any[]>([]);

  // Templates
  const [templatesData, setTemplatesData] = useState<{ planTemplates: any[]; promptTemplates: any[] }>({
    planTemplates: [],
    promptTemplates: [],
  });

  // Catalogs (Policies + NLS + ATM)
  const [catTab, setCatTab] = useState<'policies' | 'nls' | 'atm'>('policies');
  const [policies, setPolicies] = useState<any[]>([]);
  const [nlsList, setNlsList] = useState<any[]>([]);
  const [atmList, setAtmList] = useState<any[]>([]);
  const [pCode, setPCode] = useState('');
  const [pNum, setPNum] = useState('');
  const [pTitle, setPTitle] = useState('');
  const [pIssuer, setPIssuer] = useState('Bộ Giáo dục và Đào tạo');
  const [pDate, setPDate] = useState('');
  const [pUrl, setPUrl] = useState('/policies/');
  const [pSummary, setPSummary] = useState('');
  const [iCode, setICode] = useState('');
  const [iDomain, setIDomain] = useState('');
  const [iComp, setIComp] = useState('');
  const [iLevel, setILevel] = useState('THPT');
  const [iReq, setIReq] = useState('');

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditActionFilter, setAuditActionFilter] = useState('');

  // System
  const [systemInfo, setSystemInfo] = useState<any>(null);

  const notify = (text: string, type: 'info' | 'error' = 'info') => {
    setNotice({ text, type });
  };

  const loadSection = async (menu: MenuKey) => {
    setLoading(true);
    try {
      if (menu === 'dashboard') {
        const res = await fetch(`/api/v1/admin/dashboard?range=${dashRange}`);
        if (res.ok) setDashData(await res.json());
      } else if (menu === 'users') {
        const params = new URLSearchParams();
        if (userQuery) params.set('q', userQuery);
        if (userStatusFilter) params.set('status', userStatusFilter);
        const res = await fetch(`/api/v1/admin/users?${params.toString()}`);
        if (res.ok) setUsersList((await res.json()).users || []);
      } else if (menu === 'roles') {
        const res = await fetch('/api/v1/admin/roles');
        if (res.ok) setRolesData(await res.json());
      } else if (menu === 'ai-config') {
        const res = await fetch('/api/v1/admin/ai-config');
        if (res.ok) {
          const d = await res.json();
          setAiProviders(d.providers || []);
          setActiveModel(d.activeModel || null);
          setModelInput(d.activeModel?.modelCode || '');
        }
      } else if (menu === 'quotas') {
        const res = await fetch('/api/v1/admin/quotas');
        if (res.ok) setQuotas((await res.json()).quotas || []);
      } else if (menu === 'ai-jobs') {
        const params = new URLSearchParams();
        if (jobStatusFilter) params.set('status', jobStatusFilter);
        const res = await fetch(`/api/v1/admin/ai-jobs?${params.toString()}`);
        if (res.ok) setAiJobs((await res.json()).jobs || []);
      } else if (menu === 'modules') {
        const res = await fetch('/api/v1/admin/modules');
        if (res.ok) setModulesList((await res.json()).modules || []);
      } else if (menu === 'templates') {
        const res = await fetch('/api/v1/admin/templates');
        if (res.ok) setTemplatesData(await res.json());
      } else if (menu === 'catalogs') {
        const [pRes, iRes] = await Promise.all([fetch('/api/v1/admin/policies'), fetch('/api/v1/indicators')]);
        if (pRes.ok) setPolicies((await pRes.json()).policies || []);
        if (iRes.ok) {
          const d = await iRes.json();
          setNlsList(d.nls || []);
          setAtmList(d.atm || []);
        }
      } else if (menu === 'audit-logs') {
        const params = new URLSearchParams();
        if (auditActionFilter) params.set('action', auditActionFilter);
        const res = await fetch(`/api/v1/admin/audit-logs?${params.toString()}`);
        if (res.ok) setAuditLogs((await res.json()).logs || []);
      } else if (menu === 'system') {
        const res = await fetch('/api/v1/admin/system');
        if (res.ok) setSystemInfo((await res.json()).system);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSection(activeMenu);
  }, [activeMenu, dashRange, userStatusFilter, jobStatusFilter]);

  const handleLogout = async () => {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  // User Actions
  const submitStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockModalUser) return;
    const nextStatus = lockModalUser.status === 'locked' ? 'active' : 'locked';
    const res = await fetch(`/api/v1/admin/users/${lockModalUser.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus, reason: lockReason }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.message || 'Không thể cập nhật trạng thái.', 'error');
    } else {
      notify(`Đã chuyển trạng thái tài khoản ${lockModalUser.email} sang ${nextStatus}.`);
      setLockModalUser(null);
      setLockReason('');
      loadSection('users');
    }
  };

  const toggleUserAdminRole = async (u: any) => {
    const hasAdmin = u.userRoles?.some((ur: any) => ur.role.code === 'platform_admin');
    const action = hasAdmin ? 'revoke' : 'grant';
    if (!confirm(`Xác nhận ${hasAdmin ? 'thu hồi quyền Platform Admin của' : 'cấp quyền Platform Admin cho'} ${u.email}?`)) {
      return;
    }
    const res = await fetch('/api/v1/admin/user-roles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: u.id, roleCode: 'platform_admin', action }),
    });
    const data = await res.json();
    if (!res.ok) notify(data.message || 'Lỗi phân quyền.', 'error');
    else {
      notify('Cập nhật vai trò thành công.');
      loadSection('users');
    }
  };

  // AI Actions
  const handleAiAction = async (
    action: 'toggle_provider' | 'toggle_model' | 'set_default_model' | 'test_connection',
    id: string,
    isActive?: boolean,
    modelCode?: string
  ) => {
    if (action === 'toggle_provider' && isActive === false) {
      if (!confirm('Tắt nhà cung cấp AI sẽ làm gián đoạn tác vụ AI mới. Tiếp tục?')) return;
    }
    const res = await fetch('/api/v1/admin/ai-config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, id, isActive, modelCode }),
    });
    const data = await res.json();
    if (action === 'test_connection') {
      notify(data.message, data.ok ? 'info' : 'error');
    } else if (res.ok) {
      notify('Đã cập nhật cấu hình AI.');
      loadSection('ai-config');
    } else {
      notify(data.message || 'Lỗi cập nhật cấu hình AI.', 'error');
    }
  };

  // Quota Save
  const saveQuota = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuota) return;
    const res = await fetch('/api/v1/admin/quotas', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingQuota),
    });
    if (res.ok) {
      notify('Đã cập nhật hạn mức AI.');
      setEditingQuota(null);
      loadSection('quotas');
    } else {
      notify('Không thể cập nhật hạn mức.', 'error');
    }
  };

  // Module Toggle
  const toggleModule = async (m: any) => {
    const nextState = !m.isEnabled;
    if (!confirm(`Xác nhận ${nextState ? 'BẬT' : 'TẮT'} module "${m.name}"? (Dữ liệu đã tạo vẫn được giữ nguyên)`)) return;
    const res = await fetch('/api/v1/admin/modules', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId: m.id, isEnabled: nextState }),
    });
    if (res.ok) {
      notify(`Đã ${nextState ? 'bật' : 'tắt'} module ${m.name}.`);
      loadSection('modules');
    }
  };

  // Catalogs: Policies & Indicators
  const addPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/admin/policies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: pCode, docNumber: pNum, title: pTitle, issuer: pIssuer, issuedDate: pDate, downloadUrl: pUrl, summary: pSummary }),
    });
    if (res.ok) {
      setPCode(''); setPNum(''); setPTitle(''); setPSummary('');
      notify('Đã lưu chính sách mới.');
      loadSection('catalogs');
    } else notify('Lỗi lưu chính sách.', 'error');
  };

  const deletePolicy = async (id: string) => {
    if (!confirm('Xóa văn bản chính sách này?')) return;
    await fetch(`/api/v1/admin/policies/${id}`, { method: 'DELETE' });
    loadSection('catalogs');
  };

  const addIndicator = async (e: React.FormEvent) => {
    e.preventDefault();
    const framework = catTab === 'nls' ? 'nls' : 'atm';
    const res = await fetch('/api/v1/admin/indicators', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ framework, code: iCode, domain: iDomain, component: iComp, description: iComp, level: iLevel, requirement: iReq }),
    });
    if (res.ok) {
      setICode(''); setIReq('');
      notify('Đã lưu mã chỉ báo.');
      loadSection('catalogs');
    } else notify('Lỗi lưu chỉ báo.', 'error');
  };

  const deleteIndicator = async (framework: 'nls' | 'atm', id: string) => {
    if (!confirm('Xóa mã chỉ báo này?')) return;
    await fetch(`/api/v1/admin/indicators?framework=${framework}&id=${id}`, { method: 'DELETE' });
    loadSection('catalogs');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      {/* Admin Top Bar (distinct dark slate branding) */}
      <header className="bg-slate-900 text-white sticky top-0 z-40 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="px-2.5 py-1 rounded-lg bg-brand-600 text-white font-bold text-xs">
              ← Trang chủ
            </Link>
            <div className="font-display font-bold text-base sm:text-lg">
              HT-EduHub <span className="text-brand-400">Admin Console</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-300 hidden sm:inline">
              {user.fullName} ({user.email})
            </span>
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-red-600 text-xs font-semibold transition-colors"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <div className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Sidebar Menu */}
        <aside className="lg:col-span-1 bg-white rounded-2xl border border-slate-200 p-3 h-fit space-y-1">
          <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Quản trị nền tảng V1
          </div>
          {MENU_ITEMS.map((item) => (
            <button
              key={item.key}
              onClick={() => {
                setNotice(null);
                setActiveMenu(item.key);
              }}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                activeMenu === item.key
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </aside>

        {/* Main Content Area */}
        <main className="lg:col-span-4 space-y-4">
          {/* Breadcrumb & Status */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-500">
              Admin Console / <strong className="text-slate-800">{MENU_ITEMS.find((m) => m.key === activeMenu)?.label}</strong>
            </div>
            {loading && <span className="text-xs text-brand-600 font-semibold">Đang tải dữ liệu...</span>}
          </div>

          {notice && (
            <div
              className={`px-4 py-3 rounded-xl text-xs sm:text-sm border ${
                notice.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-800'
                  : 'bg-brand-50 border-brand-200 text-brand-800'
              }`}
            >
              {notice.text}
            </div>
          )}

          {/* 1. DASHBOARD */}
          {activeMenu === 'dashboard' && dashData && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h1 className="font-display font-bold text-xl text-slate-900">Tổng quan vận hành</h1>
                <select
                  value={dashRange}
                  onChange={(e) => setDashRange(e.target.value as 'today' | '7d' | '30d')}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                >
                  <option value="today">Hôm nay</option>
                  <option value="7d">7 ngày qua</option>
                  <option value="30d">30 ngày qua</option>
                </select>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <div className="text-xs text-slate-500">Tổng tài khoản</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1">{dashData.summary.totalUsers}</div>
                  <div className="text-[11px] text-emerald-600 mt-1">
                    Active: {dashData.summary.activeUsers} · Locked: {dashData.summary.lockedUsers}
                  </div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <div className="text-xs text-slate-500">Lượt gọi AI ({dashRange})</div>
                  <div className="text-2xl font-bold text-brand-600 mt-1">{dashData.summary.aiRequestsCount}</div>
                  <div className="text-[11px] text-red-600 mt-1">Lỗi: {dashData.summary.failedJobsCount}</div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <div className="text-xs text-slate-500">Tổng Token ({dashRange})</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1">{dashData.summary.totalTokens.toLocaleString()}</div>
                </div>
              </div>

              {dashData.alerts?.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-1">
                  <div className="text-xs font-bold text-amber-900">Cảnh báo vận hành</div>
                  {dashData.alerts.map((a: string, i: number) => (
                    <div key={i} className="text-xs text-amber-800">• {a}</div>
                  ))}
                </div>
              )}

              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h2 className="font-display font-bold text-sm text-slate-900 mb-3">Tác vụ AI gần đây</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="text-slate-500 border-b border-slate-100">
                      <tr>
                        <th className="py-2 pr-3">Người dùng</th>
                        <th className="py-2 pr-3">Module</th>
                        <th className="py-2 pr-3">Tác vụ</th>
                        <th className="py-2 pr-3">Trạng thái</th>
                        <th className="py-2">Lỗi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dashData.recentJobs?.map((j: any) => (
                        <tr key={j.id}>
                          <td className="py-2 pr-3">{j.userEmail}</td>
                          <td className="py-2 pr-3">{j.moduleCode}</td>
                          <td className="py-2 pr-3">{j.taskType}</td>
                          <td className="py-2 pr-3 font-semibold">{j.status}</td>
                          <td className="py-2 text-red-600">{j.errorCode || '-'}</td>
                        </tr>
                      ))}
                      {(!dashData.recentJobs || dashData.recentJobs.length === 0) && (
                        <tr><td colSpan={5} className="py-4 text-center text-slate-400">Chưa có tác vụ AI nào.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 2. USERS */}
          {activeMenu === 'users' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display font-bold text-lg text-slate-900">Quản lý người dùng</h1>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    placeholder="Tìm email hoặc họ tên..."
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                  />
                  <select
                    value={userStatusFilter}
                    onChange={(e) => setUserStatusFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                  >
                    <option value="">Tất cả trạng thái</option>
                    <option value="active">Active</option>
                    <option value="locked">Locked</option>
                    <option value="pending">Pending</option>
                  </select>
                  <button
                    onClick={() => loadSection('users')}
                    className="px-3 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-semibold"
                  >
                    Tìm
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 pr-3">Email</th>
                      <th className="py-2 pr-3">Họ tên</th>
                      <th className="py-2 pr-3">Vai trò</th>
                      <th className="py-2 pr-3">Trạng thái</th>
                      <th className="py-2">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {usersList.map((u) => {
                      const roles = u.userRoles?.map((ur: any) => ur.role.code) || [];
                      const isAdmin = roles.includes('platform_admin');
                      return (
                        <tr key={u.id}>
                          <td className="py-2.5 pr-3 font-medium text-slate-900">{u.email}</td>
                          <td className="py-2.5 pr-3">{u.profile?.fullName || '-'}</td>
                          <td className="py-2.5 pr-3">{roles.join(', ')}</td>
                          <td className="py-2.5 pr-3">
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${u.status === 'locked' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                              {u.status}
                            </span>
                          </td>
                          <td className="py-2.5 flex flex-wrap gap-2">
                            <button
                              onClick={() => {
                                setLockModalUser(u);
                                setLockReason('');
                              }}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 font-semibold"
                            >
                              {u.status === 'locked' ? 'Mở khóa' : 'Khóa'}
                            </button>
                            <button
                              onClick={() => toggleUserAdminRole(u)}
                              className="px-2.5 py-1 rounded-lg border border-brand-200 text-brand-700 hover:bg-brand-50 font-semibold"
                            >
                              {isAdmin ? 'Thu hồi Admin' : 'Cấp Admin'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. ROLES */}
          {activeMenu === 'roles' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <h1 className="font-display font-bold text-lg text-slate-900">Vai trò & Quyền hệ thống (RBAC)</h1>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {rolesData.roles.map((r) => (
                  <div key={r.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-slate-900">{r.name} ({r.code})</span>
                      <span className="text-xs text-brand-700 font-semibold">{r._count?.userRoles ?? 0} tài khoản</span>
                    </div>
                    <p className="text-xs text-slate-500">{r.description}</p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {r.rolePermissions?.map((rp: any) => (
                        <span key={rp.permissionId} className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-mono">
                          {rp.permission.code}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. AI CONFIG */}
          {activeMenu === 'ai-config' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div>
                <h1 className="font-display font-bold text-lg text-slate-900">Cấu hình Nhà cung cấp AI & Mô hình</h1>
                <p className="text-xs text-slate-500 mt-1">
                  Model thực tế đang dùng: <code className="px-1.5 py-0.5 rounded bg-brand-50 text-brand-800 font-bold">{activeModel?.modelCode || '-'}</code>{' '}
                  (nguồn: <strong>{activeModel?.source === 'db' ? 'CSDL' : activeModel?.source === 'module' ? 'Module' : 'ENV'}</strong>). Khóa API được bảo mật trong ENV.
                </p>
              </div>
              <div className="space-y-3">
                {aiProviders.map((p) => (
                  <div key={p.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-slate-900">{p.name} ({p.code})</div>
                        <div className="text-xs text-slate-500">
                          Secret Env: <code>{p.secretEnvName}</code> ·{' '}
                          <span className={p.secretConfigured ? 'text-emerald-600 font-semibold' : 'text-red-600 font-semibold'}>
                            {p.secretConfigured ? 'Đã cấu hình khóa' : 'Chưa có khóa'}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleAiAction('toggle_provider', p.id, !p.isActive)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold text-white ${p.isActive ? 'bg-emerald-600' : 'bg-slate-600'}`}
                      >
                        {p.isActive ? 'Đang bật' : 'Đang tắt'}
                      </button>
                    </div>

                    {/* Chọn / nhập model và kiểm tra bằng chính model đó */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={modelInput}
                        onChange={(e) => setModelInput(e.target.value)}
                        placeholder="Nhập mã model (VD: gemini-2.5-flash)"
                        className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-mono min-w-[210px]"
                      />
                      <button
                        onClick={() => handleAiAction('set_default_model', p.id, undefined, modelInput)}
                        className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                      >
                        Lưu làm model mặc định
                      </button>
                      <button
                        onClick={() => handleAiAction('test_connection', p.id, undefined, modelInput)}
                        className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold"
                      >
                        Kiểm tra kết nối (generateContent)
                      </button>
                    </div>

                    {p.models?.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {p.models.map((m: any) => (
                          <div key={m.id} className="inline-flex items-center gap-1">
                            <button
                              onClick={() => {
                                setModelInput(m.code);
                                handleAiAction('toggle_model', m.id, !m.isActive);
                              }}
                              className={`px-3 py-1 rounded-lg text-xs border ${m.isActive ? 'bg-brand-50 border-brand-200 text-brand-800' : 'bg-white border-slate-200 text-slate-400'}`}
                            >
                              {m.displayName} ({m.code}) · {m.isActive ? 'Active' : 'Off'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. QUOTAS */}
          {activeMenu === 'quotas' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <h1 className="font-display font-bold text-lg text-slate-900">Hạn mức AI & Thống kê sử dụng</h1>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 pr-3">Tài khoản</th>
                      <th className="py-2 pr-3">Chu kỳ</th>
                      <th className="py-2 pr-3">Lượt đã dùng / Giới hạn</th>
                      <th className="py-2 pr-3">Token đã dùng / Giới hạn</th>
                      <th className="py-2">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {quotas.map((q) => (
                      <tr key={q.id}>
                        <td className="py-2 pr-3 font-medium">{q.userEmail}</td>
                        <td className="py-2 pr-3">{q.period}</td>
                        <td className="py-2 pr-3">{q.usedRequests} / {q.limitRequests}</td>
                        <td className="py-2 pr-3">{q.usedTokens.toLocaleString()} / {q.limitTokens.toLocaleString()}</td>
                        <td className="py-2">
                          <button
                            onClick={() => setEditingQuota({ id: q.id, limitRequests: q.limitRequests, limitTokens: q.limitTokens })}
                            className="text-brand-600 font-semibold hover:underline"
                          >
                            Điều chỉnh
                          </button>
                        </td>
                      </tr>
                    ))}
                    {quotas.length === 0 && (
                      <tr><td colSpan={5} className="py-4 text-center text-slate-400">Chưa có dữ liệu sử dụng AI.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              {editingQuota && (
                <form onSubmit={saveQuota} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-end gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Giới hạn lượt/ngày</label>
                    <input type="number" value={editingQuota.limitRequests} onChange={(e) => setEditingQuota({ ...editingQuota, limitRequests: Number(e.target.value) })} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Giới hạn Token</label>
                    <input type="number" value={editingQuota.limitTokens} onChange={(e) => setEditingQuota({ ...editingQuota, limitTokens: Number(e.target.value) })} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs" />
                  </div>
                  <button type="submit" className="px-4 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-semibold">Lưu</button>
                  <button type="button" onClick={() => setEditingQuota(null)} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs">Hủy</button>
                </form>
              )}
            </div>
          )}

          {/* 6. AI JOBS */}
          {activeMenu === 'ai-jobs' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="font-display font-bold text-lg text-slate-900">Theo dõi tác vụ AI (AI Jobs)</h1>
                <select value={jobStatusFilter} onChange={(e) => setJobStatusFilter(e.target.value)} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs">
                  <option value="">Tất cả trạng thái</option>
                  <option value="succeeded">Succeeded</option>
                  <option value="failed">Failed</option>
                  <option value="running">Running</option>
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 pr-3">Thời gian</th>
                      <th className="py-2 pr-3">Người dùng</th>
                      <th className="py-2 pr-3">Module / Tác vụ</th>
                      <th className="py-2 pr-3">Tokens (In/Out)</th>
                      <th className="py-2 pr-3">Trạng thái</th>
                      <th className="py-2">Mã lỗi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {aiJobs.map((j) => (
                      <tr key={j.id}>
                        <td className="py-2 pr-3">{new Date(j.createdAt).toLocaleString('vi-VN')}</td>
                        <td className="py-2 pr-3">{j.userEmail}</td>
                        <td className="py-2 pr-3">{j.moduleCode} · {j.taskType}</td>
                        <td className="py-2 pr-3">{j.inputTokens} / {j.outputTokens}</td>
                        <td className="py-2 pr-3 font-semibold">{j.status}</td>
                        <td className="py-2 text-red-600 max-w-xs">
                          {j.errorCode ? (
                            <div>
                              <span className="font-mono font-semibold">{j.errorCode}</span>
                              {j.errorMessage && <div className="text-[11px] text-slate-600 break-words">{j.errorMessage}</div>}
                            </div>
                          ) : '-'}
                        </td>
                      </tr>
                    ))}
                    {aiJobs.length === 0 && (
                      <tr><td colSpan={6} className="py-4 text-center text-slate-400">Chưa có AI job nào.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. MODULES */}
          {activeMenu === 'modules' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <h1 className="font-display font-bold text-lg text-slate-900">Quản lý Module & Feature Flags</h1>
              <div className="space-y-2.5">
                {modulesList.map((m) => (
                  <div key={m.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-sm text-slate-900">{m.name} (<code>{m.code}</code>)</div>
                      <div className="text-xs text-slate-500">{m.description}</div>
                    </div>
                    <button
                      onClick={() => toggleModule(m)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white shrink-0 ${m.isEnabled ? 'bg-emerald-600' : 'bg-slate-500'}`}
                    >
                      {m.isEnabled ? 'Đang bật' : 'Đang tắt'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. TEMPLATES & PROMPTS */}
          {activeMenu === 'templates' && (
            <div className="space-y-5">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <h1 className="font-display font-bold text-lg text-slate-900">Biểu mẫu Kế hoạch dạy học (PL III / PL IV)</h1>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {templatesData.planTemplates.map((t) => (
                    <div key={t.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="font-bold text-sm text-slate-900">{t.name} (<code>{t.code}</code>)</div>
                      <div className="text-xs text-slate-500">{t.legalBasis} · {t.versions?.length || 0} phiên bản</div>
                    </div>
                  ))}
                </div>
              </div>
              <AdminPromptManager onNotify={notify} />
            </div>
          )}

          {/* 9. CATALOGS (POLICIES + NLS + ATM) */}
          {activeMenu === 'catalogs' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <button onClick={() => setCatTab('policies')} className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${catTab === 'policies' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200'}`}>Chính sách ({policies.length})</button>
                <button onClick={() => setCatTab('nls')} className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${catTab === 'nls' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200'}`}>Mã NLS ({nlsList.length})</button>
                <button onClick={() => setCatTab('atm')} className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${catTab === 'atm' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200'}`}>Mã An toàn mạng ({atmList.length})</button>
              </div>

              {catTab === 'policies' ? (
                <AdminPolicyManager
                  policies={policies}
                  onReload={() => loadSection('catalogs')}
                  onNotify={notify}
                />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <form onSubmit={addIndicator} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                    <h2 className="font-bold text-sm">Thêm/Sửa mã {catTab === 'nls' ? 'NLS' : 'An toàn mạng'}</h2>
                    <input required value={iCode} onChange={(e) => setICode(e.target.value)} placeholder="Mã chỉ báo" className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs" />
                    <input required value={iDomain} onChange={(e) => setIDomain(e.target.value)} placeholder="Miền năng lực" className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs" />
                    <input required value={iComp} onChange={(e) => setIComp(e.target.value)} placeholder="Năng lực thành phần" className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs" />
                    <input required value={iLevel} onChange={(e) => setILevel(e.target.value)} placeholder="Mức độ" className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs" />
                    <textarea required rows={3} value={iReq} onChange={(e) => setIReq(e.target.value)} placeholder="Yêu cầu cần đạt" className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs" />
                    <button type="submit" className="w-full py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold">+ Lưu chỉ báo</button>
                  </form>
                  <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 space-y-2 max-h-[460px] overflow-y-auto">
                    {(catTab === 'nls' ? nlsList : atmList).map((it) => (
                      <div key={it.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex justify-between gap-2 text-xs">
                        <div>
                          <span className="font-bold text-brand-700">{it.code}</span> · {it.domain} → {it.component}
                          <div className="text-slate-600">{it.requirement}</div>
                        </div>
                        <button onClick={() => deleteIndicator(catTab, it.id)} className="text-red-600 hover:underline shrink-0">Xóa</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 9b. DIGITAL MATERIALS & TOOLS */}
          {activeMenu === 'digital-materials' && (
            <AdminDigitalMaterialsManager onNotify={notify} />
          )}

          {/* 10. AUDIT LOGS */}
          {activeMenu === 'audit-logs' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h1 className="font-display font-bold text-lg text-slate-900">Nhật ký hệ thống (Audit Logs)</h1>
                <div className="flex gap-2">
                  <input value={auditActionFilter} onChange={(e) => setAuditActionFilter(e.target.value)} placeholder="Lọc theo hành động..." className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs" />
                  <button onClick={() => loadSection('audit-logs')} className="px-3 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-semibold">Lọc</button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2 pr-3">Thời gian</th>
                      <th className="py-2 pr-3">Người thực hiện</th>
                      <th className="py-2 pr-3">Hành động</th>
                      <th className="py-2 pr-3">Tài nguyên</th>
                      <th className="py-2">Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {auditLogs.map((l) => (
                      <tr key={l.id}>
                        <td className="py-2 pr-3">{new Date(l.createdAt).toLocaleString('vi-VN')}</td>
                        <td className="py-2 pr-3">{l.actor?.email || 'system'}</td>
                        <td className="py-2 pr-3 font-mono text-brand-700">{l.action}</td>
                        <td className="py-2 pr-3">{l.resourceType}</td>
                        <td className="py-2 font-mono text-[11px] text-slate-500">{JSON.stringify(l.metadata || {})}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 11. SYSTEM SETTINGS */}
          {activeMenu === 'system' && systemInfo && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h1 className="font-display font-bold text-lg text-slate-900">Thông số hệ thống (Chỉ đọc)</h1>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">Nền tảng: <strong>{systemInfo.appName}</strong></div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">Phiên bản: <strong>{systemInfo.version}</strong></div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">Môi trường: <strong>{systemInfo.environment}</strong></div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">Timezone: <strong>{systemInfo.timezone}</strong></div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">Cơ sở dữ liệu: <strong className="text-emerald-600">{systemInfo.database}</strong></div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">Hạn mức AI mặc định: <strong>{systemInfo.aiDailyLimitDefault} lượt/ngày</strong></div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* LOCK / UNLOCK CONFIRM MODAL */}
      {lockModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <form onSubmit={submitStatusChange} className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900">
              {lockModalUser.status === 'locked' ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
            </h3>
            <p className="text-xs text-slate-600">
              Tài khoản: <strong>{lockModalUser.email}</strong>. Thao tác này sẽ được ghi vào Nhật ký hệ thống (Audit Log).
            </p>
            <input
              type="text"
              required
              minLength={3}
              value={lockReason}
              onChange={(e) => setLockReason(e.target.value)}
              placeholder="Nhập lý do (bắt buộc)..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setLockModalUser(null)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">
                Hủy
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold">
                Xác nhận
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
