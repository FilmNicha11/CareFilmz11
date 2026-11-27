import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  ClipboardCheck,
  FileSpreadsheet,
  History,
  LogOut,
  PhoneCall,
} from 'lucide-react';
import { AssessmentWizard } from './components/AssessmentWizard';
import { AuthSection } from './components/AuthSection';
import { DashboardStatsView } from './components/DashboardStatsView';
import { GoogleSheetsView } from './components/GoogleSheetsView';
import { HistoryAndCriteria } from './components/HistoryAndCriteria';
import { TactileButton } from './components/TactileButton';
import { QUESTIONS_8Q, RISK_CRITERIA } from './data/questions8q';
import {
  AssessmentLog,
  DashboardStats,
  Member,
  SheetSyncStatus,
} from './types/assessment';

type ActiveTab = 'assessment' | 'history' | 'dashboard' | 'sheets' | 'criteria';

export default function App() {
  // In-memory session token (never persisted to localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('assessment');
  const [publicTab, setPublicTab] = useState<'auth' | 'dashboard' | 'criteria'>('auth');

  const [myAssessments, setMyAssessments] = useState<AssessmentLog[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  const [syncStatus, setSyncStatus] = useState<SheetSyncStatus | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4500);
  }, []);

  const fetchDashboardStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      const res = await fetch('/api/dashboard/stats');
      if (res.ok) {
        const data = (await res.json()) as DashboardStats;
        setDashboardStats(data);
      }
    } catch {
      // Ignore transient network errors on initial stats load
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const fetchSyncStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/sheets/status');
      if (res.ok) {
        const data = (await res.json()) as SheetSyncStatus;
        setSyncStatus(data);
      }
    } catch {
      // Ignore transient errors
    }
  }, []);

  const fetchMyAssessments = useCallback(async (authToken: string) => {
    setLoadingHistory(true);
    try {
      const res = await fetch('/api/assessments/my', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMyAssessments(Array.isArray(data.assessments) ? data.assessments : []);
      }
    } catch {
      // Ignore transient errors
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardStats();
    fetchSyncStatus();
  }, [fetchDashboardStats, fetchSyncStatus]);

  const handleAuthSuccess = (authToken: string, loggedMember: Member, notice?: string) => {
    setToken(authToken);
    setMember(loggedMember);
    setActiveTab('assessment');
    fetchMyAssessments(authToken);
    fetchDashboardStats();
    fetchSyncStatus();
    if (notice) showToast(notice);
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Proceed with local logout
      }
    }
    setToken(null);
    setMember(null);
    setMyAssessments([]);
    setPublicTab('auth');
    showToast('ออกจากระบบเรียบร้อยแล้ว');
  };

  const handleAssessmentSaved = (log: AssessmentLog, sheetSyncMessage?: string) => {
    setMyAssessments((prev) => [log, ...prev]);
    fetchDashboardStats();
    fetchSyncStatus();
    showToast(sheetSyncMessage || 'บันทึกผลการประเมินเรียบร้อยแล้ว');
  };

  return (
    <div className="pastel-canvas flex min-h-screen flex-col text-[#3a232e]">
      {/* Top Navigation Bar (3-Zone Contract) */}
      <header className="sticky top-0 z-30 border-b-2 border-pink-100 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-6">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => (member ? setActiveTab('assessment') : setPublicTab('auth'))}
            className="font-display text-lg font-bold tracking-tight text-[#b91c62] whitespace-nowrap shrink-0 cursor-pointer"
          >
            StudentCare 8Q
          </button>

          {/* Zone 2: Single-line navigation links */}
          {member ? (
            <nav className="hidden items-center gap-6 text-sm font-semibold text-[#5c3d4b] md:flex">
              <button
                type="button"
                onClick={() => setActiveTab('assessment')}
                className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors hover:text-pink-700 ${
                  activeTab === 'assessment' ? 'text-pink-700 underline underline-offset-8 decoration-2' : ''
                }`}
              >
                ทำแบบประเมิน
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors hover:text-pink-700 ${
                  activeTab === 'history' ? 'text-pink-700 underline underline-offset-8 decoration-2' : ''
                }`}
              >
                ประวัติและเกณฑ์
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('dashboard');
                  fetchDashboardStats();
                }}
                className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors hover:text-pink-700 ${
                  activeTab === 'dashboard' ? 'text-pink-700 underline underline-offset-8 decoration-2' : ''
                }`}
              >
                สถิติภาพรวม
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('sheets');
                  fetchSyncStatus();
                }}
                className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors hover:text-pink-700 ${
                  activeTab === 'sheets' ? 'text-pink-700 underline underline-offset-8 decoration-2' : ''
                }`}
              >
                ชีต Member &amp; ASSESSMENT
              </button>
            </nav>
          ) : (
            <nav className="hidden items-center gap-6 text-sm font-semibold text-[#5c3d4b] md:flex">
              <button
                type="button"
                onClick={() => setPublicTab('auth')}
                className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors hover:text-pink-700 ${
                  publicTab === 'auth' ? 'text-pink-700 underline underline-offset-8 decoration-2' : ''
                }`}
              >
                เข้าสู่ระบบ / สมัครสมาชิก
              </button>
              <button
                type="button"
                onClick={() => setPublicTab('criteria')}
                className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors hover:text-pink-700 ${
                  publicTab === 'criteria' ? 'text-pink-700 underline underline-offset-8 decoration-2' : ''
                }`}
              >
                เกณฑ์คะแนน 8Q
              </button>
              <button
                type="button"
                onClick={() => {
                  setPublicTab('dashboard');
                  fetchDashboardStats();
                }}
                className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors hover:text-pink-700 ${
                  publicTab === 'dashboard' ? 'text-pink-700 underline underline-offset-8 decoration-2' : ''
                }`}
              >
                สถิติการประเมิน
              </button>
            </nav>
          )}

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            {member ? (
              <TactileButton variant="cream" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4 text-pink-700" />
                <span>ออกจากระบบ</span>
              </TactileButton>
            ) : (
              <a href="tel:1323">
                <TactileButton variant="yellow" size="sm">
                  <PhoneCall className="h-4 w-4" />
                  <span>สายด่วน 1323</span>
                </TactileButton>
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="mx-auto mt-4 w-full max-w-4xl px-4">
          <div
            role="status"
            className="rounded-2xl border-2 border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm font-semibold text-[#4a3207] shadow-sm"
          >
            {toast}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 sm:py-8 md:pb-10">
        {!member ? (
          <>
            {/* Mobile view switcher when logged out */}
            <div className="mb-5 grid grid-cols-3 gap-2 md:hidden">
              <TactileButton
                variant={publicTab === 'auth' ? 'pink' : 'cream'}
                size="sm"
                fullWidth
                onClick={() => setPublicTab('auth')}
              >
                <span>เข้าสู่ระบบ</span>
              </TactileButton>
              <TactileButton
                variant={publicTab === 'criteria' ? 'yellow' : 'cream'}
                size="sm"
                fullWidth
                onClick={() => setPublicTab('criteria')}
              >
                <span>เกณฑ์ 8Q</span>
              </TactileButton>
              <TactileButton
                variant={publicTab === 'dashboard' ? 'pink' : 'cream'}
                size="sm"
                fullWidth
                onClick={() => {
                  setPublicTab('dashboard');
                  fetchDashboardStats();
                }}
              >
                <span>สถิติ</span>
              </TactileButton>
            </div>

            {publicTab === 'auth' && <AuthSection onAuthSuccess={handleAuthSuccess} />}

            {publicTab === 'dashboard' && (
              <DashboardStatsView
                stats={dashboardStats}
                loading={loadingStats}
                onRefresh={fetchDashboardStats}
              />
            )}

            {publicTab === 'criteria' && (
              <div className="mx-auto max-w-5xl space-y-6">
                <div className="rounded-3xl border-2 border-amber-200 bg-white p-6 sm:p-8">
                  <h1 className="text-2xl font-bold text-[#3a232e]">
                    เกณฑ์การให้คะแนนและการแปรผลแบบประเมิน 8Q
                  </h1>
                  <p className="mt-2 rounded-2xl border border-pink-100 bg-[#fff9fb] px-4 py-3 font-mono text-xs font-semibold text-[#4f3340] sm:text-sm">
                    คะแนนรวม = ข้อ1 + ข้อ2 + ข้อ3 + ข้อ3.1 + ข้อ4 + ข้อ5 + ข้อ6 + ข้อ7 + ข้อ8 (เต็ม 52 คะแนน)
                  </p>

                  <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="overflow-x-auto lg:col-span-7">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b-2 border-amber-100 text-xs font-semibold text-[#6b4b59]">
                            <th className="py-2 pr-2">ข้อ</th>
                            <th className="py-2 pr-2">คำถาม (กรมสุขภาพจิต)</th>
                            <th className="py-2 pr-2 text-right">ไม่มี</th>
                            <th className="py-2 text-right">มี</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-pink-50">
                          {QUESTIONS_8Q.map((q) => (
                            <tr key={q.id}>
                              <td className="py-2.5 pr-2 font-semibold whitespace-nowrap text-pink-700">
                                {q.numberLabel}
                              </td>
                              <td className="py-2.5 pr-2 text-[#3a232e]">{q.text}</td>
                              <td className="py-2.5 pr-2 text-right font-mono tabular-nums">0</td>
                              <td className="py-2.5 text-right font-mono font-bold tabular-nums text-pink-700">
                                {q.yesScore}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="space-y-3 lg:col-span-5">
                      {RISK_CRITERIA.map((tier) => (
                        <div
                          key={tier.level}
                          className="rounded-2xl border border-pink-100 bg-[#fffaf7] p-4"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold text-pink-700">
                              {tier.scoreRange}
                            </span>
                            <span aria-hidden="true" className="text-xl">
                              {tier.emoji}
                            </span>
                          </div>
                          <div className="mt-1 text-sm font-bold text-[#3a232e]">
                            {tier.label}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#5c3d4b]">
                            {tier.summary}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex justify-center">
                    <TactileButton variant="pink" size="md" onClick={() => setPublicTab('auth')}>
                      <span>เข้าสู่ระบบ / สมัครสมาชิกเพื่อทำแบบประเมิน</span>
                    </TactileButton>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            {activeTab === 'assessment' && (
              <AssessmentWizard
                member={member}
                token={token!}
                onAssessmentSaved={handleAssessmentSaved}
                onViewHistory={() => setActiveTab('history')}
              />
            )}

            {activeTab === 'history' && (
              <HistoryAndCriteria
                member={member}
                assessments={myAssessments}
                loading={loadingHistory}
                onStartAssessment={() => setActiveTab('assessment')}
              />
            )}

            {activeTab === 'dashboard' && (
              <DashboardStatsView
                stats={dashboardStats}
                loading={loadingStats}
                onRefresh={fetchDashboardStats}
              />
            )}

            {activeTab === 'sheets' && (
              <GoogleSheetsView
                token={token!}
                member={member}
                assessments={myAssessments}
                syncStatus={syncStatus}
                onRefreshSync={async () => {
                  await fetchSyncStatus();
                  if (token) await fetchMyAssessments(token);
                  await fetchDashboardStats();
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Thumb Navigation Bar (when logged in, <= 15% mobile height) */}
      {member && (
        <nav
          aria-label="เมนูหลักบนมือถือ"
          className="fixed bottom-0 left-0 right-0 z-40 border-t-2 border-pink-100 bg-white/95 px-2 py-1.5 backdrop-blur-md md:hidden"
        >
          <div className="grid grid-cols-4 gap-1.5">
            <TactileButton
              variant={activeTab === 'assessment' ? 'pink' : 'cream'}
              size="sm"
              fullWidth
              onClick={() => setActiveTab('assessment')}
              className="flex-col gap-0.5 py-1.5 text-[11px]"
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>ประเมิน</span>
            </TactileButton>

            <TactileButton
              variant={activeTab === 'history' ? 'yellow' : 'cream'}
              size="sm"
              fullWidth
              onClick={() => setActiveTab('history')}
              className="flex-col gap-0.5 py-1.5 text-[11px]"
            >
              <History className="h-4 w-4" />
              <span>ประวัติ</span>
            </TactileButton>

            <TactileButton
              variant={activeTab === 'dashboard' ? 'pink' : 'cream'}
              size="sm"
              fullWidth
              onClick={() => {
                setActiveTab('dashboard');
                fetchDashboardStats();
              }}
              className="flex-col gap-0.5 py-1.5 text-[11px]"
            >
              <BarChart3 className="h-4 w-4" />
              <span>สถิติ</span>
            </TactileButton>

            <TactileButton
              variant={activeTab === 'sheets' ? 'yellow' : 'cream'}
              size="sm"
              fullWidth
              onClick={() => {
                setActiveTab('sheets');
                fetchSyncStatus();
              }}
              className="flex-col gap-0.5 py-1.5 text-[11px]"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>ชีตข้อมูล</span>
            </TactileButton>
          </div>
        </nav>
      )}

      {/* Footer */}
      <footer className="border-t border-pink-100 bg-white/80 py-5 pb-20 text-center text-xs text-[#6b4b59] md:pb-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <span className="font-semibold text-[#3a232e]">
            พัฒนาโดย ณิชาบูล 010 และ นันทาวดี 021
          </span>
          <span>
            แบบประเมินความเสี่ยงต่อการฆ่าตัวตาย (8Q) กรมสุขภาพจิต · สายด่วนสุขภาพจิต 1323
          </span>
        </div>
      </footer>
    </div>
  );
}
