export type PrefixOption = 'นาย' | 'นางสาว' | 'นาง';

export type RiskLevel = 'none' | 'mild' | 'moderate' | 'severe';

export interface Member {
  st_id: string;
  prefix: PrefixOption;
  name: string;
  lname: string;
  dob: string; // ววดดปป (6 digits, Thai Buddhist Era DDMMYY, read-only from calendar)
  email: string;
  course: string;
  created_at?: string;
}

export interface SafeMemberProfile {
  st_id: string;
  prefix: PrefixOption;
  name: string;
  lname: string;
  dob: string;
  email: string;
  course: string;
  created_at?: string;
}

export interface AssessmentAnswers {
  q1: 0 | 1;
  q2: 0 | 2;
  q3: 0 | 6;
  q3_1: 0 | 8;
  q4: 0 | 8;
  q5: 0 | 9;
  q6: 0 | 4;
  q7: 0 | 10;
  q8: 0 | 4;
}

export interface AssessmentLog extends AssessmentAnswers {
  log_id: string;
  st_id: string;
  date_time: string;
  total_score: number;
  result_text: string;
  risk_level: RiskLevel;
}

export interface RiskInterpretation {
  level: RiskLevel;
  label: string;
  shortLabel: string;
  scoreRange: string;
  emoji: string;
  summary: string;
  recommendations: string[];
  urgentHelp: boolean;
}

export interface QuestionStatItem {
  id: keyof AssessmentAnswers;
  label: string;
  shortTitle: string;
  yesCount: number;
  noCount: number;
  yesPercent: number;
  weight: number;
}

export interface DailyTrendItem {
  date: string;
  count: number;
  avgScore: number;
  highRiskCount: number;
}

export interface PrefixStatItem {
  prefix: string;
  members: number;
  assessments: number;
  avgScore: number;
}

export interface CourseStatItem {
  course: string;
  members: number;
  assessments: number;
  avgScore: number;
  highRiskCount: number;
}

export interface DashboardStats {
  totalMembers: number;
  assessedMembersCount: number;
  participationRate: number;
  totalAssessments: number;
  averageScore: number;
  minScore: number;
  maxScore: number;
  highRiskCount: number;
  urgentCount: number;
  distribution: {
    none: number;
    mild: number;
    moderate: number;
    severe: number;
  };
  questionStats: QuestionStatItem[];
  dailyTrend: DailyTrendItem[];
  prefixBreakdown: PrefixStatItem[];
  courseBreakdown: CourseStatItem[];
  recentLogs: Array<{
    log_id: string;
    date_time: string;
    total_score: number;
    result_text: string;
    risk_level: RiskLevel;
    course: string;
  }>;
}

export interface SheetSyncStatus {
  spreadsheetId: string;
  sheetUrl: string;
  appsScriptConfigured: boolean;
  lastSyncedAt: string | null;
  lastSyncMessage: string | null;
}
