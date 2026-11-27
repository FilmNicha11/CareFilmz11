const DEFAULT_SPREADSHEET_ID = '1cvuVfPJvadUSxmksxycuaJMeTEs2WHjzZar5J2ygdwA';
const MEMBER_SHEET_NAME = 'Member';
const ASSESSMENT_SHEET_NAME = 'ASSESSMENT';

const MEMBER_HEADERS = ['st_id', 'prefix', 'name', 'lname', 'dob', 'email', 'course'];
const ASSESSMENT_HEADERS = [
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

function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('แบบประเมินความเสี่ยงต่อการฆ่าตัวตาย (8Q) | StudentCare 8Q')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Webhook receiver for external web app sync (appendMember / appendAssessment / syncStudentBundle)
 */
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents || '{}');
    const sheetId = sanitizeSheetId(data.spreadsheetId) || getActiveSpreadsheetId();
    const ss = SpreadsheetApp.openById(sheetId);

    if (data.action === 'appendMember' && Array.isArray(data.row)) {
      const mSheet = ensureSheet(ss, MEMBER_SHEET_NAME, MEMBER_HEADERS);
      mSheet.appendRow(data.row);
    } else if (data.action === 'appendAssessment' && Array.isArray(data.row)) {
      const aSheet = ensureSheet(ss, ASSESSMENT_SHEET_NAME, ASSESSMENT_HEADERS);
      aSheet.appendRow(data.row);
    } else if (data.action === 'syncStudentBundle') {
      const mSheet = ensureSheet(ss, MEMBER_SHEET_NAME, MEMBER_HEADERS);
      if (data.member) {
        const m = data.member;
        mSheet.appendRow([m.st_id, m.prefix, m.name, m.lname, m.dob, m.email, m.course]);
      }
      const aSheet = ensureSheet(ss, ASSESSMENT_SHEET_NAME, ASSESSMENT_HEADERS);
      (data.assessments || []).forEach(function (a) {
        aSheet.appendRow([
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
        ]);
      });
    }

    return ContentService.createTextOutput(
      JSON.stringify({ status: 'ok', spreadsheetId: sheetId })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ status: 'error', message: err.message })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function sanitizeSheetId(raw) {
  const val = String(raw || '').trim();
  if (/^[a-zA-Z0-9_-]{10,120}$/.test(val)) return val;
  return '';
}

function getActiveSpreadsheetId() {
  const saved = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  return sanitizeSheetId(saved) || DEFAULT_SPREADSHEET_ID;
}

function getSpreadsheetConfig() {
  const id = getActiveSpreadsheetId();
  return {
    spreadsheetId: id,
    sheetUrl: 'https://docs.google.com/spreadsheets/d/' + id + '/edit',
  };
}

function setSpreadsheetId(newId) {
  const clean = sanitizeSheetId(newId);
  if (!clean) {
    throw new Error('รูปแบบ Google Sheet ID ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง');
  }
  // Verify spreadsheet can be opened
  const ss = SpreadsheetApp.openById(clean);
  ensureSheet(ss, MEMBER_SHEET_NAME, MEMBER_HEADERS);
  ensureSheet(ss, ASSESSMENT_SHEET_NAME, ASSESSMENT_HEADERS);
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', clean);
  return {
    ok: true,
    spreadsheetId: clean,
    sheetName: ss.getName(),
    sheetUrl: 'https://docs.google.com/spreadsheets/d/' + clean + '/edit',
  };
}

function ensureSheet(ss, sheetName, headers) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sheet;
}

function getSpreadsheet(sheetIdOverride) {
  const id = sanitizeSheetId(sheetIdOverride) || getActiveSpreadsheetId();
  return SpreadsheetApp.openById(id);
}

function normalizeDob(val) {
  return String(val || '').replace(/\D/g, '');
}

function dobMatches(storedDob, inputDob) {
  const a = normalizeDob(storedDob);
  const b = normalizeDob(inputDob);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length === 6 && b.length === 8) {
    return a.slice(0, 4) === b.slice(0, 4) && a.slice(4, 6) === b.slice(6, 8);
  }
  if (a.length === 8 && b.length === 6) {
    return a.slice(0, 4) === b.slice(0, 4) && a.slice(6, 8) === b.slice(4, 6);
  }
  return false;
}

function registerMember(memberInput, sheetIdOverride) {
  const st_id = String(memberInput.st_id || '').trim();
  const prefix = String(memberInput.prefix || '').trim();
  const name = String(memberInput.name || '').trim();
  const lname = String(memberInput.lname || '').trim();
  const dob = normalizeDob(memberInput.dob);
  const email = String(memberInput.email || '').trim();
  const course = String(memberInput.course || '').trim();

  if (!st_id || !name || !lname || dob.length !== 6 || !email || !course) {
    throw new Error('กรุณากรอกข้อมูลสมาชิกให้ครบถ้วนและเลือกวันเดือนปีเกิดจากปฏิทิน');
  }
  if (['นาย', 'นางสาว', 'นาง'].indexOf(prefix) === -1) {
    throw new Error('กรุณาเลือกคำนำหน้าชื่อ (นาย, นางสาว, นาง)');
  }

  const ss = getSpreadsheet(sheetIdOverride);
  const sheet = ensureSheet(ss, MEMBER_SHEET_NAME, MEMBER_HEADERS);
  const rows = sheet.getDataRange().getDisplayValues();

  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim().toLowerCase() === st_id.toLowerCase()) {
      throw new Error('รหัสนักศึกษา ' + st_id + ' มีอยู่ในระบบแล้ว กรุณาเข้าสู่ระบบ');
    }
  }

  sheet.appendRow([st_id, prefix, name, lname, "'" + dob, email, course]);

  return {
    st_id: st_id,
    prefix: prefix,
    name: name,
    lname: lname,
    dob: dob,
    email: email,
    course: course,
  };
}

