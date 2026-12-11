import type { AcmProblem, AcmTestCase, Difficulty } from '../../types/acm'

export interface CompactProblemSpec {
  id: string
  number: number
  title: string
  category: string
  difficulty: Difficulty
  description: string
  inputFormat: string
  outputFormat: string
  constraints: string[]
  hints: string[]
  time: string
  space: string
  pyStarter: string
  jsStarter: string
  pyRef: string
  jsRef: string
  cases: Array<[label: string, input: string, expectedOutput: string]>
}

export function p(spec: CompactProblemSpec): AcmProblem {
  const testCases: AcmTestCase[] = spec.cases.map(([label, input, expectedOutput], idx) => ({
    id: `${spec.id}-tc${idx + 1}`,
    label,
    input,
    expectedOutput,
  }))

  return {
    id: spec.id,
    number: spec.number,
    title: spec.title,
    category: spec.category,
    difficulty: spec.difficulty,
    timeLimitMs: 1500,
    description: spec.description,
    inputFormat: spec.inputFormat,
    outputFormat: spec.outputFormat,
    constraints: spec.constraints,
    hints: spec.hints,
    complexity: { time: spec.time, space: spec.space },
    starterCode: {
      python: spec.pyStarter.trimStart(),
      javascript: spec.jsStarter.trimStart(),
    },
    referenceCode: {
      python: spec.pyRef.trimStart(),
      javascript: spec.jsRef.trimStart(),
    },
    testCases,
  }
}
