import { AssessmentAnswers, RiskInterpretation, RiskLevel } from '../types/assessment';

export interface Question8Q {
  id: keyof AssessmentAnswers;
  numberLabel: string;
  timeframe: string;
  text: string;
  note?: string;
  noLabel: string;
  yesLabel: string;
  noScore: 0;
  yesScore: number;
  isSubQuestion?: boolean;
}

export const QUESTIONS_8Q: Question8Q[] = [
  {
    id: 'q1',
    numberLabel: 'ข้อที่ 1',
    timeframe: 'ใน 1 เดือนที่ผ่านมารวมวันนี้',
    text: 'คิดอยากตาย หรือ คิดว่าตายไปจะดีกว่า',
    noLabel: 'ไม่มี',
    yesLabel: 'มี',
    noScore: 0,
    yesScore: 1,
  },
  {
    id: 'q2',
    numberLabel: 'ข้อที่ 2',
    timeframe: 'ใน 1 เดือนที่ผ่านมารวมวันนี้',
    text: 'อยากทำร้ายตัวเอง หรือ ทำให้ตัวเองบาดเจ็บ',
    noLabel: 'ไม่มี',
    yesLabel: 'มี',
    noScore: 0,
    yesScore: 2,
  },
  {
    id: 'q3',
    numberLabel: 'ข้อที่ 3',
    timeframe: 'ใน 1 เดือนที่ผ่านมารวมวันนี้',
    text: 'คิดเกี่ยวกับการฆ่าตัวตาย',
    note: 'หมายเหตุ: หากตอบว่า "มี" ระบบจะถามข้อ 3.1 ต่อ แต่หากตอบว่า "ไม่มี" ระบบจะข้ามไปข้อ 4 อัตโนมัติ',
    noLabel: 'ไม่มี',
    yesLabel: 'มี',
    noScore: 0,
    yesScore: 6,
  },
  {
    id: 'q3_1',
    numberLabel: 'ข้อที่ 3.1',
    timeframe: 'คำถามเพิ่มเติมจากข้อที่ 3',
    text: 'ท่านสามารถควบคุมความอยากฆ่าตัวตายที่ท่านคิดอยู่นั้นได้หรือไม่ หรือ บอกได้ไหมว่าคงจะไม่ทำตามความคิดนั้นในขณะนี้',
    note: 'ไม่มี = ควบคุมได้ (0 คะแนน) | มี = ควบคุมไม่ได้ (8 คะแนน)',
    noLabel: 'ควบคุมได้ (ไม่มี)',
    yesLabel: 'ควบคุมไม่ได้ (มี)',
    noScore: 0,
    yesScore: 8,
    isSubQuestion: true,
  },
  {
    id: 'q4',
    numberLabel: 'ข้อที่ 4',
    timeframe: 'ใน 1 เดือนที่ผ่านมารวมวันนี้',
    text: 'มีแผนการที่จะฆ่าตัวตาย',
    noLabel: 'ไม่มี',
    yesLabel: 'มี',
    noScore: 0,
    yesScore: 8,
  },
  {
    id: 'q5',
    numberLabel: 'ข้อที่ 5',
    timeframe: 'ใน 1 เดือนที่ผ่านมารวมวันนี้',
    text: 'ได้เตรียมการที่จะทำร้ายตนเองหรือเตรียมการจะฆ่าตัวตาย โดยตั้งใจว่าจะให้ตายจริงๆ',
    noLabel: 'ไม่มี',
    yesLabel: 'มี',
    noScore: 0,
    yesScore: 9,
  },
  {
    id: 'q6',
    numberLabel: 'ข้อที่ 6',
    timeframe: 'ใน 1 เดือนที่ผ่านมารวมวันนี้',
    text: 'ได้ทำให้ตนเองบาดเจ็บแต่ไม่ตั้งใจที่จะทำให้เสียชีวิต',
    noLabel: 'ไม่มี',
    yesLabel: 'มี',
    noScore: 0,
    yesScore: 4,
  },
  {
    id: 'q7',
    numberLabel: 'ข้อที่ 7',
    timeframe: 'ใน 1 เดือนที่ผ่านมารวมวันนี้',
    text: 'ได้พยายามฆ่าตัวตายโดยคาดหวัง/ตั้งใจที่จะให้ตาย',
    noLabel: 'ไม่มี',
    yesLabel: 'มี',
    noScore: 0,
    yesScore: 10,
  },
  {
    id: 'q8',
    numberLabel: 'ข้อที่ 8',
    timeframe: 'ตลอดชีวิตที่ผ่านมา',
    text: 'ท่านเคยพยายามฆ่าตัวตาย',
    noLabel: 'ไม่มี',
    yesLabel: 'มี',
    noScore: 0,
    yesScore: 4,
  },
];

