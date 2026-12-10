export type Difficulty = 'Easy' | 'Medium' | 'Hard'

export type MasteryStatus = 'todo' | 'ac' | 'review'

export type Verdict = 'AC' | 'WA' | 'RE' | 'TLE'

export interface AcmTestCase {
  id: string
  label: string
  input: string
  expectedOutput: string
}

export interface AcmProblem {
  id: string
  number: number
  title: string
  category: string
  difficulty: Difficulty
  timeLimitMs: number
  description: string
  inputFormat: string
  outputFormat: string
  constraints: string[]
  hints: string[]
  complexity: {
    time: string
    space: string
  }
  starterCode: string
  referenceCode: string
  testCases: AcmTestCase[]
}

export interface CaseJudgeResult {
  caseId: string
  label: string
  verdict: Verdict
  durationMs: number
  input: string
  expectedOutput: string
  actualOutput: string
  errorMessage?: string
}

export interface JudgeRunSummary {
  overall: Verdict
  passed: number
  total: number
  totalMs: number
  results: CaseJudgeResult[]
}

export interface ProblemProgress {
  status: MasteryStatus
  code: string
  notes: string
  lastVerdict?: Verdict
  updatedAt: number
}
