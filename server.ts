import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  ASSESSMENT_SHEET_NAME,
  calculate8QScore,
  MEMBER_SHEET_NAME,
  SPREADSHEET_ID,
} from './src/data/questions8q.ts';
import {
  AssessmentAnswers,
  AssessmentLog,
  DashboardStats,
  Member,
  PrefixOption,
} from './src/types/assessment.ts';
import { formatBangkokDateTime } from './src/utils/dateThai.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface StoreData {
  members: Member[];
  assessments: AssessmentLog[];
  spreadsheetId: string;
  appsScriptUrl: string;
  lastSyncedAt: string | null;
  lastSyncMessage: string | null;
}

const VALID_PREFIXES: PrefixOption[] = ['นาย', 'นางสาว', 'นาง'];

function isValidSpreadsheetId(raw: string): boolean {
  return /^[a-zA-Z0-9_-]{10,120}$/.test(raw.trim());
}

function ensureStoreFile(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: StoreData = {
      members: [],
      assessments: [],
      spreadsheetId: SPREADSHEET_ID,
      appsScriptUrl: process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim() || '',
      lastSyncedAt: null,
      lastSyncMessage: null,
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      members: Array.isArray(parsed.members) ? parsed.members : [],
      assessments: Array.isArray(parsed.assessments) ? parsed.assessments : [],
      spreadsheetId:
        typeof parsed.spreadsheetId === 'string' && isValidSpreadsheetId(parsed.spreadsheetId)
          ? parsed.spreadsheetId.trim()
          : SPREADSHEET_ID,
      appsScriptUrl:
        typeof parsed.appsScriptUrl === 'string' && parsed.appsScriptUrl.trim()
          ? parsed.appsScriptUrl.trim()
          : process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim() || '',
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
      lastSyncMessage:
        typeof parsed.lastSyncMessage === 'string' ? parsed.lastSyncMessage : null,
    };
  } catch {
    return {
      members: [],
      assessments: [],
      spreadsheetId: SPREADSHEET_ID,
      appsScriptUrl: process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim() || '',
      lastSyncedAt: null,
      lastSyncMessage: null,
    };
  }
}

function saveStore(store: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

// Validate Apps Script Webhook URL against strict allowlist to block SSRF
function isAllowedAppsScriptUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'script.google.com' || host === 'script.googleusercontent.com';
  } catch {
    return false;
  }
}

function normalizeDobDigits(input: string): string {
  return String(input || '').replace(/\D/g, '');
}

function dobMatches(storedDob: string, providedDob: string): boolean {
  const a = normalizeDobDigits(storedDob);
  const b = normalizeDobDigits(providedDob);
  if (!a || !b) return false;
  if (a === b) return true;
  // Support matching 6-digit DDMMYY (ววดดปป) with 8-digit DDMMYYYY (ววดดปปปป)
  if (a.length === 6 && b.length === 8) {
    return a.slice(0, 4) === b.slice(0, 4) && a.slice(4, 6) === b.slice(6, 8);
  }
  if (a.length === 8 && b.length === 6) {
    return a.slice(0, 4) === b.slice(0, 4) && a.slice(6, 8) === b.slice(4, 6);
  }
  return false;
}

interface SessionPayload {
  st_id: string;
  exp: number;
  jti: string;
}

const revokedTokens = new Set<string>();

function createSessionToken(st_id: string): string {
  const payload: SessionPayload = {
    st_id,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    jti: crypto.randomUUID(),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (!payload.st_id || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    if (revokedTokens.has(payload.jti)) return null;
    return payload;
  } catch {
    return null;
  }
}

interface AuthenticatedRequest extends Request {
  auth?: SessionPayload;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนทำรายการ' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'เซสชันหมดอายุหรือไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่' });
    return;
  }
  req.auth = payload;
  next();
}

