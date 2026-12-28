export type LessonId =
  | 'w00-overview'
  | 'w01-p1'
  | 'w01-p2'
  | 'w01-p3'
  | 'w01-p4'
  | 'w02-p0'
  | 'w02-p1'
  | 'w02-p2'
  | 'w02-p3'
  | 'w02-p4'
  | 'w03-p0'
  | 'w03-p1'
  | 'w03-p2'
  | 'w03-p3'
  | 'w03-p4'
  | 'w04-p0'
  | 'w04-p1'
  | 'w04-p2'
  | 'w04-p3'
  | 'w04-p4'
  | 'w05-p0'
  | 'w05-p1'
  | 'w05-p2'
  | 'w05-p3'
  | 'w05-p4';

export type InspectorTabId = 'quiz' | 'step' | 'deepdive' | 'lab';

export type GlossaryCategoryId =
  | 'basics'
  | 'w01-p1'
  | 'w01-p2'
  | 'w01-p3'
  | 'w01-p4'
  | 'w02'
  | 'w03'
  | 'w04'
  | 'w05'
  | 'overview';

export interface GlossaryTerm {
  id: string;
  term: string;
  subtitle?: string;
  category: GlossaryCategoryId;
  lessons: LessonId[];
  aliases?: string[];
  summary: string;
  analogy: string;
  examPoint: string;
  relatedIds?: string[];
}

export interface QuizChoice {
  id: string;
  label: string;
  text: string;
  correct: boolean;
  rationale: string;
}

export interface QuizQuestion {
  title: string;
  scenario: string;
  choices: QuizChoice[];
  summary: string;
}

export interface MiniQuiz {
  prompt: string;
  answer: string;
}

export interface DocLink {
  label: string;
  url: string;
}

export interface ConsoleScreenAnnotation {
  label: string;
  detail: string;
}

export interface ConsoleScreenRef {
  id: string;
  title: string;
  menuPath: string;
  consoleUrl: string;
  /** Relative path served from app/public (set once captured and masked). */
  imagePath?: string;
  /** Target output file path inside the repository for /browser capture. */
  expectedFile: string;
  width?: number;
  height?: number;
  caption: string;
  lookFor: ConsoleScreenAnnotation[];
}

export interface StepInsight {
  stepNumber: number;
  totalSteps: number;
  badge: string;
  title: string;
  subtitle: string;
  explanation: string;
  kvPairs: { label: string; value: string; tone?: 'neutral' | 'allow' | 'deny' | 'warn' | 'info' }[];
  payloadTitle?: string;
  payloadJson?: string;
}

export interface LessonStoryBridge {
  nextLessonId?: LessonId;
  nextLabel: string;
  teaser: string;
}

export interface LessonStory {
  episodeLabel: string;
  hookTitle: string;
  request: string;
  goal: string;
  challenge: string;
  nextBridge?: LessonStoryBridge;
}

export interface LabPredictionItem {
  id: string;
  question: string;
  placeholder: string;
}

export interface LabCommandStep {
  title: string;
  scopeNote?: string;
  purpose: string;
  command: string;
  observe: string;
}

export interface LabHiddenActorItem {
  label: string;
  detail: string;
}

export interface IdentityFlowItem {
  flow: string;
  principalType: '自作 SA' | 'Google 管理サービスエージェント' | '開発者 / 呼び出し元';
  principalDetail: string;
  tokenMechanism: string;
}

export interface FillInBlankItem {
  id: string;
  category: string;
  prompt: string;
  choices: string[];
  answerIndex: number;
  explanation: string;
}

export interface LabGuideData {
  title: string;
  sandboxSummary: string;
  predictions: LabPredictionItem[];
  handDrawTheme: string;
  handDrawChecklist: string[];
  fillInBlanksTitle?: string;
  fillInBlanks?: FillInBlankItem[];
  commandScopeLegend?: string;
  minimalCommands: LabCommandStep[];
  voiceExplainPrompts: string[];
  hiddenActorsTitle: string;
  hiddenActors: LabHiddenActorItem[];
  hierarchyLevelsTitle: string;
  hierarchyLevels: LabHiddenActorItem[];
  milestoneNote?: { title: string; body: string };
}

export interface LessonBoundaryQa {
  question: string;
  answer: string;
  takeaway?: string;
}

export interface LessonData {
  id: LessonId;
  week: number;
  part: number;
  domain:
    | '全体像'
    | 'IAM'
    | 'Auth'
    | 'Hierarchy'
    | 'FinOps'
    | '全体マップ'
    | '実行モデル'
    | 'リリース'
    | 'スケール'
    | 'レジストリ'
    | '版管理・保管'
    | '状態・参照'
    | '非同期・冪等性'
    | '定期起動'
    | '認証基盤・全体図'
    | 'ビルド・CI'
    | 'ログ・監査'
    | '監視・アラート'
    | 'リリース検証'
    | 'ネットワーク基礎・全体図'
    | 'VPC・サブネット'
    | 'ルート・FW'
    | 'PGA・Cloud NAT'
    | 'Cloud Run 接続';
  shortTitle: string;
  title: string;
  tagline: string;
  story: LessonStory;
  visualTypeLabel: string;
  estimatedMinutes: number;
  identityFlows?: IdentityFlowItem[];
  examQuiz: QuizQuestion;
  thinkingChart?: { label: string; detail: string }[];
  decisionPrinciple?: string;
  foundationIntro?: {
    heading: string;
    body: string;
    callout?: string;
  };
  deepDiveParagraphs: { heading: string; body: string; callout?: string }[];
  decisionCasesTitle?: string;
  decisionCases?: {
    situation: string;
    choice: string;
    whyAndTradeoff: string;
  }[];
  boundaryQa?: LessonBoundaryQa[];
  miniQuiz: MiniQuiz;
  flipCondition?: string;
  docLinks: DocLink[];
  consoleScreens?: ConsoleScreenRef[];
  ankiCardIds: string[];
  labPredictionPrompt: string;
  labGuide?: LabGuideData;
}

export interface RoadmapPreviewWeek {
  week: number;
  stage: string;
  title: string;
  topics: string;
  status: 'active' | 'upcoming';
}
