import React, { useState } from 'react';
import { BookOpenCheck, Eye, Lock, ClipboardList, X, ArrowRight } from 'lucide-react';
import { QUESTIONS_8Q, RISK_CRITERIA } from '../data/questions8q';
import { AssessmentLog, Member } from '../types/assessment';
import { formatDobDisplay } from '../utils/dateThai';
import { TactileButton } from './TactileButton';

interface HistoryAndCriteriaProps {
  member: Member;
  assessments: AssessmentLog[];
  loading: boolean;
  onStartAssessment: () => void;
}

export function HistoryAndCriteria({
  member,
  assessments,
  loading,
  onStartAssessment,
}: HistoryAndCriteriaProps) {
  const [selectedLog, setSelectedLog] = useState<AssessmentLog | null>(null);

  const emojiForLevel = (level: AssessmentLog['risk_level']) =>
    RISK_CRITERIA.find((r) => r.level === level)?.emoji ?? '😊';

  const badgeTextColor = (level: AssessmentLog['risk_level']) => {
    switch (level) {
      case 'none':
        return 'text-emerald-700';
      case 'mild':
        return 'text-amber-700';
      case 'moderate':
        return 'text-orange-700';
      case 'severe':
        return 'text-rose-700';
    }
  };

  // Prepare chronological chart points (oldest -> newest)
  const chartPoints = [...assessments].slice(0, 12).reverse();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Member Profile Card (DOB Locked Read-Only) */}
      <div className="rounded-3xl border-2 border-pink-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="text-xs font-semibold text-pink-700">ข้อมูลสมาชิก (ชีต Member)</div>
            <h2 className="mt-1 text-xl font-bold text-[#3a232e]">
              {member.prefix}
              {member.name} {member.lname}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#5c3d4b]">
              <span className="font-mono font-semibold">รหัส {member.st_id}</span>
              <span aria-hidden="true">·</span>
              <span>{member.course}</span>
              <span aria-hidden="true">·</span>
              <span>{member.email}</span>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-[#4a3207]">
              <Lock className="h-3.5 w-3.5 text-amber-700" />
              <span>วันเกิด (ห้ามแก้ไข):</span>
              <span className="font-mono font-bold">
                {member.dob} ({formatDobDisplay(member.dob)})
              </span>
            </div>
            <TactileButton variant="pink" size="sm" onClick={onStartAssessment}>
              <span>ทำแบบประเมิน 8Q ใหม่</span>
              <ArrowRight className="h-4 w-4" />
            </TactileButton>
          </div>
        </div>
      </div>

      {/* Personal History + Score Trend Chart */}
      <div className="rounded-3xl border-2 border-pink-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ClipboardList className="h-5 w-5 text-pink-600" />
            <h3 className="text-lg font-bold text-[#3a232e]">
              ประวัติผลการประเมินรายบุคคล ({assessments.length} ครั้ง)
            </h3>
          </div>
          <span className="text-xs text-[#6b4b59]">ข้อมูลเรียงจากครั้งล่าสุด</span>
        </div>

        {loading ? (
          <div className="mt-6 space-y-3">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-12 animate-pulse rounded-2xl bg-pink-50" />
            ))}
          </div>
        ) : assessments.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-pink-200 bg-[#fff9fb] p-8 text-center">
            <p className="text-sm font-medium text-[#5c3d4b]">
              ยังไม่มีประวัติการทำแบบประเมินสำหรับรหัสนักศึกษา {member.st_id}
            </p>
            <div className="mt-4">
              <TactileButton variant="yellow" size="md" onClick={onStartAssessment}>
                <span>เริ่มทำแบบประเมินครั้งแรก</span>
              </TactileButton>
            </div>
          </div>
        ) : (
          <>
            {/* Score Trend SVG Chart */}
            {chartPoints.length > 1 && (
              <div className="mt-5 rounded-2xl border border-amber-200 bg-[#fffdf4] p-4">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#5c3d4b]">
                  <span>แนวโน้มคะแนนความเสี่ยง (0 – 52 คะแนน)</span>
                  <span className="font-mono text-pink-700">
                    ล่าสุด: {chartPoints[chartPoints.length - 1].total_score} คะแนน
                  </span>
                </div>
                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox="0 0 640 160"
                    className="h-40 w-full min-w-[420px]"
                    role="img"
                    aria-label="กราฟแนวโน้มคะแนนแบบประเมิน 8Q"
                  >
                    {/* Risk bands */}
                    <rect x="36" y="10" width="584" height="82" fill="#ffe4e6" opacity="0.4" />
                    <rect x="36" y="92" width="584" height="22" fill="#ffedd5" opacity="0.55" />
                    <rect x="36" y="114" width="584" height="20" fill="#fef9c3" opacity="0.65" />
                    <rect x="36" y="134" width="584" height="8" fill="#dcfce7" opacity="0.8" />

                    {/* Y Axis Labels */}
                    <text x="8" y="18" fontSize="10" fill="#6b4b59" fontFamily="monospace">52</text>
                    <text x="8" y="96" fontSize="10" fill="#be123c" fontFamily="monospace">17</text>
                    <text x="12" y="118" fontSize="10" fill="#c2410c" fontFamily="monospace">9</text>
                    <text x="12" y="142" fontSize="10" fill="#15803d" fontFamily="monospace">0</text>

                    {/* Line path */}
                    <polyline
                      fill="none"
                      stroke="#ec4899"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={chartPoints
                        .map((pt, idx) => {
                          const x =
                            chartPoints.length === 1
                              ? 320
                              : 52 + (idx / (chartPoints.length - 1)) * 552;
                          const y = 138 - (pt.total_score / 52) * 124;
                          return `${x},${y}`;
                        })
                        .join(' ')}
                    />

                    {/* Data points */}
                    {chartPoints.map((pt, idx) => {
                      const x =
                        chartPoints.length === 1
                          ? 320
                          : 52 + (idx / (chartPoints.length - 1)) * 552;
                      const y = 138 - (pt.total_score / 52) * 124;
                      return (
                        <g key={pt.log_id}>
                          <circle cx={x} cy={y} r="5.5" fill="#ffffff" stroke="#db2777" strokeWidth="2.5" />
                          <text
                            x={x}
                            y={Math.max(14, y - 10)}
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="700"
                            fill="#3a232e"
                            fontFamily="monospace"
                          >
                            {pt.total_score}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>
            )}

            {/* Personal History Table */}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-pink-100 text-xs font-semibold text-[#6b4b59]">
                    <th className="py-3 pr-3">รหัสประเมิน</th>
                    <th className="py-3 pr-3">วันเวลาที่ประเมิน</th>
                    <th className="py-3 pr-3 text-right">คะแนนรวม</th>
                    <th className="py-3 pr-3">ผลการแปรความเสี่ยง</th>
                    <th className="py-3 text-right">รายละเอียด</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pink-100">
                  {assessments.map((log) => (
                    <tr key={log.log_id} className="hover:bg-[#fff9fb]">
                      <td className="py-3 pr-3 font-mono text-xs font-semibold text-[#3a232e]">
                        {log.log_id}
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs tabular-nums text-[#5c3d4b]">
                        {log.date_time}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono font-bold tabular-nums text-pink-700">
                        {log.total_score} / 52
                      </td>
                      <td className={`py-3 pr-3 text-xs font-semibold ${badgeTextColor(log.risk_level)}`}>
                        <span className="mr-1.5" aria-hidden="true">
                          {emojiForLevel(log.risk_level)}
                        </span>
                        {log.result_text}
                      </td>
                      <td className="py-3 text-right">
                        <TactileButton
                          variant="cream"
                          size="sm"
                          onClick={() => setSelectedLog(log)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>ดูรายข้อ</span>
                        </TactileButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* 8Q Scoring Criteria & Interpretation Reference */}
      <div className="rounded-3xl border-2 border-amber-200 bg-white p-6">
        <div className="flex items-center gap-2.5">
          <BookOpenCheck className="h-5 w-5 text-amber-600" />
          <h3 className="text-lg font-bold text-[#3a232e]">
            เกณฑ์การให้คะแนนและการแปรผลแบบประเมิน 8Q (คะแนนเต็ม 52 คะแนน)
          </h3>
        </div>

        <p className="mt-2 rounded-2xl border border-pink-100 bg-[#fff9fb] px-4 py-2.5 font-mono text-xs font-semibold text-[#4f3340] sm:text-sm">
          สูตรคำนวณคะแนนรวม = ข้อ1 + ข้อ2 + ข้อ3 + ข้อ3.1 + ข้อ4 + ข้อ5 + ข้อ6 + ข้อ7 + ข้อ8
        </p>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="overflow-x-auto lg:col-span-7">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b-2 border-amber-100 text-[#6b4b59]">
                  <th className="py-2 pr-2 font-semibold">ข้อ</th>
                  <th className="py-2 pr-2 font-semibold">คำถามประเมิน</th>
                  <th className="py-2 pr-2 text-right font-semibold">ไม่มี</th>
                  <th className="py-2 text-right font-semibold">มี</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-50">
                {QUESTIONS_8Q.map((q) => (
                  <tr key={q.id}>
                    <td className="py-2 pr-2 font-semibold whitespace-nowrap text-pink-700">
                      {q.numberLabel}
                    </td>
                    <td className="py-2 pr-2 text-[#3a232e]">{q.text}</td>
                    <td className="py-2 pr-2 text-right font-mono tabular-nums text-[#5c3d4b]">
                      0
                    </td>
                    <td className="py-2 text-right font-mono font-bold tabular-nums text-pink-700">
                      {q.yesScore}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 lg:col-span-5">
            <div className="text-sm font-bold text-[#3a232e]">เกณฑ์การแปรผลคะแนนรวม</div>
            {RISK_CRITERIA.map((tier) => (
              <div
                key={tier.level}
                className="rounded-2xl border border-pink-100 bg-[#fffaf7] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-pink-700">
                    {tier.scoreRange}
                  </span>
                  <span aria-hidden="true" className="text-lg">
                    {tier.emoji}
                  </span>
                </div>
                <div className="mt-1 text-sm font-bold text-[#3a232e]">{tier.label}</div>
                <p className="mt-1 text-xs leading-relaxed text-[#5c3d4b]">{tier.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal: View Itemized Assessment Log */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border-2 border-pink-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-pink-100 pb-3">
              <div>
                <div className="font-mono text-xs font-semibold text-pink-700">
                  {selectedLog.log_id} · {selectedLog.date_time}
                </div>
                <h4 className="text-lg font-bold text-[#3a232e]">
                  {emojiForLevel(selectedLog.risk_level)} {selectedLog.result_text}
                </h4>
              </div>
              <TactileButton variant="cream" size="sm" onClick={() => setSelectedLog(null)}>
                <X className="h-4 w-4" />
                <span>ปิด</span>
              </TactileButton>
            </div>

            <div className="mt-4 space-y-2">
              {QUESTIONS_8Q.map((q) => {
                const score = selectedLog[q.id];
                const skipped = q.id === 'q3_1' && selectedLog.q3 === 0;
                return (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-pink-100 bg-[#fff9fb] px-3.5 py-2 text-xs sm:text-sm"
                  >
                    <div className="flex-1">
                      <span className="font-bold text-pink-700">{q.numberLabel}:</span>{' '}
                      <span className="text-[#3a232e]">{q.text}</span>
                    </div>
                    <div className="shrink-0 text-right font-mono font-bold tabular-nums text-[#3a232e]">
                      {skipped ? 'ข้าม (0)' : `${score} คะแนน`}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-amber-50 px-4 py-3 font-bold text-[#4a3207]">
              <span>คะแนนรวมทั้งหมด</span>
              <span className="font-mono text-lg tabular-nums">{selectedLog.total_score} / 52</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