async function pushToAppsScript(
  store: StoreData,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; message: string }> {
  const url = store.appsScriptUrl?.trim();
  if (!url) {
    return {
      ok: false,
      message: 'บันทึกในฐานข้อมูลระบบเรียบร้อย (ยังไม่ได้ตั้งค่าลิงก์ซิงก์ Google Apps Script)',
    };
  }
  if (!isAllowedAppsScriptUrl(url)) {
    return {
      ok: false,
      message: 'URL ของ Google Apps Script ไม่ถูกต้อง (ต้องเป็น https://script.google.com)',
    };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        spreadsheetId: store.spreadsheetId || SPREADSHEET_ID,
        ...payload,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) {
      return {
        ok: false,
        message: `ซิงก์ไป Google Sheets ไม่สำเร็จ (HTTP ${response.status})`,
      };
    }
    store.lastSyncedAt = formatBangkokDateTime();
    store.lastSyncMessage = 'ซิงก์ข้อมูลไปยัง Google Sheets สำเร็จ';
    saveStore(store);
    return { ok: true, message: store.lastSyncMessage };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Connection error';
    return {
      ok: false,
      message: `บันทึกในระบบแล้ว แต่เชื่อมต่อ Google Sheets ไม่สำเร็จ (${msg})`,
    };
  }
}

interface GvizTable {
  table?: {
    cols?: Array<{ label?: string; id?: string }>;
    rows?: Array<{ c?: Array<{ v?: unknown; f?: string } | null> }>;
  };
}

function parseGvizResponse(text: string): GvizTable | null {
  const start = text.indexOf('(');
  const end = text.lastIndexOf(')');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start + 1, end)) as GvizTable;
  } catch {
    return null;
  }
}

