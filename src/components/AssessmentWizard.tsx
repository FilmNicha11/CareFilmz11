import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  AlertCircle,
  HeartHandshake,
} from 'lucide-react';
import { calculate8QScore, QUESTIONS_8Q } from '../data/questions8q';
import { AssessmentAnswers, AssessmentLog, Member, RiskInterpretation } from '../types/assessment';
import { TactileButton } from './TactileButton';

interface AssessmentWizardProps {
  member: Member;
  token: string;
  onAssessmentSaved: (log: AssessmentLog, sheetSyncMessage?: string) => void;
  onViewHistory: () => void;
}

export function AssessmentWizard({
  member,
  token,
  onAssessmentSaved,
  onViewHistory,
}: AssessmentWizardProps) {
  const [answers, setAnswers] = useState<Partial<AssessmentAnswers>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedResult, setCompletedResult] = useState<{
    log: AssessmentLog;
    interpretation: RiskInterpretation;
    syncMsg?: string;
  } | null>(null);

  // Visible question sequence: if q3 === 0 ("ไม่มี"), exclude q3_1 automatically
  const activeQuestions = useMemo(() => {
    return QUESTIONS_8Q.filter((q) => {
      if (q.id === 'q3_1' && answers.q3 !== 6) return false;
      return true;
    });
  }, [answers.q3]);

  const currentQuestion = activeQuestions[currentIndex] ?? activeQuestions[0];
  const answeredCount = activeQuestions.filter((q) => answers[q.id] !== undefined).length;
  const progressPct = Math.round((answeredCount / activeQuestions.length) * 100);

  const handleSelectAnswer = (qId: keyof AssessmentAnswers, value: number) => {
    setError(null);
    setAnswers((prev) => {
      const next: Partial<AssessmentAnswers> = { ...prev, [qId]: value };
      if (qId === 'q3' && value === 0) {
        next.q3_1 = 0; // Auto-skip q3_1 and record 0
      } else if (qId === 'q3' && value === 6 && prev.q3 !== 6) {
        delete next.q3_1;
      }
      return next;
    });

    // Smooth auto-advance if not the last question
    if (currentIndex < activeQuestions.length - 1) {
      setTimeout(() => {
        setCurrentIndex((idx) => Math.min(idx + 1, activeQuestions.length - 1));
      }, 170);
    }
  };

  const handleSubmit = async () => {
    setError(null);
    // Validate all active questions are answered
    const missing = activeQuestions.find((q) => answers[q.id] === undefined);
    if (missing) {
      const missingIdx = activeQuestions.findIndex((q) => q.id === missing.id);
      setCurrentIndex(missingIdx);
      setError(`กรุณาตอบคำถาม ${missing.numberLabel} ให้ครบถ้วนก่อนบันทึกผล`);
      return;
    }

    const payloadAnswers: AssessmentAnswers = {
      q1: (answers.q1 ?? 0) as 0 | 1,
      q2: (answers.q2 ?? 0) as 0 | 2,
      q3: (answers.q3 ?? 0) as 0 | 6,
      q3_1: answers.q3 === 6 ? ((answers.q3_1 ?? 0) as 0 | 8) : 0,
      q4: (answers.q4 ?? 0) as 0 | 8,
      q5: (answers.q5 ?? 0) as 0 | 9,
      q6: (answers.q6 ?? 0) as 0 | 4,
      q7: (answers.q7 ?? 0) as 0 | 10,
      q8: (answers.q8 ?? 0) as 0 | 4,
    };

    setSubmitting(true);
    try {
      const res = await fetch('/api/assessments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ answers: payloadAnswers }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'ไม่สามารถบันทึกผลแบบประเมินได้');
        return;
      }

      const interpretation =
        data.interpretation ?? calculate8QScore(payloadAnswers).interpretation;
      setCompletedResult({
        log: data.assessment,
        interpretation,
        syncMsg: data.sheetSync?.message,
      });
      onAssessmentSaved(data.assessment, data.sheetSync?.message);
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setAnswers({});
    setCurrentIndex(0);
    setError(null);
    setCompletedResult(null);
  };

  if (completedResult) {
    const { log, interpretation, syncMsg } = completedResult;
    const toneStyles = {
      none: {
        card: 'border-emerald-200 bg-gradient-to-br from-[#f0fdf4] via-[#fefce8] to-[#fff5f8]',
        scoreColor: 'text-emerald-700',
        titleColor: 'text-emerald-900',
      },
      mild: {
        card: 'border-amber-200 bg-gradient-to-br from-[#fefce8] via-[#fffbeb] to-[#fff5f8]',
        scoreColor: 'text-amber-700',
        titleColor: 'text-amber-900',
      },
      moderate: {
        card: 'border-orange-200 bg-gradient-to-br from-[#fff7ed] via-[#fef3c7] to-[#ffe4ef]',
        scoreColor: 'text-orange-700',
        titleColor: 'text-orange-900',
      },
      severe: {
        card: 'border-rose-300 bg-gradient-to-br from-[#fff1f2] via-[#ffe4e6] to-[#fef2f2]',
        scoreColor: 'text-rose-700',
        titleColor: 'text-rose-900',
      },
    }[interpretation.level];

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mx-auto max-w-4xl space-y-6"
      >
        <div className={`rounded-3xl border-2 p-6 sm:p-8 ${toneStyles.card}`}>
          <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
            <div
              aria-hidden="true"
              className="flex h-28 w-28 shrink-0 items-center justify-center rounded-3xl border-2 border-white bg-white/80 text-6xl shadow-sm"
            >
              {interpretation.emoji}
            </div>

            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-[#6b4b59] sm:justify-start">
                <span>รหัสประเมิน {log.log_id}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{log.date_time}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {member.prefix}
                  {member.name} {member.lname}
                </span>
              </div>

              <h2 className={`text-2xl font-bold sm:text-3xl ${toneStyles.titleColor}`}>
                {interpretation.label}
              </h2>
              <p className="text-sm leading-relaxed text-[#4f3340] sm:text-base">
                {interpretation.summary}
              </p>
            </div>

            <div className="shrink-0 rounded-2xl border-2 border-white bg-white/90 px-6 py-4 text-center shadow-sm">
              <div className="text-xs font-semibold text-[#6b4b59]">คะแนนรวม 8Q</div>
              <div className={`mt-1 font-mono text-4xl font-bold tabular-nums ${toneStyles.scoreColor}`}>
                {log.total_score}
              </div>
              <div className="text-xs font-medium text-[#7b5b69]">เต็ม 52 คะแนน</div>
            </div>
          </div>

          {syncMsg && (
            <div className="mt-5 flex items-center gap-2 border-t border-black/5 pt-4 text-xs font-medium text-[#5c3d4b]">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>{syncMsg}</span>
            </div>
          )}
        </div>

        {/* Urgent Mental Health Hotline Banner for Moderate/Severe */}
        {interpretation.urgentHelp && (
          <div className="rounded-3xl border-2 border-rose-300 bg-rose-50 p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3.5">
                <ShieldAlert className="mt-0.5 h-7 w-7 shrink-0 text-rose-600" />
                <div>
                  <h3 className="text-lg font-bold text-rose-900">
                    ช่องทางขอความช่วยเหลือเร่งด่วน (24 ชั่วโมง)
                  </h3>
                  <p className="mt-1 text-sm text-rose-800">
                    คุณไม่จำเป็นต้องเผชิญเรื่องนี้คนเดียว สามารถติดต่อสายด่วนสุขภาพจิต 1323
                    หรือศูนย์การแพทย์ฉุกเฉิน 1669 ได้ทันที
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <a href="tel:1323">
                  <TactileButton variant="crisis" size="md">
                    <PhoneCall className="h-4 w-4" />
                    <span>โทร 1323 ทันที</span>
                  </TactileButton>
                </a>
                <a href="tel:1669">
                  <TactileButton variant="yellow" size="md">
                    <PhoneCall className="h-4 w-4" />
                    <span>ฉุกเฉิน 1669</span>
                  </TactileButton>
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Self-Care Recommendations + Itemized Breakdown */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-3xl border-2 border-pink-200 bg-white p-6 lg:col-span-6">
            <div className="flex items-center gap-2.5 text-lg font-bold text-[#3a232e]">
              <HeartHandshake className="h-5 w-5 text-pink-600" />
              <span>คำแนะนำการดูแลตนเอง</span>
            </div>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#4f3340]">
              {interpretation.recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-0.5 font-mono text-xs font-bold text-pink-600">
                    0{i + 1}.
                  </span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
            {!interpretation.urgentHelp && (
              <div className="mt-5 border-t border-pink-100 pt-4 text-xs text-[#6b4b59]">
                สายด่วนสุขภาพจิต <span className="font-mono font-bold text-pink-700">1323</span>{' '}
                เปิดให้บริการปรึกษาฟรีตลอด 24 ชั่วโมง
              </div>
            )}
          </div>

          <div className="rounded-3xl border-2 border-amber-200 bg-white p-6 lg:col-span-6">
            <h3 className="text-lg font-bold text-[#3a232e]">รายละเอียดคะแนนรายข้อ (ASSESSMENT)</h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-amber-100 text-xs text-[#7b5b69]">
                    <th className="py-2 font-semibold">ข้อคำถาม</th>
                    <th className="py-2 font-semibold">คำตอบ</th>
                    <th className="py-2 text-right font-semibold">คะแนน</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pink-50">
                  {QUESTIONS_8Q.map((q) => {
                    const score = log[q.id];
                    const skipped = q.id === 'q3_1' && log.q3 === 0;
                    return (
                      <tr key={q.id}>
                        <td className="py-2 font-medium text-[#3a232e]">{q.numberLabel}</td>
                        <td className="py-2 text-xs text-[#6b4b59]">
                          {skipped
                            ? 'ข้ามอัตโนมัติ (ข้อ 3 = ไม่มี)'
                            : score > 0
                            ? q.yesLabel
                            : q.noLabel}
                        </td>
                        <td className="py-2 text-right font-mono font-bold tabular-nums text-pink-700">
                          {score}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="border-t-2 border-pink-200 bg-[#fff9fb]">
                    <td colSpan={2} className="py-2.5 font-bold text-[#3a232e]">
                      คะแนนรวมทั้งหมด
                    </td>
                    <td className="py-2.5 text-right font-mono text-base font-bold tabular-nums text-pink-700">
                      {log.total_score} / 52
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <TactileButton variant="yellow" size="md" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" />
            <span>ทำแบบประเมินอีกครั้ง</span>
          </TactileButton>
          <TactileButton variant="pink" size="md" onClick={onViewHistory}>
            <span>ดูประวัติและผลในชีต ASSESSMENT</span>
            <ArrowRight className="h-4 w-4" />
          </TactileButton>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Progress Header */}
      <div className="rounded-3xl border-2 border-pink-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-pink-700">
              ผู้ทำแบบประเมิน: {member.prefix}
              {member.name} {member.lname} · รหัส {member.st_id}
            </div>
            <h2 className="mt-0.5 text-xl font-bold text-[#3a232e]">
              แบบประเมินความเสี่ยงต่อการฆ่าตัวตาย (8Q)
            </h2>
          </div>

          <div className="text-right">
            <span className="font-mono text-lg font-bold tabular-nums text-pink-700">
              {currentIndex + 1} / {activeQuestions.length}
            </span>
            <div className="text-xs text-[#6b4b59] tabular-nums">ตอบแล้ว {progressPct}%</div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-pink-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-pink-400 to-amber-400 transition-all duration-300"
            style={{ width: `${Math.max(8, progressPct)}%` }}
          />
        </div>

        {/* Question Jump Stepper */}
        <div className="mt-4 flex flex-wrap gap-2">
          {activeQuestions.map((q, idx) => {
            const isAnswered = answers[q.id] !== undefined;
            const isCurrent = idx === currentIndex;
            return (
              <TactileButton
                key={q.id}
                variant={isCurrent ? 'pink' : isAnswered ? 'yellow' : 'cream'}
                size="sm"
                onClick={() => setCurrentIndex(idx)}
              >
                <span className="font-mono">{q.id === 'q3_1' ? '3.1' : idx >= 3 && answers.q3 === 6 ? idx : q.id.replace('q', '')}</span>
              </TactileButton>
            );
          })}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border-2 border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Active Question Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentQuestion.id}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.18 }}
          className="rounded-3xl border-2 border-pink-200 bg-gradient-to-br from-white via-[#fff9fb] to-[#fefce8] p-6 shadow-sm sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-pink-700">
            <span>
              {currentQuestion.numberLabel} · {currentQuestion.timeframe}
            </span>
            <span className="font-mono text-[#6b4b59]">
              น้ำหนักคะแนน: 0 หรือ {currentQuestion.yesScore} คะแนน
            </span>
          </div>

          <h3 className="mt-4 text-xl font-bold leading-relaxed text-[#3a232e] sm:text-2xl">
            {currentQuestion.text}
          </h3>

          {currentQuestion.note && (
            <p className="mt-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs font-medium text-amber-900 sm:text-sm">
              {currentQuestion.note}
            </p>
          )}

          {/* 3D Tactile Answer Choices */}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TactileButton
              variant="safe"
              size="lg"
              fullWidth
              selected={answers[currentQuestion.id] === 0}
              onClick={() => handleSelectAnswer(currentQuestion.id, 0)}
              className="py-5 text-lg"
            >
              <span>{currentQuestion.noLabel}</span>
              <span className="font-mono text-sm opacity-75">(0 คะแนน)</span>
            </TactileButton>

            <TactileButton
              variant="rose"
              size="lg"
              fullWidth
              selected={answers[currentQuestion.id] === currentQuestion.yesScore}
              onClick={() => handleSelectAnswer(currentQuestion.id, currentQuestion.yesScore)}
              className="py-5 text-lg"
            >
              <span>{currentQuestion.yesLabel}</span>
              <span className="font-mono text-sm opacity-90">
                ({currentQuestion.yesScore} คะแนน)
              </span>
            </TactileButton>
          </div>

          {/* Navigation Controls */}
          <div className="mt-8 flex items-center justify-between gap-3 border-t border-pink-100 pt-5">
            <TactileButton
              variant="cream"
              size="md"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>ข้อก่อนหน้า</span>
            </TactileButton>

            {currentIndex < activeQuestions.length - 1 ? (
              <TactileButton
                variant="yellow"
                size="md"
                onClick={() =>
                  setCurrentIndex((idx) => Math.min(activeQuestions.length - 1, idx + 1))
                }
              >
                <span>ข้อถัดไป</span>
                <ArrowRight className="h-4 w-4" />
              </TactileButton>
            ) : (
              <TactileButton
                variant="pink"
                size="md"
                disabled={submitting}
                onClick={handleSubmit}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{submitting ? 'กำลังคำนวณและบันทึก...' : 'สรุปผลคะแนน 8Q'}</span>
              </TactileButton>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