export const RISK_CRITERIA: RiskInterpretation[] = [
  {
    level: 'none',
    label: 'ไม่มีแนวโน้มที่จะฆ่าตัวตายในปัจจุบัน',
    shortLabel: 'ไม่มีแนวโน้ม',
    scoreRange: '0 คะแนน',
    emoji: '😊',
    summary: 'สุขภาพจิตในเกณฑ์ปกติ ไม่พบสัญญาณความเสี่ยงต่อการทำร้ายตนเองในปัจจุบัน',
    recommendations: [
      'หมั่นสังเกตอารมณ์และความเครียดของตนเองอย่างสม่ำเสมอ',
      'พักผ่อนให้เพียงพอ ออกกำลังกาย และทำกิจกรรมที่สร้างความผ่อนคลาย',
      'พูดคุยแลกเปลี่ยนความรู้สึกกับเพื่อนสนิท ครอบครัว หรืออาจารย์ที่ปรึกษาเมื่อมีความกังวล',
    ],
    urgentHelp: false,
  },
  {
    level: 'mild',
    label: 'มีแนวโน้มที่จะฆ่าตัวตายในปัจจุบัน ระดับน้อย',
    shortLabel: 'ระดับน้อย',
    scoreRange: '1 – 8 คะแนน',
    emoji: '🌤️',
    summary: 'เริ่มมีความเครียดหรือความคิดด้านลบเล็กน้อย ควรได้รับกำลังใจและการดูแลตนเองอย่างใกล้ชิด',
    recommendations: [
      'เปิดใจพูดคุยระบายความรู้สึกกับคนใกล้ชิดที่ไว้ใจได้ เช่น ครอบครัว เพื่อน หรืออาจารย์ที่ปรึกษา',
      'หลีกเลี่ยงการอยู่คนเดียวเป็นเวลานาน และหากิจกรรมผ่อนคลายความเครียดที่ชื่นชอบ',
      'สามารถปรึกษานักจิตวิทยาประจำสถานศึกษา หรือโทรสายด่วนสุขภาพจิต 1323 เพื่อรับคำแนะนำ',
    ],
    urgentHelp: false,
  },
  {
    level: 'moderate',
    label: 'มีแนวโน้มที่จะฆ่าตัวตายในปัจจุบัน ระดับปานกลาง',
    shortLabel: 'ระดับปานกลาง',
    scoreRange: '9 – 16 คะแนน',
    emoji: '🧡',
    summary: 'พบสัญญาณความเสี่ยงในระดับปานกลาง แนะนำให้พูดคุยกับผู้เชี่ยวชาญหรืออาจารย์แนะแนวโดยเร็ว',
    recommendations: [
      'ติดต่อขอรับคำปรึกษาจากศูนย์ให้คำปรึกษาสุขภาพจิตของสถานศึกษา หรือโรงพยาบาลใกล้บ้าน',
      'โทรสายด่วนสุขภาพจิต 1323 ได้ตลอด 24 ชั่วโมง เพื่อพูดคุยกับผู้เชี่ยวชาญ',
      'แจ้งคนใกล้ชิดหรือผู้ปกครองให้รับทราบเพื่อช่วยดูแลและอยู่เป็นเพื่อนในช่วงเวลานี้',
      'เก็บสิ่งของอันตรายให้ห่างจากตัว และหลีกเลี่ยงการใช้แอลกอฮอล์หรือสารเสพติด',
    ],
    urgentHelp: true,
  },
  {
    level: 'severe',
    label: 'มีแนวโน้มที่จะฆ่าตัวตายในปัจจุบัน ระดับรุนแรง',
    shortLabel: 'ระดับรุนแรง',
    scoreRange: '17 – 52 คะแนน',
    emoji: '🆘',
    summary: 'มีความเสี่ยงสูงมากต่อการฆ่าตัวตายในปัจจุบัน ควรได้รับการดูแลช่วยเหลือจากบุคลากรทางการแพทย์หรือสายด่วนสุขภาพจิต 1323 ทันที',
    recommendations: [
      'โทรสายด่วนสุขภาพจิต 1323 หรือศูนย์ฉุกเฉินการแพทย์ 1669 ทันที (ให้บริการฟรีตลอด 24 ชั่วโมง)',
      'รีบเดินทางไปพบแพทย์หรือจิตแพทย์ที่โรงพยาบาลใกล้บ้านโดยมีผู้ปกครองหรือเพื่อนสนิทไปด้วย',
      'อย่าอยู่คนเดียวในขณะนี้ ขอให้ติดต่อครอบครัว เพื่อน หรืออาจารย์ให้อยู่เคียงข้างทันที',
      'นำสิ่งของที่อาจก่อให้เกิดอันตรายออกจากบริเวณใกล้ตัวทั้งหมด',
    ],
    urgentHelp: true,
  },
];

export function calculate8QScore(answers: Partial<AssessmentAnswers>): {
  totalScore: number;
  riskLevel: RiskLevel;
  interpretation: RiskInterpretation;
} {
  const q1 = answers.q1 ?? 0;
  const q2 = answers.q2 ?? 0;
  const q3 = answers.q3 ?? 0;
  // Rule: if q3 === 0 ("ไม่มี"), q3_1 must be 0
  const q3_1 = q3 === 0 ? 0 : (answers.q3_1 ?? 0);
  const q4 = answers.q4 ?? 0;
  const q5 = answers.q5 ?? 0;
  const q6 = answers.q6 ?? 0;
  const q7 = answers.q7 ?? 0;
  const q8 = answers.q8 ?? 0;

  const totalScore = q1 + q2 + q3 + q3_1 + q4 + q5 + q6 + q7 + q8;

  let riskLevel: RiskLevel = 'none';
  if (totalScore === 0) {
    riskLevel = 'none';
  } else if (totalScore <= 8) {
    riskLevel = 'mild';
  } else if (totalScore <= 16) {
    riskLevel = 'moderate';
  } else {
    riskLevel = 'severe';
  }

  const interpretation =
    RISK_CRITERIA.find((item) => item.level === riskLevel) ?? RISK_CRITERIA[0];

  return {
    totalScore,
    riskLevel,
    interpretation,
  };
}

export const SPREADSHEET_ID = '1cvuVfPJvadUSxmksxycuaJMeTEs2WHjzZar5J2ygdwA';
export const MEMBER_SHEET_NAME = 'Member';
export const ASSESSMENT_SHEET_NAME = 'ASSESSMENT';