async function pullPublicGoogleSheets(store: StoreData): Promise<{
  importedMembers: number;
  importedAssessments: number;
  note: string;
}> {
  let importedMembers = 0;
  let importedAssessments = 0;

  try {
    const activeSheetId = store.spreadsheetId || SPREADSHEET_ID;
    const memberUrl = `https://docs.google.com/spreadsheets/d/${activeSheetId}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(
      MEMBER_SHEET_NAME
    )}`;
    const mRes = await fetch(memberUrl);
    if (mRes.ok) {
      const mText = await mRes.text();
      const parsed = parseGvizResponse(mText);
      const rows = parsed?.table?.rows ?? [];
      for (const row of rows) {
        const cells = row.c ?? [];
        const vals = cells.map((c) => (c?.v != null ? String(c.v).trim() : ''));
        if (
          !vals[0] ||
          vals[0] === 'st_id' ||
          vals[0] === 'รหัสนักศึกษา' ||
          vals[1] === 'คำนำหน้าชื่อ'
        ) {
          continue;
        }
        const [st_id, prefixRaw, name, lname, dob, email, course] = vals;
        const prefix: PrefixOption = VALID_PREFIXES.includes(prefixRaw as PrefixOption)
          ? (prefixRaw as PrefixOption)
          : 'นางสาว';
        const dobDigits = normalizeDobDigits(dob || '');
        if (
          st_id &&
          name &&
          (dobDigits.length === 6 || dobDigits.length === 8) &&
          !store.members.some((m) => m.st_id === st_id)
        ) {
          store.members.push({
            st_id,
            prefix,
            name,
            lname: lname || '',
            dob: dobDigits,
            email: email || '',
            course: course || '',
          });
          importedMembers++;
        }
      }
    }

    const activeSheetIdForAssess = store.spreadsheetId || SPREADSHEET_ID;
    const assessUrl = `https://docs.google.com/spreadsheets/d/${activeSheetIdForAssess}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(
      ASSESSMENT_SHEET_NAME
    )}`;
    const aRes = await fetch(assessUrl);
    if (aRes.ok) {
      const aText = await aRes.text();
      const parsed = parseGvizResponse(aText);
      const rows = parsed?.table?.rows ?? [];
      for (const row of rows) {
        const cells = row.c ?? [];
        const vals = cells.map((c) => (c?.f ?? (c?.v != null ? String(c.v) : '')).trim());
        if (
          !vals[0] ||
          vals[0] === 'log_id' ||
          vals[0] === 'รหัสประวัติการประเมิน' ||
          vals[0] === 'รหัสนักศึกษา' ||
          vals[1] === 'คำนำหน้าชื่อ' ||
          vals.length < 12
        ) {
          continue;
        }
        const log_id = vals[0];
        const st_id = vals[1];
        const date_time = vals[2];
        if (!log_id || !st_id || store.assessments.some((a) => a.log_id === log_id)) continue;

        const q1 = Number(vals[3]) === 1 ? 1 : 0;
        const q2 = Number(vals[4]) === 2 ? 2 : 0;
        const q3 = Number(vals[5]) === 6 ? 6 : 0;
        const q3_1 = q3 === 6 && Number(vals[6]) === 8 ? 8 : 0;
        const q4 = Number(vals[7]) === 8 ? 8 : 0;
        const q5 = Number(vals[8]) === 9 ? 9 : 0;
        const q6 = Number(vals[9]) === 4 ? 4 : 0;
        const q7 = Number(vals[10]) === 10 ? 10 : 0;
        const q8 = Number(vals[11]) === 4 ? 4 : 0;
        const scored = calculate8QScore({ q1, q2, q3, q3_1, q4, q5, q6, q7, q8 });

        store.assessments.push({
          log_id,
          st_id,
          date_time: date_time || formatBangkokDateTime(),
          q1,
          q2,
          q3,
          q3_1,
          q4,
          q5,
          q6,
          q7,
          q8,
          total_score: scored.totalScore,
          result_text: scored.interpretation.label,
          risk_level: scored.riskLevel,
        });
        importedAssessments++;
      }
    }

    if (importedMembers > 0 || importedAssessments > 0) {
      store.lastSyncedAt = formatBangkokDateTime();
      store.lastSyncMessage = `ดึงข้อมูลจาก Google Sheets สำเร็จ (สมาชิก +${importedMembers}, ประเมิน +${importedAssessments})`;
      saveStore(store);
    }

    return {
      importedMembers,
      importedAssessments,
      note:
        importedMembers + importedAssessments > 0
          ? `นำเข้าสมาชิก ${importedMembers} คน และผลประเมิน ${importedAssessments} รายการ`
          : 'เชื่อมต่อ Google Sheets แล้ว (ไม่พบข้อมูลใหม่เพิ่มเติม)',
    };
  } catch {
    return {
      importedMembers: 0,
      importedAssessments: 0,
      note: 'ไม่สามารถอ่านข้อมูลสาธารณะจาก Google Sheets ได้โดยตรง (อาจตั้งค่าสิทธิ์ Private ไว้)',
    };
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const store = ensureStoreFile();
  // Best-effort initial sync from public Google Sheet if available
  pullPublicGoogleSheets(store).catch(() => {});

  // 1. Register new student member (Sheet: "Member")
  app.post('/api/members/register', async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const st_id = String(body.st_id ?? '').trim();
    const prefix = String(body.prefix ?? '').trim() as PrefixOption;
    const name = String(body.name ?? '').trim();
    const lname = String(body.lname ?? '').trim();
    const dob = normalizeDobDigits(String(body.dob ?? ''));
    const email = String(body.email ?? '').trim();
    const course = String(body.course ?? '').trim();

    if (!st_id || !/^[A-Za-z0-9_-]{4,20}$/.test(st_id)) {
      res.status(400).json({
        error: 'กรุณากรอกรหัสนักศึกษาให้ถูกต้อง (ตัวเลขหรือตัวอักษร 4–20 หลัก)',
      });
      return;
    }
    if (!VALID_PREFIXES.includes(prefix)) {
      res.status(400).json({ error: 'กรุณาเลือกคำนำหน้าชื่อ (นาย, นางสาว, นาง)' });
      return;
    }
    if (!name || !lname) {
      res.status(400).json({ error: 'กรุณากรอกชื่อและนามสกุลนักศึกษาให้ครบถ้วน' });
      return;
    }
    if (dob.length !== 6) {
      res.status(400).json({
        error: 'กรุณาเลือกวันเดือนปีเกิดจากปฏิทินให้ถูกต้อง (รูปแบบ ววดดปป)',
      });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'กรุณากรอกอีเมลให้ถูกต้อง' });
      return;
    }
    if (!course) {
      res.status(400).json({ error: 'กรุณากรอกหลักสูตร / สาขาวิชา' });
      return;
    }

    const currentStore = ensureStoreFile();
    if (currentStore.members.some((m) => m.st_id.toLowerCase() === st_id.toLowerCase())) {
      res.status(409).json({ error: `รหัสนักศึกษา ${st_id} มีอยู่ในระบบแล้ว กรุณาเข้าสู่ระบบ` });
      return;
    }

    const newMember: Member = {
      st_id,
      prefix,
      name,
      lname,
      dob,
      email,
      course,
      created_at: formatBangkokDateTime(),
    };

    currentStore.members.push(newMember);
    saveStore(currentStore);

    const syncResult = await pushToAppsScript(currentStore, {
      action: 'appendMember',
      sheetName: MEMBER_SHEET_NAME,
      row: [
        newMember.st_id,
        newMember.prefix,
        newMember.name,
        newMember.lname,
        newMember.dob,
        newMember.email,
        newMember.course,
      ],
      member: newMember,
    });

    const token = createSessionToken(newMember.st_id);
    res.status(201).json({
      token,
      member: newMember,
      sheetSync: syncResult,
    });
  });

  // 2. Login with st_id + dob (ววดดปป)
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    const st_id = String(req.body?.st_id ?? '').trim();
    const dob = normalizeDobDigits(String(req.body?.dob ?? ''));

    if (!st_id || !dob) {
      res.status(400).json({ error: 'กรุณากรอกรหัสนักศึกษาและเลือกวันเดือนปีเกิดให้ครบถ้วน' });
      return;
    }

    const currentStore = ensureStoreFile();
    let member = currentStore.members.find(
      (m) => m.st_id.toLowerCase() === st_id.toLowerCase()
    );

    if (!member) {
      // Try pulling from public Google Sheet in case registered directly in Sheets
      await pullPublicGoogleSheets(currentStore);
      member = currentStore.members.find(
        (m) => m.st_id.toLowerCase() === st_id.toLowerCase()
      );
    }

    if (!member || !dobMatches(member.dob, dob)) {
      res.status(401).json({
        error: 'ไม่พบข้อมูลนักศึกษา หรือวันเดือนปีเกิด (รหัสผ่าน) ไม่ถูกต้อง',
      });
      return;
    }

    const token = createSessionToken(member.st_id);
    res.json({
      token,
      member,
    });
  });

  // 3. Get current logged-in student
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const currentStore = ensureStoreFile();
    const member = currentStore.members.find((m) => m.st_id === req.auth?.st_id);
    if (!member) {
      res.status(404).json({ error: 'ไม่พบข้อมูลผู้ใช้งาน' });
      return;
    }
    res.json({ member });
  });

  // 4. Logout (revoke token)
  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    if (req.auth?.jti) {
      revokedTokens.add(req.auth.jti);
    }
    res.json({ ok: true });
  });

  // 5. Submit 8Q Assessment (calculates score & interpretation server-side, saves to ASSESSMENT)
  app.post('/api/assessments', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const st_id = req.auth!.st_id;
    const raw = (req.body?.answers ?? req.body ?? {}) as Record<string, unknown>;

    const validateChoice = (val: unknown, yesVal: number): boolean =>
      val === 0 || val === yesVal;

    if (
      !validateChoice(raw.q1, 1) ||
      !validateChoice(raw.q2, 2) ||
      !validateChoice(raw.q3, 6) ||
      !validateChoice(raw.q4, 8) ||
      !validateChoice(raw.q5, 9) ||
      !validateChoice(raw.q6, 4) ||
      !validateChoice(raw.q7, 10) ||
      !validateChoice(raw.q8, 4)
    ) {
      res.status(400).json({ error: 'กรุณาตอบแบบประเมินให้ครบทุกข้ออย่างถูกต้อง' });
      return;
    }

    const q3 = raw.q3 as 0 | 6;
    if (q3 === 6 && !validateChoice(raw.q3_1, 8)) {
      res.status(400).json({ error: 'กรุณาตอบคำถามข้อย่อย 3.1 ให้ครบถ้วน' });
      return;
    }

    const answers: AssessmentAnswers = {
      q1: raw.q1 as 0 | 1,
      q2: raw.q2 as 0 | 2,
      q3,
      q3_1: q3 === 0 ? 0 : (raw.q3_1 as 0 | 8),
      q4: raw.q4 as 0 | 8,
      q5: raw.q5 as 0 | 9,
      q6: raw.q6 as 0 | 4,
      q7: raw.q7 as 0 | 10,
      q8: raw.q8 as 0 | 4,
    };

    const { totalScore, riskLevel, interpretation } = calculate8QScore(answers);
    const currentStore = ensureStoreFile();
    const dateTime = formatBangkokDateTime();
    const nextNum = currentStore.assessments.length + 1;
    const log_id = `8Q-${dateTime.slice(0, 10).replace(/-/g, '')}-${String(nextNum).padStart(4, '0')}`;

    const logEntry: AssessmentLog = {
      log_id,
      st_id,
      date_time: dateTime,
      ...answers,
      total_score: totalScore,
      result_text: interpretation.label,
      risk_level: riskLevel,
    };

    currentStore.assessments.unshift(logEntry);
    saveStore(currentStore);

    const syncResult = await pushToAppsScript(currentStore, {
      action: 'appendAssessment',
      sheetName: ASSESSMENT_SHEET_NAME,
      row: [
        logEntry.log_id,
        logEntry.st_id,
        logEntry.date_time,
        logEntry.q1,
        logEntry.q2,
        logEntry.q3,
        logEntry.q3_1,
        logEntry.q4,
        logEntry.q5,
        logEntry.q6,
        logEntry.q7,
        logEntry.q8,
        logEntry.total_score,
        logEntry.result_text,
      ],
      assessment: logEntry,
    });

    res.status(201).json({
      assessment: logEntry,
      interpretation,
      sheetSync: syncResult,
    });
  });

  // 6. Get logged-in student's individual assessment history
  app.get('/api/assessments/my', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const st_id = req.auth!.st_id;
    const currentStore = ensureStoreFile();
    const logs = currentStore.assessments.filter((a) => a.st_id === st_id);
    res.json({ assessments: logs });
  });

  // 7. Anonymized Dashboard Statistics (safe aggregate data only)
  app.get('/api/dashboard/stats', (_req: Request, res: Response) => {
    const currentStore = ensureStoreFile();
    const { members, assessments } = currentStore;

    const distribution = { none: 0, mild: 0, moderate: 0, severe: 0 };
    let sum = 0;
    let maxScore = 0;
    let minScore = assessments.length > 0 ? assessments[0].total_score : 0;
    let highRiskCount = 0;
    let urgentCount = 0;

    const memberCourseMap = new Map<string, string>();
    const memberPrefixMap = new Map<string, string>();
    const assessedMembers = new Set<string>();

    const courseStatsMap = new Map<
      string,
      { members: Set<string>; assessments: number; scoreSum: number; highRiskCount: number }
    >();

    const prefixStatsMap = new Map<
      string,
      { members: Set<string>; assessments: number; scoreSum: number }
    >();
    for (const p of VALID_PREFIXES) {
      prefixStatsMap.set(p, { members: new Set(), assessments: 0, scoreSum: 0 });
    }

    for (const m of members) {
      const courseName = m.course || 'ไม่ระบุหลักสูตร';
      const prefixName = m.prefix || 'ไม่ระบุ';
      memberCourseMap.set(m.st_id, courseName);
      memberPrefixMap.set(m.st_id, prefixName);

      if (!courseStatsMap.has(courseName)) {
        courseStatsMap.set(courseName, {
          members: new Set(),
          assessments: 0,
          scoreSum: 0,
          highRiskCount: 0,
        });
      }
      courseStatsMap.get(courseName)!.members.add(m.st_id);

      if (!prefixStatsMap.has(prefixName)) {
        prefixStatsMap.set(prefixName, { members: new Set(), assessments: 0, scoreSum: 0 });
      }
      prefixStatsMap.get(prefixName)!.members.add(m.st_id);
    }

    const questionMeta: Array<{
      id: keyof AssessmentAnswers;
      label: string;
      shortTitle: string;
      weight: number;
    }> = [
      { id: 'q1', label: 'ข้อ 1', shortTitle: 'คิดอยากตาย / ตายไปจะดีกว่า', weight: 1 },
      { id: 'q2', label: 'ข้อ 2', shortTitle: 'อยากทำร้ายตัวเอง', weight: 2 },
      { id: 'q3', label: 'ข้อ 3', shortTitle: 'คิดเกี่ยวกับการฆ่าตัวตาย', weight: 6 },
      { id: 'q3_1', label: 'ข้อ 3.1', shortTitle: 'ควบคุมความคิดไม่ได้', weight: 8 },
      { id: 'q4', label: 'ข้อ 4', shortTitle: 'มีแผนการฆ่าตัวตาย', weight: 8 },
      { id: 'q5', label: 'ข้อ 5', shortTitle: 'เตรียมการทำร้ายตนเอง/ฆ่าตัวตาย', weight: 9 },
      { id: 'q6', label: 'ข้อ 6', shortTitle: 'ทำร้ายตนเองไม่ตั้งใจให้ตาย', weight: 4 },
      { id: 'q7', label: 'ข้อ 7', shortTitle: 'พยายามฆ่าตัวตายตั้งใจให้ตาย', weight: 10 },
      { id: 'q8', label: 'ข้อ 8', shortTitle: 'เคยพยายามฆ่าตัวตายตลอดชีวิต', weight: 4 },
    ];

    const questionCounts = new Map<keyof AssessmentAnswers, number>();
    for (const qm of questionMeta) {
      questionCounts.set(qm.id, 0);
    }

    const dailyMap = new Map<
      string,
      { count: number; scoreSum: number; highRiskCount: number }
    >();

    for (const a of assessments) {
      assessedMembers.add(a.st_id);
      sum += a.total_score;
      if (a.total_score > maxScore) maxScore = a.total_score;
      if (a.total_score < minScore) minScore = a.total_score;
      if (a.total_score >= 9) highRiskCount++;
      if (a.total_score >= 17) urgentCount++;
      distribution[a.risk_level]++;

      for (const qm of questionMeta) {
        if ((a[qm.id] ?? 0) > 0) {
          questionCounts.set(qm.id, (questionCounts.get(qm.id) ?? 0) + 1);
        }
      }

      const dayKey = (a.date_time || '').slice(0, 10) || 'ไม่ระบุวันที่';
      if (!dailyMap.has(dayKey)) {
        dailyMap.set(dayKey, { count: 0, scoreSum: 0, highRiskCount: 0 });
      }
      const dEntry = dailyMap.get(dayKey)!;
      dEntry.count++;
      dEntry.scoreSum += a.total_score;
      if (a.total_score >= 9) dEntry.highRiskCount++;

      const courseName = memberCourseMap.get(a.st_id) || 'ไม่ระบุหลักสูตร';
      if (!courseStatsMap.has(courseName)) {
        courseStatsMap.set(courseName, {
          members: new Set(),
          assessments: 0,
          scoreSum: 0,
          highRiskCount: 0,
        });
      }
      const cEntry = courseStatsMap.get(courseName)!;
      cEntry.assessments++;
      cEntry.scoreSum += a.total_score;
      if (a.total_score >= 9) cEntry.highRiskCount++;

      const prefixName = memberPrefixMap.get(a.st_id) || 'ไม่ระบุ';
      if (!prefixStatsMap.has(prefixName)) {
        prefixStatsMap.set(prefixName, { members: new Set(), assessments: 0, scoreSum: 0 });
      }
      const pEntry = prefixStatsMap.get(prefixName)!;
      pEntry.assessments++;
      pEntry.scoreSum += a.total_score;
    }

    const totalAssessments = assessments.length;
    const questionStats = questionMeta.map((qm) => {
      const yesCount = questionCounts.get(qm.id) ?? 0;
      const noCount = Math.max(0, totalAssessments - yesCount);
      return {
        id: qm.id,
        label: qm.label,
        shortTitle: qm.shortTitle,
        weight: qm.weight,
        yesCount,
        noCount,
        yesPercent:
          totalAssessments > 0 ? Number(((yesCount / totalAssessments) * 100).toFixed(1)) : 0,
      };
    });

    const dailyTrend = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, d]) => ({
        date,
        count: d.count,
        avgScore: d.count > 0 ? Number((d.scoreSum / d.count).toFixed(1)) : 0,
        highRiskCount: d.highRiskCount,
      }));

    const prefixBreakdown = Array.from(prefixStatsMap.entries())
      .filter(([, data]) => data.members.size > 0 || data.assessments > 0)
      .map(([prefix, data]) => ({
        prefix,
        members: data.members.size,
        assessments: data.assessments,
        avgScore: data.assessments > 0 ? Number((data.scoreSum / data.assessments).toFixed(1)) : 0,
      }));

    const courseBreakdown = Array.from(courseStatsMap.entries())
      .sort((a, b) => b[1].assessments - a[1].assessments || b[1].members.size - a[1].members.size)
      .map(([course, data]) => ({
        course,
        members: data.members.size,
        assessments: data.assessments,
        avgScore: data.assessments > 0 ? Number((data.scoreSum / data.assessments).toFixed(1)) : 0,
        highRiskCount: data.highRiskCount,
      }));

    const recentLogs = assessments.slice(0, 30).map((a) => ({
      log_id: a.log_id,
      date_time: a.date_time,
      total_score: a.total_score,
      result_text: a.result_text,
      risk_level: a.risk_level,
      course: memberCourseMap.get(a.st_id) || 'ไม่ระบุหลักสูตร',
    }));

    const participationRate =
      members.length > 0 ? Number(((assessedMembers.size / members.length) * 100).toFixed(1)) : 0;

    const stats: DashboardStats = {
      totalMembers: members.length,
      assessedMembersCount: assessedMembers.size,
      participationRate,
      totalAssessments,
      averageScore: totalAssessments > 0 ? Number((sum / totalAssessments).toFixed(1)) : 0,
      minScore,
      maxScore,
      highRiskCount,
      urgentCount,
      distribution,
      questionStats,
      dailyTrend,
      prefixBreakdown,
      courseBreakdown,
      recentLogs,
    };

    res.json(stats);
  });

  // 8. Google Sheets status, preview (authenticated user's own Member & ASSESSMENT rows), and sync
  app.get('/api/sheets/status', (_req: Request, res: Response) => {
    const currentStore = ensureStoreFile();
    const activeId = currentStore.spreadsheetId || SPREADSHEET_ID;
    res.json({
      spreadsheetId: activeId,
      sheetUrl: `https://docs.google.com/spreadsheets/d/${activeId}/edit`,
      appsScriptConfigured: Boolean(currentStore.appsScriptUrl),
      lastSyncedAt: currentStore.lastSyncedAt,
      lastSyncMessage: currentStore.lastSyncMessage,
    });
  });

  app.get('/api/sheets/preview', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const st_id = req.auth!.st_id;
    const currentStore = ensureStoreFile();
    const myMember = currentStore.members.filter((m) => m.st_id === st_id);
    const myAssessments = currentStore.assessments.filter((a) => a.st_id === st_id);
    res.json({
      spreadsheetId: currentStore.spreadsheetId || SPREADSHEET_ID,
      memberRows: myMember,
      assessmentRows: myAssessments,
    });
  });

  app.get('/api/sheets/apps-script-files', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
    try {
      const currentStore = ensureStoreFile();
      const activeId = currentStore.spreadsheetId || SPREADSHEET_ID;
      const gasDir = path.resolve(process.cwd(), 'google-apps-script');
      let codeGs = fs.readFileSync(path.join(gasDir, 'Code.gs'), 'utf8');
      let indexHtml = fs.readFileSync(path.join(gasDir, 'index.html'), 'utf8');
      if (activeId !== SPREADSHEET_ID) {
        codeGs = codeGs.replaceAll(SPREADSHEET_ID, activeId);
        indexHtml = indexHtml.replaceAll(SPREADSHEET_ID, activeId);
      }
      res.json({
        spreadsheetId: activeId,
        codeGs,
        indexHtml,
      });
    } catch {
      res.status(500).json({ error: 'ไม่สามารถอ่านไฟล์ Code.gs และ index.html ได้' });
    }
  });

  app.post('/api/sheets/config', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const currentStore = ensureStoreFile();
    const hasSheetId = typeof req.body?.spreadsheetId === 'string';
    const hasWebhook = typeof req.body?.appsScriptUrl === 'string';

    if (hasSheetId) {
      const nextSheetId = String(req.body.spreadsheetId).trim();
      if (!isValidSpreadsheetId(nextSheetId)) {
        res.status(400).json({
          error: 'Google Sheet ID ไม่ถูกต้อง (ต้องเป็นรหัสตัวอักษร/ตัวเลข/ขีดล่าง/ขีดกลาง ความยาว 10–120 ตัวอักษร)',
        });
        return;
      }
      currentStore.spreadsheetId = nextSheetId;
    }

    if (hasWebhook) {
      const webhookUrl = String(req.body.appsScriptUrl).trim();
      if (webhookUrl && !isAllowedAppsScriptUrl(webhookUrl)) {
        res.status(400).json({
          error: 'URL ต้องขึ้นต้นด้วย https://script.google.com/ หรือ https://script.googleusercontent.com/',
        });
        return;
      }
      currentStore.appsScriptUrl = webhookUrl;
    }

    currentStore.lastSyncMessage = `อัปเดตการตั้งค่า Google Sheet ID (${currentStore.spreadsheetId}) เรียบร้อยแล้ว`;
    saveStore(currentStore);
    res.json({
      ok: true,
      spreadsheetId: currentStore.spreadsheetId,
      appsScriptConfigured: Boolean(currentStore.appsScriptUrl),
      message: currentStore.lastSyncMessage,
    });
  });

  app.post('/api/sheets/pull', requireAuth, async (_req: AuthenticatedRequest, res: Response) => {
    const currentStore = ensureStoreFile();
    const result = await pullPublicGoogleSheets(currentStore);
    res.json({
      ok: true,
      ...result,
    });
  });

  app.post('/api/sheets/push-my-data', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const st_id = req.auth!.st_id;
    const currentStore = ensureStoreFile();
    const member = currentStore.members.find((m) => m.st_id === st_id);
    const myAssessments = currentStore.assessments.filter((a) => a.st_id === st_id);
    if (!member) {
      res.status(404).json({ error: 'ไม่พบข้อมูลสมาชิก' });
      return;
    }
    const syncRes = await pushToAppsScript(currentStore, {
      action: 'syncStudentBundle',
      memberSheetName: MEMBER_SHEET_NAME,
      assessmentSheetName: ASSESSMENT_SHEET_NAME,
      member,
      assessments: myAssessments,
    });
    res.json(syncRes);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`8Q Mental Health Assessment server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
