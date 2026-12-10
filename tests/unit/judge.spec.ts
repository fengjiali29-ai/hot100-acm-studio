import { describe, expect, it } from 'vitest'
import { ACM_PROBLEMS } from '../../src/data/problems'
import { judgeAllCases, normalizeOutput } from '../../src/utils/judge'

describe('ACM Judge Engine', () => {
  it('normalizes CRLF line endings and trailing spaces', () => {
    expect(normalizeOutput('1 2  \r\n3 4\t\r\n\r\n')).toBe('1 2\n3 4')
  })

  it('reports WA when output differs and RE on runtime error', async () => {
    const cases = [{ id: 'c1', label: 'Sample', input: '1 2', expectedOutput: '3' }]

    const wa = await judgeAllCases('function solve() { return "999" }', cases)
    expect(wa.overall).toBe('WA')
    expect(wa.passed).toBe(0)

    const re = await judgeAllCases('function solve() { throw new Error("boom") }', cases)
    expect(re.overall).toBe('RE')
    expect(re.results[0]?.errorMessage).toContain('boom')
  })

  it('verifies all reference solutions pass 100% of built-in ACM test cases', async () => {
    for (const problem of ACM_PROBLEMS) {
      const summary = await judgeAllCases(problem.referenceCode, problem.testCases, problem.timeLimitMs)
      expect(summary.overall, `Problem #${problem.number} (${problem.id}) failed`).toBe('AC')
      expect(summary.passed).toBe(problem.testCases.length)
    }
  })
})
