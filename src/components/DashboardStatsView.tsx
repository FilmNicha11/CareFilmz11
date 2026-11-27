import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  ClipboardCheck,
  GraduationCap,
  RefreshCw,
  Search,
  TrendingUp,
  Users,
} from 'lucide-react';
import { RISK_CRITERIA } from '../data/questions8q';
import { DashboardStats, RiskLevel } from '../types/assessment';
import { TactileButton } from './TactileButton';

interface DashboardStatsViewProps {
  stats: DashboardStats | null;
  loading: boolean;
  onRefresh: () => void;
}

export function DashboardStatsView({ stats, loading, onRefresh }: DashboardStatsViewProps) {
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [hoveredLevel, setHoveredLevel] = useState<RiskLevel | null>(null);

  const total = stats?.totalAssessments || 0;

  const riskSegments: Array<{
    level: RiskLevel;
    label: string;
    shortLabel: string;
    range: string;
    emoji: string;
    colorHex: string;
    barClass: string;
    textClass: string;
    count: number;
    pct: number;
  }> = useMemo(() => {
    const dist = stats?.distribution ?? { none: 0, mild: 0, moderate: 0, severe: 0 };
    const makePct = (n: number) => (total > 0 ? Number(((n / total) * 100).toFixed(1)) : 0);
    return [
      {
        level: 'none',
        label: 'ไม่มีแนวโน้ม (0 คะแนน)',
        shortLabel: 'ไม่มีแนวโน้ม',
        range: '0',
        emoji: '😊',
        colorHex: '#34d399',
        barClass: 'bg-emerald-400',
        textClass: 'text-emerald-700',
        count: dist.none,
        pct: makePct(dist.none),
      },
      {
        level: 'mild',
        label: 'ระดับน้อย (1–8 คะแนน)',
        shortLabel: 'ระดับน้อย',
        range: '1–8',
        emoji: '🌤️',
        colorHex: '#fbbf24',
        barClass: 'bg-amber-400',
        textClass: 'text-amber-700',
        count: dist.mild,
        pct: makePct(dist.mild),
      },
      {
        level: 'moderate',
        label: 'ระดับปานกลาง (9–16 คะแนน)',
        shortLabel: 'ระดับปานกลาง',
        range: '9–16',
        emoji: '🧡',
        colorHex: '#fb923c',
        barClass: 'bg-orange-400',
        textClass: 'text-orange-700',
        count: dist.moderate,
        pct: makePct(dist.moderate),
      },
      {
        level: 'severe',
        label: 'ระดับรุนแรง (17–52 คะแนน)',
        shortLabel: 'ระดับรุนแรง',
        range: '17–52',
        emoji: '🆘',
        colorHex: '#f43f5e',
        barClass: 'bg-rose-500',
        textClass: 'text-rose-700',
        count: dist.severe,
        pct: makePct(dist.severe),
      },
    ];
  }, [stats, total]);

  // SVG Donut geometry
  const donutRadius = 62;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutArcs = useMemo(() => {
    let accumulated = 0;
    return riskSegments.map((seg) => {
      const fraction = total > 0 ? seg.count / total : 0;
      const strokeLength = fraction * donutCircumference;
      const dashOffset = -accumulated;
      accumulated += strokeLength;
      return {
        ...seg,
        strokeLength,
        dashOffset,
      };
    });
  }, [riskSegments, total, donutCircumference]);

  const filteredLogs = useMemo(() => {
    if (!stats?.recentLogs) return [];
    return stats.recentLogs.filter((item) => {
      if (riskFilter !== 'all' && item.risk_level !== riskFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        return (
          item.log_id.toLowerCase().includes(q) ||
          item.course.toLowerCase().includes(q) ||
          item.result_text.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [stats?.recentLogs, riskFilter, searchTerm]);

  const dailyTrend = stats?.dailyTrend ?? [];
  const maxDailyCount = Math.max(1, ...dailyTrend.map((d) => d.count));

  const questionStats = stats?.questionStats ?? [];
  const maxQuestionYes = Math.max(1, ...questionStats.map((q) => q.yesCount));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 border-pink-200 bg-white p-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-pink-700">
            <BarChart3 className="h-4 w-4" />
            <span>ภาพรวมสถิติการคัดกรอง 8Q (ข้อมูลรวมแบบไม่เปิดเผยตัวตน)</span>
          </div>
          <h2 className="mt-1 text-2xl font-bold text-[#3a232e]">
            แดชบอร์ดสถิติภาพรวมแบบครบถ้วน
          </h2>
          <p className="mt-1 text-xs text-[#6b4b59]">
            แสดงจำนวนผู้ลงทะเบียน อัตราการประเมิน สัดส่วนระดับความเสี่ยง แนวโน้มรายวัน และสถิติรายข้อ Q1–Q8
          </p>
        </div>

        <TactileButton variant="yellow" size="sm" onClick={onRefresh} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'กำลังโหลด...' : 'อัปเดตสถิติล่าสุด'}</span>
        </TactileButton>
      </div>

      {/* 6 Comprehensive KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-3xl border-2 border-pink-200 bg-gradient-to-br from-white to-[#fff0f6] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6b4b59]">
            <span>สมาชิกทั้งหมด</span>
            <Users className="h-4 w-4 text-pink-600" />
          </div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#3a232e]">
            {stats?.totalMembers ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#7b5b69]">คน (ชีต Member)</div>
        </div>

        <div className="rounded-3xl border-2 border-amber-200 bg-gradient-to-br from-white to-[#fefce8] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6b4b59]">
            <span>ผู้เข้าประเมินแล้ว</span>
            <GraduationCap className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#4a3207]">
            {stats?.assessedMembersCount ?? 0}
          </div>
          <div className="mt-1 font-mono text-xs text-amber-800 tabular-nums">
            อัตรา {stats?.participationRate ?? 0}% ของสมาชิก
          </div>
        </div>

        <div className="rounded-3xl border-2 border-pink-200 bg-gradient-to-br from-white to-[#fff0f6] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6b4b59]">
            <span>จำนวนประเมินรวม</span>
            <ClipboardCheck className="h-4 w-4 text-pink-600" />
          </div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#3a232e]">
            {stats?.totalAssessments ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#7b5b69]">ครั้ง (ชีต ASSESSMENT)</div>
        </div>

        <div className="rounded-3xl border-2 border-amber-200 bg-gradient-to-br from-white to-[#fefce8] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6b4b59]">
            <span>คะแนนเฉลี่ยรวม</span>
            <Activity className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-pink-700">
            {stats?.averageScore ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#7b5b69]">เต็ม 52 คะแนน</div>
        </div>

        <div className="rounded-3xl border-2 border-pink-200 bg-gradient-to-br from-white to-[#fff0f6] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6b4b59]">
            <span>ต่ำสุด – สูงสุด</span>
            <Award className="h-4 w-4 text-pink-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#3a232e]">
            {stats?.minScore ?? 0} – {stats?.maxScore ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#7b5b69]">ช่วงคะแนนที่พบ</div>
        </div>

        <div className="rounded-3xl border-2 border-rose-200 bg-gradient-to-br from-white to-[#fff1f2] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-rose-800">
            <span>กลุ่มเฝ้าระวัง (&ge;9)</span>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-rose-700">
            {stats?.highRiskCount ?? 0}
          </div>
          <div className="mt-1 font-mono text-xs text-rose-700 tabular-nums">
            รุนแรง (&ge;17): {stats?.urgentCount ?? 0} ครั้ง
          </div>
        </div>
      </div>

      {/* Row 1 Charts: Risk Donut Chart + Daily Trend Combo Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Donut Chart: Risk Distribution */}
        <div className="rounded-3xl border-2 border-pink-200 bg-white p-6 lg:col-span-5">
          <h3 className="text-lg font-bold text-[#3a232e]">
            กราฟสัดส่วนระดับความเสี่ยง 4 ระดับ
          </h3>
          <p className="mt-0.5 text-xs text-[#6b4b59]">
            ชี้ที่ส่วนของกราฟหรือแถบเพื่อดูจำนวนและเปอร์เซ็นต์
          </p>

          <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row lg:flex-col xl:flex-row">
            <div className="relative h-44 w-44 shrink-0">
              <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" role="img" aria-label="กราฟวงกลมสัดส่วนระดับความเสี่ยง">
                <circle
                  cx="80"
                  cy="80"
                  r={donutRadius}
                  fill="none"
                  stroke="#fdf2f8"
                  strokeWidth="22"
                />
                {total > 0 &&
                  donutArcs.map((arc) =>
                    arc.strokeLength > 0 ? (
                      <circle
                        key={arc.level}
                        cx="80"
                        cy="80"
                        r={donutRadius}
                        fill="none"
                        stroke={arc.colorHex}
                        strokeWidth={hoveredLevel === arc.level ? 26 : 22}
                        strokeDasharray={`${arc.strokeLength} ${donutCircumference}`}
                        strokeDashoffset={arc.dashOffset}
                        className="cursor-pointer transition-all duration-200"
                        onMouseEnter={() => setHoveredLevel(arc.level)}
                        onMouseLeave={() => setHoveredLevel(null)}
                      />
                    ) : null
                  )}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                {hoveredLevel ? (
                  <>
                    <span className="text-xl" aria-hidden="true">
                      {riskSegments.find((s) => s.level === hoveredLevel)?.emoji}
                    </span>
                    <span className="font-mono text-xl font-bold tabular-nums text-[#3a232e]">
                      {riskSegments.find((s) => s.level === hoveredLevel)?.pct}%
                    </span>
                    <span className="text-[11px] font-semibold text-[#6b4b59]">
                      {riskSegments.find((s) => s.level === hoveredLevel)?.shortLabel}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-mono text-2xl font-bold tabular-nums text-[#3a232e]">
                      {total}
                    </span>
                    <span className="text-xs font-medium text-[#6b4b59]">ครั้งทั้งหมด</span>
                  </>
                )}
              </div>
            </div>

            <div className="w-full flex-1 space-y-3">
              {riskSegments.map((seg) => (
                <div
                  key={seg.level}
                  onMouseEnter={() => setHoveredLevel(seg.level)}
                  onMouseLeave={() => setHoveredLevel(null)}
                  className="space-y-1 rounded-xl p-1.5 transition-colors hover:bg-[#fff9fb]"
                >
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-semibold text-[#3a232e]">
                      <span className="mr-1.5" aria-hidden="true">
                        {seg.emoji}
                      </span>
                      {seg.shortLabel} ({seg.range})
                    </span>
                    <span className={`font-mono text-xs font-bold tabular-nums ${seg.textClass}`}>
                      {seg.count} ({seg.pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-pink-50">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${seg.barClass}`}
                      style={{ width: `${seg.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Daily Trend Combo Chart */}
        <div className="rounded-3xl border-2 border-amber-200 bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-bold text-[#3a232e]">
                <TrendingUp className="h-5 w-5 text-pink-600" />
                <span>กราฟแนวโน้มการประเมินและคะแนนเฉลี่ยรายวัน</span>
              </h3>
              <p className="mt-0.5 text-xs text-[#6b4b59]">
                แท่งชมพู: จำนวนครั้งที่ประเมิน · เส้นเหลือง-ชมพู: คะแนนเฉลี่ยรายวัน (0–52)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-pink-700">
                <span className="inline-block h-2.5 w-2.5 rounded-xs bg-pink-400" />
                จำนวนครั้ง
              </span>
              <span className="inline-flex items-center gap-1.5 text-amber-700">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500" />
                คะแนนเฉลี่ย
              </span>
            </div>
          </div>

          {dailyTrend.length === 0 ? (
            <div className="mt-6 flex h-52 items-center justify-center rounded-2xl border border-dashed border-amber-200 bg-[#fffdf5] text-sm text-[#6b4b59]">
              ยังไม่มีข้อมูลรายวัน (เมื่อนักศึกษาทำแบบประเมิน กราฟแนวโน้มจะแสดงที่นี่ทันที)
            </div>
          ) : (
            <div className="mt-4 w-full overflow-x-auto">
              <svg
                viewBox="0 0 640 210"
                className="h-52 w-full min-w-[460px]"
                role="img"
                aria-label="กราฟแนวโน้มการประเมินรายวัน"
              >
                {/* Horizontal grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                  const y = 165 - frac * 135;
                  return (
                    <line
                      key={frac}
                      x1="40"
                      y1={y}
                      x2="605"
                      y2={y}
                      stroke="#fce7f3"
                      strokeWidth="1"
                    />
                  );
                })}

                {/* Bars for count */}
                {dailyTrend.map((d, idx) => {
                  const step = 540 / Math.max(1, dailyTrend.length);
                  const barW = Math.min(34, Math.max(14, step * 0.45));
                  const cx = 56 + idx * step + step / 2 - barW / 2;
                  const barH = (d.count / maxDailyCount) * 125;
                  const y = 165 - barH;
                  return (
                    <g key={d.date}>
                      <rect
                        x={cx}
                        y={y}
                        width={barW}
                        height={Math.max(4, barH)}
                        rx="6"
                        fill="#f472b6"
                        opacity="0.78"
                      />
                      <text
                        x={cx + barW / 2}
                        y={y - 5}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#be185d"
                        fontFamily="monospace"
                      >
                        {d.count}
                      </text>
                      <text
                        x={cx + barW / 2}
                        y="185"
                        textAnchor="middle"
                        fontSize="10"
                        fill="#6b4b59"
                        fontFamily="monospace"
                      >
                        {d.date.slice(5)}
                      </text>
                    </g>
                  );
                })}

                {/* Line for average score (scaled 0..52) */}
                {dailyTrend.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#eab308"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={dailyTrend
                      .map((d, idx) => {
                        const step = 540 / Math.max(1, dailyTrend.length);
                        const x = 56 + idx * step + step / 2;
                        const y = 165 - (d.avgScore / 52) * 130;
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                )}

                {dailyTrend.map((d, idx) => {
                  const step = 540 / Math.max(1, dailyTrend.length);
                  const x = 56 + idx * step + step / 2;
                  const y = 165 - (d.avgScore / 52) * 130;
                  return (
                    <g key={`pt-${d.date}`}>
                      <circle cx={x} cy={y} r="5" fill="#ffffff" stroke="#ca8a04" strokeWidth="2.5" />
                      <text
                        x={x}
                        y={Math.max(14, y - 9)}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#92400e"
                        fontFamily="monospace"
                      >
                        {d.avgScore}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Question Frequency Bar Chart (Q1 - Q8) + Course & Prefix Stats */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Question Prevalence Bar Chart */}
        <div className="rounded-3xl border-2 border-pink-200 bg-white p-6 lg:col-span-6">
          <h3 className="text-lg font-bold text-[#3a232e]">
            กราฟวิเคราะห์ความถี่รายข้อคำถาม 8Q (Q1 – Q8)
          </h3>
          <p className="mt-0.5 text-xs text-[#6b4b59]">
            แสดงจำนวนและร้อยละของผู้ที่ตอบ &ldquo;มี&rdquo; (หรือควบคุมไม่ได้ในข้อ 3.1) ในแต่ละข้อ
          </p>

          <div className="mt-4 space-y-3">
            {questionStats.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#6b4b59]">
                ยังไม่มีข้อมูลคำตอบรายข้อ
              </p>
            ) : (
              questionStats.map((q) => {
                const barWidth =
                  total > 0 ? Math.max(q.yesCount > 0 ? 6 : 0, (q.yesCount / maxQuestionYes) * 100) : 0;
                return (
                  <div key={q.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-[#3a232e]">
                        <span className="font-mono text-pink-700">{q.label}</span> · {q.shortTitle}{' '}
                        <span className="font-mono text-[#7b5b69]">(น้ำหนัก {q.weight})</span>
                      </span>
                      <span className="shrink-0 font-mono font-bold tabular-nums text-pink-700">
                        {q.yesCount} ครั้ง ({q.yesPercent}%)
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-pink-50">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-pink-400 to-amber-400 transition-all duration-500"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Course & Prefix Breakdown */}
        <div className="space-y-6 lg:col-span-6">
          {/* Course Breakdown */}
          <div className="rounded-3xl border-2 border-amber-200 bg-white p-6">
            <h3 className="text-lg font-bold text-[#3a232e]">สถิติแยกตามหลักสูตร / สาขาวิชา</h3>
            {!stats || stats.courseBreakdown.length === 0 ? (
              <p className="mt-4 text-sm text-[#6b4b59]">
                ยังไม่มีข้อมูลการลงทะเบียนหรือการประเมินในขณะนี้
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b-2 border-amber-100 text-xs font-semibold text-[#6b4b59]">
                      <th className="py-2 pr-3">หลักสูตร / สาขาวิชา</th>
                      <th className="py-2 pr-3 text-right">สมาชิก</th>
                      <th className="py-2 pr-3 text-right">ประเมิน</th>
                      <th className="py-2 pr-3 text-right">เฉลี่ย</th>
                      <th className="py-2 text-right">เสี่ยง &ge;9</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-50">
                    {stats.courseBreakdown.map((c) => (
                      <tr key={c.course}>
                        <td className="py-2.5 pr-3 font-medium text-[#3a232e]">{c.course}</td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#5c3d4b]">
                          {c.members}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#5c3d4b]">
                          {c.assessments}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono font-bold tabular-nums text-pink-700">
                          {c.avgScore}
                        </td>
                        <td className="py-2.5 text-right font-mono font-bold tabular-nums text-rose-700">
                          {c.highRiskCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Prefix Breakdown */}
          <div className="rounded-3xl border-2 border-pink-200 bg-white p-6">
            <h3 className="text-lg font-bold text-[#3a232e]">สถิติแยกตามคำนำหน้าชื่อ</h3>
            {!stats || stats.prefixBreakdown.length === 0 ? (
              <p className="mt-3 text-sm text-[#6b4b59]">ยังไม่มีข้อมูลสมาชิก</p>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {stats.prefixBreakdown.map((p) => (
                  <div
                    key={p.prefix}
                    className="rounded-2xl border border-pink-100 bg-[#fff9fb] p-3.5"
                  >
                    <div className="text-sm font-bold text-[#3a232e]">{p.prefix}</div>
                    <div className="mt-1 flex items-baseline justify-between text-xs text-[#6b4b59]">
                      <span>สมาชิก</span>
                      <span className="font-mono font-bold tabular-nums text-[#3a232e]">
                        {p.members} คน
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-baseline justify-between text-xs text-[#6b4b59]">
                      <span>ประเมิน</span>
                      <span className="font-mono font-bold tabular-nums text-[#3a232e]">
                        {p.assessments} ครั้ง
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-baseline justify-between text-xs text-[#6b4b59]">
                      <span>คะแนนเฉลี่ย</span>
                      <span className="font-mono font-bold tabular-nums text-pink-700">
                        {p.avgScore}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filterable Recent Anonymized Logs */}
      <div className="rounded-3xl border-2 border-pink-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-pink-100 pb-4 lg:flex-row lg:items-center">
          <div>
            <h3 className="text-lg font-bold text-[#3a232e]">
              ตารางรายการประเมินล่าสุด ({filteredLogs.length} รายการ)
            </h3>
            <p className="text-xs text-[#6b4b59]">
              แสดงผลแบบไม่เปิดเผยชื่อและรหัสนักศึกษาเพื่อรักษาความลับผู้ประเมิน
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-pink-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ค้นหารหัสประเมิน หรือสาขา..."
                className="rounded-2xl border-2 border-pink-200 bg-[#fff9fb] py-2 pl-9 pr-3 text-xs text-[#3a232e] focus:border-pink-400 focus:outline-none sm:w-56"
              />
            </div>

            <TactileButton
              variant={riskFilter === 'all' ? 'pink' : 'cream'}
              size="sm"
              onClick={() => setRiskFilter('all')}
            >
              <span>ทั้งหมด</span>
            </TactileButton>
            <TactileButton
              variant={riskFilter === 'none' ? 'yellow' : 'cream'}
              size="sm"
              onClick={() => setRiskFilter('none')}
            >
              <span>ปกติ</span>
            </TactileButton>
            <TactileButton
              variant={riskFilter === 'mild' ? 'yellow' : 'cream'}
              size="sm"
              onClick={() => setRiskFilter('mild')}
            >
              <span>น้อย</span>
            </TactileButton>
            <TactileButton
              variant={riskFilter === 'moderate' ? 'pink' : 'cream'}
              size="sm"
              onClick={() => setRiskFilter('moderate')}
            >
              <span>ปานกลาง</span>
            </TactileButton>
            <TactileButton
              variant={riskFilter === 'severe' ? 'crisis' : 'cream'}
              size="sm"
              onClick={() => setRiskFilter('severe')}
            >
              <span>รุนแรง</span>
            </TactileButton>
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#6b4b59]">
            ไม่พบรายการประเมินที่ตรงกับตัวกรองในขณะนี้
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b-2 border-pink-100 text-xs font-semibold text-[#6b4b59]">
                  <th className="py-2.5 pr-3">รหัสอ้างอิง</th>
                  <th className="py-2.5 pr-3">วันเวลาที่ประเมิน</th>
                  <th className="py-2.5 pr-3">หลักสูตร / สาขาวิชา</th>
                  <th className="py-2.5 pr-3 text-right">คะแนนรวม</th>
                  <th className="py-2.5">ผลการแปรระดับความเสี่ยง</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-50">
                {filteredLogs.map((item) => {
                  const emoji =
                    RISK_CRITERIA.find((r) => r.level === item.risk_level)?.emoji ?? '😊';
                  return (
                    <tr key={item.log_id} className="hover:bg-[#fff9fb]">
                      <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-[#3a232e]">
                        {item.log_id}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-xs tabular-nums text-[#5c3d4b]">
                        {item.date_time}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-[#5c3d4b]">{item.course}</td>
                      <td className="py-2.5 pr-3 text-right font-mono font-bold tabular-nums text-pink-700">
                        {item.total_score} / 52
                      </td>
                      <td className="py-2.5 text-xs font-semibold text-[#3a232e]">
                        <span className="mr-1.5" aria-hidden="true">
                          {emoji}
                        </span>
                        {item.result_text}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
