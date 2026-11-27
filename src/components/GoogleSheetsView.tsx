import React, { useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode,
  FileSpreadsheet,
  Link2,
  RefreshCw,
  Save,
  UploadCloud,
} from 'lucide-react';
import { SPREADSHEET_ID } from '../data/questions8q';
import { AssessmentLog, Member, SheetSyncStatus } from '../types/assessment';
import { TactileButton } from './TactileButton';

interface GoogleSheetsViewProps {
  token: string;
  member: Member;
  assessments: AssessmentLog[];
  syncStatus: SheetSyncStatus | null;
  onRefreshSync: () => Promise<void>;
}

export function GoogleSheetsView({
  token,
  member,
  assessments,
  syncStatus,
  onRefreshSync,
}: GoogleSheetsViewProps) {
  const [activeSheet, setActiveSheet] = useState<'Member' | 'ASSESSMENT'>('ASSESSMENT');
  const [sheetIdInput, setSheetIdInput] = useState(syncStatus?.spreadsheetId || SPREADSHEET_ID);
  const [webhookInput, setWebhookInput] = useState('');
  const [showSetup, setShowSetup] = useState(true);
  const [codeTab, setCodeTab] = useState<'Code.gs' | 'index.html'>('Code.gs');
  const [appsScriptFiles, setAppsScriptFiles] = useState<{
    codeGs: string;
    indexHtml: string;
  } | null>(null);
  const [copiedFile, setCopiedFile] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const activeSheetId = syncStatus?.spreadsheetId || SPREADSHEET_ID;
  const sheetEditUrl = `https://docs.google.com/spreadsheets/d/${activeSheetId}/edit`;

  useEffect(() => {
    if (syncStatus?.spreadsheetId) {
      setSheetIdInput(syncStatus.spreadsheetId);
    }
  }, [syncStatus?.spreadsheetId]);

  const loadAppsScriptFiles = async () => {
    try {
      const res = await fetch('/api/sheets/apps-script-files', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setAppsScriptFiles({
          codeGs: data.codeGs,
          indexHtml: data.indexHtml,
        });
      }
    } catch {
      // Ignore transient errors
    }
  };

  useEffect(() => {
    loadAppsScriptFiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, activeSheetId]);

  const handleSaveSheetId = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setActionMessage(null);
    try {
      const res = await fetch('/api/sheets/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ spreadsheetId: sheetIdInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionMessage(data.error || 'ไม่สามารถบันทึก Google Sheet ID ได้');
      } else {
        setActionMessage(data.message);
        await onRefreshSync();
        await loadAppsScriptFiles();
      }
    } catch {
      setActionMessage('เกิดข้อผิดพลาดในการบันทึก Google Sheet ID');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setActionMessage(null);
    try {
      const res = await fetch('/api/sheets/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ appsScriptUrl: webhookInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionMessage(data.error || 'ไม่สามารถบันทึกการตั้งค่าได้');
      } else {
        setActionMessage(data.message);
        await onRefreshSync();
      }
    } catch {
      setActionMessage('เกิดข้อผิดพลาดในการบันทึก URL');
    } finally {
      setBusy(false);
    }
  };

  const handlePullSheets = async () => {
    setBusy(true);
    setActionMessage(null);
    try {
      const res = await fetch('/api/sheets/pull', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setActionMessage(data.note || 'ดึงข้อมูลเรียบร้อย');
      await onRefreshSync();
    } catch {
      setActionMessage('ดึงข้อมูลไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const handlePushMyData = async () => {
    setBusy(true);
    setActionMessage(null);
    try {
      const res = await fetch('/api/sheets/push-my-data', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setActionMessage(data.message || 'ดำเนินการเรียบร้อย');
      await onRefreshSync();
    } catch {
      setActionMessage('ไม่สามารถส่งข้อมูลไปยัง Google Sheets ได้');
    } finally {
      setBusy(false);
    }
  };

  const activeCodeContent =
    codeTab === 'Code.gs' ? appsScriptFiles?.codeGs ?? '' : appsScriptFiles?.indexHtml ?? '';

  const handleCopyCode = async () => {
    if (!activeCodeContent) return;
    try {
      await navigator.clipboard.writeText(activeCodeContent);
      setCopiedFile(true);
      setTimeout(() => setCopiedFile(false), 2000);
    } catch {
      setActionMessage('กรุณาคัดลอกโค้ดด้วยตนเองจากช่องด้านล่าง');
    }
  };

  const handleDownloadCodeFile = () => {
    if (!activeCodeContent) return;
    const blob = new Blob([activeCodeContent], {
      type: codeTab === 'Code.gs' ? 'text/plain;charset=utf-8' : 'text/html;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = codeTab;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    let csvContent = '';
    let fileName = '';
    if (activeSheet === 'Member') {
      const headers = ['st_id', 'prefix', 'name', 'lname', 'dob', 'email', 'course'];
      const row = [
        member.st_id,
        member.prefix,
        member.name,
        member.lname,
        member.dob,
        member.email,
        member.course,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',');
      csvContent = `\uFEFF${headers.join(',')}\n${row}\n`;
      fileName = `Member_${member.st_id}.csv`;
    } else {
      const headers = [
        'log_id',
        'st_id',
        'date_time',
        'q1',
        'q2',
        'q3',
        'q3_1',
        'q4',
        'q5',
        'q6',
        'q7',
        'q8',
        'total_score',
        'result_text',
      ];
      const rows = assessments.map((a) =>
        [
          a.log_id,
          a.st_id,
          a.date_time,
          a.q1,
          a.q2,
          a.q3,
          a.q3_1,
          a.q4,
          a.q5,
          a.q6,
          a.q7,
          a.q8,
          a.total_score,
          a.result_text,
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      );
      csvContent = `\uFEFF${headers.join(',')}\n${rows.join('\n')}\n`;
      fileName = `ASSESSMENT_${member.st_id}.csv`;
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header & Google Sheet ID Configuration */}
      <div className="rounded-3xl border-2 border-pink-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-pink-700">
              <FileSpreadsheet className="h-4 w-4" />
              <span>Google Sheet ID ที่ใช้งานอยู่:</span>
              <span className="font-mono">{activeSheetId}</span>
            </div>
            <h2 className="mt-1 text-2xl font-bold text-[#3a232e]">
              ฐานข้อมูลชีต &ldquo;Member&rdquo; และ &ldquo;ASSESSMENT&rdquo;
            </h2>
            <p className="mt-1 text-xs text-[#6b4b59]">
              {syncStatus?.lastSyncMessage || 'พร้อมส่งออกและซิงก์ข้อมูลเข้าสู่ Google Sheets'}
              {syncStatus?.lastSyncedAt ? ` · อัปเดตล่าสุด ${syncStatus.lastSyncedAt}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a href={sheetEditUrl} target="_blank" rel="noopener noreferrer">
              <TactileButton variant="yellow" size="sm">
                <ExternalLink className="h-4 w-4" />
                <span>เปิด Google Sheet</span>
              </TactileButton>
            </a>
            <TactileButton variant="cream" size="sm" onClick={handlePullSheets} disabled={busy}>
              <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
              <span>ดึงข้อมูลจาก Sheets</span>
            </TactileButton>
            <TactileButton
              variant="pink"
              size="sm"
              onClick={() => setShowSetup((s) => !s)}
            >
              <Link2 className="h-4 w-4" />
              <span>{showSetup ? 'ซ่อน Code.gs / index.html' : 'ดู Code.gs และ index.html'}</span>
            </TactileButton>
          </div>
        </div>

        {/* Editable Google Sheet ID Input Box */}
        <form
          onSubmit={handleSaveSheetId}
          className="mt-5 rounded-2xl border-2 border-amber-200 bg-[#fefce8]/70 p-4"
        >
          <label
            htmlFor="input-google-sheet-id"
            className="mb-2 block text-xs font-bold text-[#4a3207] sm:text-sm"
          >
            ช่องใส่ Google Sheet ID (สามารถเปลี่ยนรหัสสเปรดชีตได้ตลอดเวลา)
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              id="input-google-sheet-id"
              type="text"
              value={sheetIdInput}
              onChange={(e) => setSheetIdInput(e.target.value)}
              placeholder="กรอก Google Sheet ID เช่น 1cvuVfPJvadUSxmksxycuaJMeTEs2WHjzZar5J2ygdwA"
              className="flex-1 rounded-2xl border-2 border-amber-300 bg-white px-4 py-2.5 font-mono text-xs text-[#3a232e] focus:border-pink-400 focus:outline-none sm:text-sm"
            />
            <TactileButton type="submit" variant="yellow" size="sm" disabled={busy}>
              <Save className="h-4 w-4" />
              <span>บันทึก Sheet ID</span>
            </TactileButton>
          </div>
        </form>

        {actionMessage && (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-medium text-[#4a3207]">
            {actionMessage}
          </div>
        )}

        {/* Code.gs & index.html + Webhook Setup */}
        {showSetup && (
          <div className="mt-5 space-y-4 rounded-2xl border-2 border-pink-200 bg-[#fff9fb] p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-base font-bold text-[#3a232e]">
                  ไฟล์สำหรับ Google Apps Script (Code.gs และ index.html)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5c3d4b]">
                  คัดลอกหรือดาวน์โหลดไฟล์ <strong>Code.gs</strong> และ <strong>index.html</strong> ด้านล่างไปวางใน Extensions &gt; Apps Script ของ Google Sheet ของคุณ (มาพร้อมช่องกรอก Google Sheet ID ในตัว)
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <TactileButton
                  variant={codeTab === 'Code.gs' ? 'pink' : 'cream'}
                  selected={codeTab === 'Code.gs'}
                  size="sm"
                  onClick={() => setCodeTab('Code.gs')}
                >
                  <Code2 className="h-4 w-4" />
                  <span>Code.gs</span>
                </TactileButton>
                <TactileButton
                  variant={codeTab === 'index.html' ? 'yellow' : 'cream'}
                  selected={codeTab === 'index.html'}
                  size="sm"
                  onClick={() => setCodeTab('index.html')}
                >
                  <FileCode className="h-4 w-4" />
                  <span>index.html</span>
                </TactileButton>
              </div>
            </div>

            <div>
              <pre className="max-h-64 overflow-auto rounded-2xl border border-pink-200 bg-white p-3.5 font-mono text-xs text-[#3a232e]">
                {activeCodeContent || 'กำลังโหลดโค้ด...'}
              </pre>
              <div className="mt-2.5 flex flex-wrap justify-end gap-2.5">
                <TactileButton variant="cream" size="sm" onClick={handleCopyCode}>
                  {copiedFile ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedFile ? `คัดลอก ${codeTab} แล้ว` : `คัดลอก ${codeTab}`}</span>
                </TactileButton>
                <TactileButton variant="yellow" size="sm" onClick={handleDownloadCodeFile}>
                  <Download className="h-3.5 w-3.5" />
                  <span>ดาวน์โหลด {codeTab}</span>
                </TactileButton>
              </div>
            </div>

            <form
              onSubmit={handleSaveWebhook}
              className="flex flex-col gap-3 border-t border-pink-100 pt-4 sm:flex-row"
            >
              <input
                type="url"
                value={webhookInput}
                onChange={(e) => setWebhookInput(e.target.value)}
                placeholder="วางลิงก์ Web App (https://script.google.com/macros/s/.../exec) เพื่อซิงก์จากเว็บนี้"
                className="flex-1 rounded-2xl border-2 border-pink-200 bg-white px-4 py-2.5 font-mono text-xs text-[#3a232e] focus:border-pink-400 focus:outline-none"
              />
              <TactileButton type="submit" variant="pink" size="sm" disabled={busy}>
                <span>บันทึก Web App URL</span>
              </TactileButton>
              {syncStatus?.appsScriptConfigured && (
                <TactileButton
                  variant="yellow"
                  size="sm"
                  onClick={handlePushMyData}
                  disabled={busy}
                >
                  <UploadCloud className="h-4 w-4" />
                  <span>ส่งข้อมูลไป Sheets</span>
                </TactileButton>
              )}
            </form>
          </div>
        )}
      </div>

      {/* Sheet Tabs Switcher: Member & ASSESSMENT */}
      <div className="rounded-3xl border-2 border-pink-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-pink-100 pb-4">
          <div className="flex flex-wrap gap-3">
            <TactileButton
              variant={activeSheet === 'ASSESSMENT' ? 'pink' : 'cream'}
              selected={activeSheet === 'ASSESSMENT'}
              size="sm"
              onClick={() => setActiveSheet('ASSESSMENT')}
            >
              <span>ชีต &ldquo;ASSESSMENT&rdquo; ({assessments.length})</span>
            </TactileButton>
            <TactileButton
              variant={activeSheet === 'Member' ? 'yellow' : 'cream'}
              selected={activeSheet === 'Member'}
              size="sm"
              onClick={() => setActiveSheet('Member')}
            >
              <span>ชีต &ldquo;Member&rdquo; (1)</span>
            </TactileButton>
          </div>

          <TactileButton variant="cream" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            <span>ดาวน์โหลด CSV ({activeSheet})</span>
          </TactileButton>
        </div>

        {activeSheet === 'Member' ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b-2 border-amber-100 bg-amber-50/70 font-mono text-xs text-[#4a3207]">
                  <th className="px-3 py-2.5">st_id</th>
                  <th className="px-3 py-2.5">prefix</th>
                  <th className="px-3 py-2.5">name</th>
                  <th className="px-3 py-2.5">lname</th>
                  <th className="px-3 py-2.5">dob</th>
                  <th className="px-3 py-2.5">email</th>
                  <th className="px-3 py-2.5">course</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-pink-50">
                  <td className="px-3 py-3 font-mono font-bold text-pink-700">{member.st_id}</td>
                  <td className="px-3 py-3">{member.prefix}</td>
                  <td className="px-3 py-3">{member.name}</td>
                  <td className="px-3 py-3">{member.lname}</td>
                  <td className="px-3 py-3 font-mono">{member.dob}</td>
                  <td className="px-3 py-3">{member.email}</td>
                  <td className="px-3 py-3">{member.course}</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            {assessments.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#6b4b59]">
                ยังไม่มีแถวข้อมูลในชีต ASSESSMENT สำหรับนักศึกษารหัส {member.st_id}
              </p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b-2 border-pink-100 bg-pink-50/70 font-mono text-[#4f3340]">
                    <th className="px-2.5 py-2.5">log_id</th>
                    <th className="px-2.5 py-2.5">st_id</th>
                    <th className="px-2.5 py-2.5">date_time</th>
                    <th className="px-2.5 py-2.5 text-right">q1</th>
                    <th className="px-2.5 py-2.5 text-right">q2</th>
                    <th className="px-2.5 py-2.5 text-right">q3</th>
                    <th className="px-2.5 py-2.5 text-right">q3_1</th>
                    <th className="px-2.5 py-2.5 text-right">q4</th>
                    <th className="px-2.5 py-2.5 text-right">q5</th>
                    <th className="px-2.5 py-2.5 text-right">q6</th>
                    <th className="px-2.5 py-2.5 text-right">q7</th>
                    <th className="px-2.5 py-2.5 text-right">q8</th>
                    <th className="px-2.5 py-2.5 text-right">total_score</th>
                    <th className="px-2.5 py-2.5">result_text</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pink-50">
                  {assessments.map((a) => (
                    <tr key={a.log_id} className="hover:bg-[#fff9fb]">
                      <td className="px-2.5 py-2.5 font-mono font-semibold whitespace-nowrap">
                        {a.log_id}
                      </td>
                      <td className="px-2.5 py-2.5 font-mono">{a.st_id}</td>
                      <td className="px-2.5 py-2.5 font-mono whitespace-nowrap tabular-nums">
                        {a.date_time}
                      </td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{a.q1}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{a.q2}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{a.q3}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{a.q3_1}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{a.q4}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{a.q5}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{a.q6}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{a.q7}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono tabular-nums">{a.q8}</td>
                      <td className="px-2.5 py-2.5 text-right font-mono font-bold tabular-nums text-pink-700">
                        {a.total_score}
                      </td>
                      <td className="px-2.5 py-2.5 font-medium whitespace-nowrap">
                        {a.result_text}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