function loginMember(stIdInput, dobInput, sheetIdOverride) {
  const st_id = String(stIdInput || '').trim();
  const dob = normalizeDob(dobInput);
  if (!st_id || !dob) {
    throw new Error('กรุณากรอกรหัสนักศึกษาและเลือกวันเดือนปีเกิดจากปฏิทิน');
  }

  const ss = getSpreadsheet(sheetIdOverride);
  const sheet = ensureSheet(ss, MEMBER_SHEET_NAME, MEMBER_HEADERS);
  const rows = sheet.getDataRange().getDisplayValues();

  for (let i = 1; i < rows.length; i++) {
    const rowId = String(rows[i][0]).trim();
    const rowDob = normalizeDob(rows[i][4]);
    if (rowId.toLowerCase() === st_id.toLowerCase() && dobMatches(rowDob, dob)) {
      return {
        st_id: rowId,
        prefix: rows[i][1],
        name: rows[i][2],
        lname: rows[i][3],
        dob: rowDob,
        email: rows[i][5],
        course: rows[i][6],
      };
    }
  }

  throw new Error('ไม่พบข้อมูลนักศึกษา หรือวันเดือนปีเกิด (รหัสผ่าน) ไม่ถูกต้อง');
}

function interpret8Q(totalScore) {
  if (totalScore === 0) {
    return {
      level: 'none',
      emoji: '😊',
      result_text: 'ไม่มีแนวโน้มที่จะฆ่าตัวตายในปัจจุบัน',
    };
  }
  if (totalScore <= 8) {
    return {
      level: 'mild',
      emoji: '🌤️',
      result_text: 'มีแนวโน้มที่จะฆ่าตัวตายในปัจจุบัน ระดับน้อย',
    };
  }
  if (totalScore <= 16) {
    return {
      level: 'moderate',
      emoji: '🧡',
      result_text: 'มีแนวโน้มที่จะฆ่าตัวตายในปัจจุบัน ระดับปานกลาง',
    };
  }
  return {
    level: 'severe',
    emoji: '🆘',
    result_text: 'มีแนวโน้มที่จะฆ่าตัวตายในปัจจุบัน ระดับรุนแรง',
  };
}

function submitAssessment(stIdInput, answers, sheetIdOverride) {
  const st_id = String(stIdInput || '').trim();
  if (!st_id) throw new Error('กรุณาเข้าสู่ระบบก่อนทำแบบประเมิน');

  const q1 = Number(answers.q1) === 1 ? 1 : 0;
  const q2 = Number(answers.q2) === 2 ? 2 : 0;
  const q3 = Number(answers.q3) === 6 ? 6 : 0;
  const q3_1 = q3 === 6 && Number(answers.q3_1) === 8 ? 8 : 0;
  const q4 = Number(answers.q4) === 8 ? 8 : 0;
  const q5 = Number(answers.q5) === 9 ? 9 : 0;
  const q6 = Number(answers.q6) === 4 ? 4 : 0;
  const q7 = Number(answers.q7) === 10 ? 10 : 0;
  const q8 = Number(answers.q8) === 4 ? 4 : 0;

  const total_score = q1 + q2 + q3 + q3_1 + q4 + q5 + q6 + q7 + q8;
  const interp = interpret8Q(total_score);

  const ss = getSpreadsheet(sheetIdOverride);
  const sheet = ensureSheet(ss, ASSESSMENT_SHEET_NAME, ASSESSMENT_HEADERS);
  const now = new Date();
  const date_time = Utilities.formatDate(now, 'Asia/Bangkok', 'yyyy-MM-dd HH:mm:ss');
  const seq = Math.max(1, sheet.getLastRow());
  const log_id =
    '8Q-' +
    Utilities.formatDate(now, 'Asia/Bangkok', 'yyyyMMdd') +
    '-' +
    ('0000' + seq).slice(-4);

  sheet.appendRow([
    log_id,
    st_id,
    date_time,
    q1,
    q2,
    q3,
    q3_1,
    q4,
    q5,
    q6,
    q7,
    q8,
    total_score,
    interp.result_text,
  ]);

  return {
    log_id: log_id,
    st_id: st_id,
    date_time: date_time,
    q1: q1,
    q2: q2,
    q3: q3,
    q3_1: q3_1,
    q4: q4,
    q5: q5,
    q6: q6,
    q7: q7,
    q8: q8,
    total_score: total_score,
    result_text: interp.result_text,
    risk_level: interp.level,
    emoji: interp.emoji,
  };
}

