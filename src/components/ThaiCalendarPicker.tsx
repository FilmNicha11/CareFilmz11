import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Lock, X } from 'lucide-react';
import { formatThaiDateLong, isoDateToDDMMYY } from '../utils/dateThai';
import { TactileButton } from './TactileButton';

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const WEEKDAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

interface ThaiCalendarPickerProps {
  id: string;
  label: string;
  valueIso: string;
  formattedValue: string;
  placeholder: string;
  onChange: (isoDate: string, ddMmYy: string) => void;
}

export function ThaiCalendarPicker({
  id,
  label,
  valueIso,
  formattedValue,
  placeholder,
  onChange,
}: ThaiCalendarPickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Default calendar view around year 2004 (พ.ศ. 2547) for university students
  const initialDate = useMemo(() => {
    if (valueIso && /^\d{4}-\d{2}-\d{2}$/.test(valueIso)) {
      const [y, m] = valueIso.split('-').map(Number);
      return { year: y, month: m - 1 };
    }
    return { year: 2004, month: 0 };
  }, [valueIso]);

  const [viewYear, setViewYear] = useState<number>(initialDate.year);
  const [viewMonth, setViewMonth] = useState<number>(initialDate.month);

  const openCalendar = () => {
    if (valueIso && /^\d{4}-\d{2}-\d{2}$/.test(valueIso)) {
      const [y, m] = valueIso.split('-').map(Number);
      setViewYear(y);
      setViewMonth(m - 1);
    }
    setIsOpen(true);
  };

  const currentYear = new Date().getFullYear();
  const yearOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = currentYear; y >= 1950; y--) {
      years.push(y);
    }
    return years;
  }, [currentYear]);

  const daysInMonth = useMemo(() => {
    return new Date(viewYear, viewMonth + 1, 0).getDate();
  }, [viewYear, viewMonth]);

  const firstWeekday = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).getDay();
  }, [viewYear, viewMonth]);

  const handleSelectDay = (day: number) => {
    const mm = String(viewMonth + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const iso = `${viewYear}-${mm}-${dd}`;
    const ddMmYy = isoDateToDDMMYY(iso);
    onChange(iso, ddMmYy);
    setIsOpen(false);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => Math.max(1950, y - 1));
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => Math.min(currentYear, y + 1));
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const displayText = formattedValue
    ? valueIso
      ? `${formattedValue}  (${formatThaiDateLong(valueIso)})`
      : formattedValue
    : '';

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-[#3a232e]">
          {label}
        </label>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
          <Lock className="h-3.5 w-3.5" />
          ห้ามแก้ไขเอง (เลือกจากปฏิทิน)
        </span>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <input
          id={id}
          type="text"
          readOnly
          value={displayText}
          onClick={openCalendar}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openCalendar();
            } else if (e.key !== 'Tab') {
              e.preventDefault();
            }
          }}
          placeholder={placeholder}
          className="flex-1 cursor-pointer rounded-2xl border-2 border-amber-200 bg-amber-50/70 px-4 py-2.5 font-mono text-sm font-semibold text-[#4a3207] transition-colors hover:border-amber-300 hover:bg-amber-50 focus:border-pink-400 focus:outline-none"
        />

        <TactileButton variant="yellow" size="md" onClick={openCalendar}>
          <Calendar className="h-4 w-4" />
          <span>เลือกจากปฏิทิน</span>
        </TactileButton>
      </div>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="ปฏิทินเลือกวันเดือนปีเกิด"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-3xl border-2 border-pink-200 bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-center justify-between border-b border-pink-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#3a232e]">
                  เลือกวันเดือนปีเกิด (พ.ศ.)
                </h3>
                <p className="text-xs text-[#6b4b59]">
                  ระบบจะแปลงเป็นรหัส ววดดปป ให้อัตโนมัติ
                </p>
              </div>
              <TactileButton variant="cream" size="sm" onClick={() => setIsOpen(false)}>
                <X className="h-4 w-4" />
                <span>ปิด</span>
              </TactileButton>
            </div>

            {/* Month & Buddhist Year Selectors */}
            <div className="mt-4 flex items-center gap-2">
              <TactileButton
                variant="cream"
                size="sm"
                onClick={handlePrevMonth}
                aria-label="เดือนก่อนหน้า"
              >
                <ChevronLeft className="h-4 w-4" />
              </TactileButton>

              <select
                aria-label="เลือกเดือน"
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="flex-1 cursor-pointer rounded-xl border-2 border-pink-200 bg-[#fff9fb] px-3 py-2 text-sm font-semibold text-[#3a232e] focus:border-pink-400 focus:outline-none"
              >
                {THAI_MONTHS.map((mName, idx) => (
                  <option key={mName} value={idx}>
                    {mName}
                  </option>
                ))}
              </select>

              <select
                aria-label="เลือกปี พ.ศ."
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="w-32 cursor-pointer rounded-xl border-2 border-amber-200 bg-amber-50/70 px-3 py-2 font-mono text-sm font-bold text-[#4a3207] focus:border-pink-400 focus:outline-none"
              >
                {yearOptions.map((ce) => (
                  <option key={ce} value={ce}>
                    พ.ศ. {ce + 543}
                  </option>
                ))}
              </select>

              <TactileButton
                variant="cream"
                size="sm"
                onClick={handleNextMonth}
                aria-label="เดือนถัดไป"
              >
                <ChevronRight className="h-4 w-4" />
              </TactileButton>
            </div>

            {/* Weekday Header */}
            <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-[#7b5b69]">
              {WEEKDAYS.map((wd) => (
                <div key={wd} className="py-1">
                  {wd}
                </div>
              ))}
            </div>

            {/* Day Grid */}
            <div className="mt-1 grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstWeekday }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const mm = String(viewMonth + 1).padStart(2, '0');
                const dd = String(day).padStart(2, '0');
                const iso = `${viewYear}-${mm}-${dd}`;
                const isSelected = valueIso === iso;
                const isFuture = new Date(iso) > new Date();

                return (
                  <button
                    key={day}
                    type="button"
                    disabled={isFuture}
                    onClick={() => handleSelectDay(day)}
                    className={`btn-3d min-h-[40px] rounded-xl font-mono text-sm font-bold tabular-nums ${
                      isSelected
                        ? 'btn-3d-pink'
                        : 'btn-3d-cream hover:bg-pink-50'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-pink-100 pt-3 text-xs text-[#6b4b59]">
              <span>
                {valueIso
                  ? `เลือกแล้ว: ${formatThaiDateLong(valueIso)} (${formattedValue})`
                  : 'กดเลือกวันที่ต้องการจากปฏิทิน'}
              </span>
              {valueIso && (
                <TactileButton
                  variant="cream"
                  size="sm"
                  onClick={() => {
                    onChange('', '');
                    setIsOpen(false);
                  }}
                >
                  <span>ล้างค่า</span>
                </TactileButton>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
