import React, { useState } from 'react';
import { LogIn, Mail, BookOpen, UserCheck, UserPlus, AlertCircle } from 'lucide-react';
import { Member, PrefixOption } from '../types/assessment';
import { ThaiCalendarPicker } from './ThaiCalendarPicker';
import { TactileButton } from './TactileButton';

interface AuthSectionProps {
  onAuthSuccess: (token: string, member: Member, notice?: string) => void;
}

const COURSE_SUGGESTIONS = [
  'เทคโนโลยีสารสนเทศ',
  'วิทยาการคอมพิวเตอร์',
  'พยาบาลศาสตร์',
  'สาธารณสุขศาสตร์',
  'การจัดการธุรกิจ',
  'ครุศาสตร์',
];

export function AuthSection({ onAuthSuccess }: AuthSectionProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login states
  const [loginStudentId, setLoginStudentId] = useState('');
  const [loginDobIso, setLoginDobIso] = useState('');
  const [loginDobFormatted, setLoginDobFormatted] = useState('');

  // Register states (Member schema)
  const [stId, setStId] = useState('');
  const [prefix, setPrefix] = useState<PrefixOption>('นางสาว');
  const [name, setName] = useState('');
  const [lname, setLname] = useState('');
  const [regDobIso, setRegDobIso] = useState('');
  const [regDobFormatted, setRegDobFormatted] = useState('');
  const [email, setEmail] = useState('');
  const [course, setCourse] = useState('');

  const handleRegDateChange = (iso: string, ddMmYy: string) => {
    setRegDobIso(iso);
    setRegDobFormatted(ddMmYy);
    setError(null);
  };

  const handleLoginDateChange = (iso: string, ddMmYy: string) => {
    setLoginDobIso(iso);
    setLoginDobFormatted(ddMmYy);
    setError(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!loginStudentId.trim()) {
      setError('กรุณากรอกรหัสนักศึกษา');
      return;
    }
    if (!loginDobFormatted || loginDobFormatted.replace(/\D/g, '').length < 6) {
      setError('กรุณาเลือกวันเดือนปีเกิดจากปฏิทิน (รูปแบบ ววดดปป)');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          st_id: loginStudentId.trim(),
          dob: loginDobFormatted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบข้อมูลอีกครั้ง');
        return;
      }
      onAuthSuccess(data.token, data.member, 'เข้าสู่ระบบสำเร็จ ยินดีต้อนรับเข้าสู่แบบประเมิน 8Q');
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!stId.trim()) {
      setError('กรุณากรอกรหัสนักศึกษา');
      return;
    }
    if (!name.trim() || !lname.trim()) {
      setError('กรุณากรอกชื่อและนามสกุลนักศึกษา');
      return;
    }
    if (!regDobFormatted || regDobFormatted.length !== 6) {
      setError('กรุณาเลือกวันเดือนปีเกิดจากปฏิทิน (รูปแบบ ววดดปป)');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('กรุณากรอกอีเมลให้ถูกต้อง');
      return;
    }
    if (!course.trim()) {
      setError('กรุณาระบุหลักสูตร / สาขาวิชา');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/members/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          st_id: stId.trim(),
          prefix,
          name: name.trim(),
          lname: lname.trim(),
          dob: regDobFormatted,
          email: email.trim(),
          course: course.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'สมัครสมาชิกไม่สำเร็จ กรุณาตรวจสอบข้อมูล');
        return;
      }
      onAuthSuccess(
        data.token,
        data.member,
        `สมัครสมาชิกเรียบร้อยแล้ว (รหัส ${data.member.st_id}) ข้อมูลบันทึกในชีต Member แล้ว`
      );
    } catch {
      setError('เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Left Informational & Warm Welcome Panel */}
        <div className="flex flex-col justify-between rounded-3xl border-2 border-pink-200 bg-gradient-to-br from-[#fff0f6] via-[#fff9e6] to-[#ffe4ef] p-6 sm:p-8 lg:col-span-5">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-pink-700">
              <span>กรมสุขภาพจิต กระทรวงสาธารณสุข</span>
              <span aria-hidden="true">·</span>
              <span>8Q Standard</span>
            </div>

            <h1 className="text-2xl font-bold leading-snug text-[#3a232e] sm:text-3xl" style={{ textWrap: 'balance' }}>
              แบบประเมินความเสี่ยงต่อการฆ่าตัวตาย (8Q)
            </h1>

            <p className="text-sm leading-relaxed text-[#5c3d4b] sm:text-base">
              พื้นที่ปลอดภัยสำหรับนักศึกษาในการคัดกรองและดูแลสุขภาวะทางใจเบื้องต้น
              ระบบคำนวณคะแนนอัตโนมัติ แปรผลความเสี่ยง 4 ระดับ พร้อมคำแนะนำและบันทึกประวัติรายบุคคล
            </p>

            <div className="space-y-3 border-t border-pink-200/80 pt-4 text-sm text-[#4f3340]">
              <div className="flex items-start gap-2.5">
                <span className="font-mono font-bold text-pink-600">01</span>
                <span>สมัครสมาชิกครั้งเดียวด้วยรหัสนักศึกษาและวันเดือนปีเกิด (ววดดปป)</span>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="font-mono font-bold text-amber-600">02</span>
                <span>ตอบคำถาม 8 ข้อ (พร้อมเงื่อนไขข้ามข้อ 3.1 อัตโนมัติ)</span>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="font-mono font-bold text-pink-600">03</span>
                <span>ข้อมูลบันทึกเข้าสู่ชีต Member และ ASSESSMENT อย่างเป็นความลับ</span>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-amber-200 bg-[#fefce8] p-4">
            <div className="text-xs font-semibold text-amber-800">
              ต้องการความช่วยเหลือเร่งด่วนตลอด 24 ชั่วโมง
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-base font-bold text-[#4a3207]">สายด่วนสุขภาพจิต 1323</span>
              <span className="font-mono text-xs text-amber-700">โทรฟรี 24 ชม.</span>
            </div>
          </div>
        </div>

        {/* Right Auth Form Panel */}
        <div className="rounded-3xl border-2 border-pink-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
          {/* 3D Mode Switcher */}
          <div className="mb-6 grid grid-cols-2 gap-3">
            <TactileButton
              variant={mode === 'login' ? 'pink' : 'cream'}
              selected={mode === 'login'}
              fullWidth
              onClick={() => {
                setMode('login');
                setError(null);
              }}
            >
              <LogIn className="h-4 w-4" />
              <span>เข้าสู่ระบบ (Login)</span>
            </TactileButton>

            <TactileButton
              variant={mode === 'register' ? 'yellow' : 'cream'}
              selected={mode === 'register'}
              fullWidth
              onClick={() => {
                setMode('register');
                setError(null);
              }}
            >
              <UserPlus className="h-4 w-4" />
              <span>สมัครสมาชิก (Member)</span>
            </TactileButton>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-2xl border-2 border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-5">
              <div>
                <h2 className="text-xl font-bold text-[#3a232e]">เข้าสู่ระบบนักศึกษา</h2>
                <p className="mt-1 text-sm text-[#6b4b59]">
                  ใช้รหัสนักศึกษา และเลือกวันเดือนปีเกิดจากปฏิทินเพื่อยืนยันตัวตน
                </p>
              </div>

              <div>
                <label htmlFor="login-stid" className="mb-1.5 block text-sm font-semibold text-[#3a232e]">
                  รหัสนักศึกษา (st_id)
                </label>
                <div className="relative">
                  <UserCheck className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pink-500" />
                  <input
                    id="login-stid"
                    type="text"
                    value={loginStudentId}
                    onChange={(e) => setLoginStudentId(e.target.value)}
                    placeholder="เช่น 68208103010"
                    className="w-full rounded-2xl border-2 border-pink-200 bg-[#fff9fb] py-3 pl-10 pr-4 text-sm text-[#3a232e] transition-colors focus:border-pink-400 focus:bg-white focus:outline-none"
                    autoComplete="username"
                  />
                </div>
              </div>

              <ThaiCalendarPicker
                id="login-dob-readonly"
                label="วันเดือนปีเกิด (รหัสผ่าน รูปแบบ ววดดปป)"
                valueIso={loginDobIso}
                formattedValue={loginDobFormatted}
                placeholder="กดเพื่อเลือกวันเกิดจากปฏิทิน..."
                onChange={handleLoginDateChange}
              />

              <div className="pt-2">
                <TactileButton type="submit" variant="pink" size="lg" fullWidth disabled={loading}>
                  <LogIn className="h-5 w-5" />
                  <span>{loading ? 'กำลังตรวจสอบข้อมูล...' : 'เข้าสู่ระบบเพื่อทำแบบประเมิน'}</span>
                </TactileButton>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-[#3a232e]">สมัครสมาชิกใหม่ (ชีต Member)</h2>
                <p className="mt-1 text-sm text-[#6b4b59]">
                  กรอกข้อมูลนักศึกษาให้ครบถ้วน ข้อมูลจะถูกบันทึกในชีต Member และใช้เข้าสู่ระบบได้ทันที
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label htmlFor="reg-stid" className="mb-1.5 block text-sm font-semibold text-[#3a232e]">
                    รหัสนักศึกษา *
                  </label>
                  <input
                    id="reg-stid"
                    type="text"
                    value={stId}
                    onChange={(e) => setStId(e.target.value)}
                    placeholder="เช่น 68208103010"
                    className="w-full rounded-2xl border-2 border-pink-200 bg-[#fff9fb] px-4 py-2.5 font-mono text-sm text-[#3a232e] focus:border-pink-400 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="reg-prefix" className="mb-1.5 block text-sm font-semibold text-[#3a232e]">
                    คำนำหน้าชื่อ *
                  </label>
                  <select
                    id="reg-prefix"
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value as PrefixOption)}
                    className="w-full rounded-2xl border-2 border-pink-200 bg-[#fff9fb] px-3.5 py-2.5 text-sm font-medium text-[#3a232e] focus:border-pink-400 focus:bg-white focus:outline-none"
                  >
                    <option value="นาย">นาย</option>
                    <option value="นางสาว">นางสาว</option>
                    <option value="นาง">นาง</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-name" className="mb-1.5 block text-sm font-semibold text-[#3a232e]">
                    ชื่อนักศึกษา *
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="ระบุชื่อภาษาไทย"
                    className="w-full rounded-2xl border-2 border-pink-200 bg-[#fff9fb] px-4 py-2.5 text-sm text-[#3a232e] focus:border-pink-400 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reg-lname" className="mb-1.5 block text-sm font-semibold text-[#3a232e]">
                    นามสกุลนักศึกษา *
                  </label>
                  <input
                    id="reg-lname"
                    type="text"
                    value={lname}
                    onChange={(e) => setLname(e.target.value)}
                    placeholder="ระบุนามสกุลภาษาไทย"
                    className="w-full rounded-2xl border-2 border-pink-200 bg-[#fff9fb] px-4 py-2.5 text-sm text-[#3a232e] focus:border-pink-400 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* DOB from calendar only — readOnly */}
              <div>
                <ThaiCalendarPicker
                  id="reg-dob-readonly"
                  label="วันเดือนปีเกิด (รูปแบบ ววดดปป) *"
                  valueIso={regDobIso}
                  formattedValue={regDobFormatted}
                  placeholder="กดเพื่อเลือกวันเกิดจากปฏิทิน..."
                  onChange={handleRegDateChange}
                />
                <p className="mt-1 text-xs text-[#6b4b59]">
                  ระบบจะแปลงวันที่จากปฏิทินเป็นรหัส <span className="font-mono font-semibold">ววดดปป</span> (พ.ศ.) เพื่อใช้เป็นรหัสผ่านเข้าสู่ระบบและห้ามแก้ไขภายหลัง
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-email" className="mb-1.5 block text-sm font-semibold text-[#3a232e]">
                    Email *
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-pink-500" />
                    <input
                      id="reg-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@kmpht.ac.th"
                      className="w-full rounded-2xl border-2 border-pink-200 bg-[#fff9fb] py-2.5 pl-10 pr-4 text-sm text-[#3a232e] focus:border-pink-400 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-course" className="mb-1.5 block text-sm font-semibold text-[#3a232e]">
                    หลักสูตร / สาขาวิชา *
                  </label>
                  <div className="relative">
                    <BookOpen className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-600" />
                    <input
                      id="reg-course"
                      type="text"
                      list="course-suggestions"
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      placeholder="ระบุหลักสูตรหรือสาขาวิชา"
                      className="w-full rounded-2xl border-2 border-pink-200 bg-[#fff9fb] py-2.5 pl-10 pr-4 text-sm text-[#3a232e] focus:border-pink-400 focus:bg-white focus:outline-none"
                    />
                    <datalist id="course-suggestions">
                      {COURSE_SUGGESTIONS.map((item) => (
                        <option key={item} value={item} />
                      ))}
                    </datalist>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <TactileButton type="submit" variant="pink" size="lg" fullWidth disabled={loading}>
                  <UserPlus className="h-5 w-5" />
                  <span>{loading ? 'กำลังบันทึกสมาชิก...' : 'ยืนยันสมัครสมาชิกและเข้าสู่ระบบ'}</span>
                </TactileButton>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