function getMemberHistory(stIdInput, sheetIdOverride) {
  const st_id = String(stIdInput || '').trim();
  const ss = getSpreadsheet(sheetIdOverride);
  const sheet = ensureSheet(ss, ASSESSMENT_SHEET_NAME, ASSESSMENT_HEADERS);
  const rows = sheet.getDataRange().getDisplayValues();
  const logs = [];

  for (let i = rows.length - 1; i >= 1; i--) {
    const r = rows[i];
    if (String(r[1]).trim() === st_id) {
      const score = Number(r[12]) || 0;
      const interp = interpret8Q(score);
      logs.push({
        log_id: r[0],
        st_id: r[1],
        date_time: r[2],
        q1: Number(r[3]) || 0,
        q2: Number(r[4]) || 0,
        q3: Number(r[5]) || 0,
        q3_1: Number(r[6]) || 0,
        q4: Number(r[7]) || 0,
        q5: Number(r[8]) || 0,
        q6: Number(r[9]) || 0,
        q7: Number(r[10]) || 0,
        q8: Number(r[11]) || 0,
        total_score: score,
        result_text: r[13] || interp.result_text,
        risk_level: interp.level,
        emoji: interp.emoji,
      });
    }
  }
  return logs;
}

function getDashboardStats(sheetIdOverride) {
  const ss = getSpreadsheet(sheetIdOverride);
  const mSheet = ensureSheet(ss, MEMBER_SHEET_NAME, MEMBER_HEADERS);
  const aSheet = ensureSheet(ss, ASSESSMENT_SHEET_NAME, ASSESSMENT_HEADERS);

  const mRows = mSheet.getDataRange().getDisplayValues();
  const aRows = aSheet.getDataRange().getDisplayValues();

  const totalMembers = Math.max(0, mRows.length - 1);
  const totalAssessments = Math.max(0, aRows.length - 1);
  const dist = { none: 0, mild: 0, moderate: 0, severe: 0 };
  let sum = 0;
  let maxScore = 0;
  let highRiskCount = 0;

  const memberCourse = {};
  const courseMap = {};
  const assessedSet = {};

  for (let i = 1; i < mRows.length; i++) {
    const sid = String(mRows[i][0]).trim();
    const course = String(mRows[i][6] || 'ไม่ระบุหลักสูตร').trim();
    memberCourse[sid] = course;
    if (!courseMap[course]) courseMap[course] = { members: 0, assessments: 0, scoreSum: 0, highRisk: 0 };
    courseMap[course].members++;
  }

  const qCounts = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const qLabels = ['ข้อ 1', 'ข้อ 2', 'ข้อ 3', 'ข้อ 3.1', 'ข้อ 4', 'ข้อ 5', 'ข้อ 6', 'ข้อ 7', 'ข้อ 8'];

  for (let i = 1; i < aRows.length; i++) {
    const r = aRows[i];
    const sid = String(r[1]).trim();
    assessedSet[sid] = true;
    const score = Number(r[12]) || 0;
    sum += score;
    if (score > maxScore) maxScore = score;
    if (score >= 9) highRiskCount++;
    const interp = interpret8Q(score);
    dist[interp.level]++;

    for (let q = 0; q < 9; q++) {
      if ((Number(r[3 + q]) || 0) > 0) qCounts[q]++;
    }

    const course = memberCourse[sid] || 'ไม่ระบุหลักสูตร';
    if (!courseMap[course]) courseMap[course] = { members: 0, assessments: 0, scoreSum: 0, highRisk: 0 };
    courseMap[course].assessments++;
    courseMap[course].scoreSum += score;
    if (score >= 9) courseMap[course].highRisk++;
  }

  const questionStats = qLabels.map(function (lbl, idx) {
    const c = qCounts[idx];
    return {
      label: lbl,
      count: c,
      pct: totalAssessments > 0 ? Number(((c / totalAssessments) * 100).toFixed(1)) : 0,
    };
  });

  const courseBreakdown = Object.keys(courseMap).map(function (k) {
    const d = courseMap[k];
    return {
      course: k,
      members: d.members,
      assessments: d.assessments,
      avgScore: d.assessments > 0 ? Number((d.scoreSum / d.assessments).toFixed(1)) : 0,
      highRisk: d.highRisk,
    };
  });

  const assessedCount = Object.keys(assessedSet).length;
  return {
    totalMembers: totalMembers,
    assessedMembersCount: assessedCount,
    participationRate: totalMembers > 0 ? Number(((assessedCount / totalMembers) * 100).toFixed(1)) : 0,
    totalAssessments: totalAssessments,
    averageScore: totalAssessments > 0 ? Number((sum / totalAssessments).toFixed(1)) : 0,
    maxScore: maxScore,
    highRiskCount: highRiskCount,
    distribution: dist,
    questionStats: questionStats,
    courseBreakdown: courseBreakdown,
  };
}
