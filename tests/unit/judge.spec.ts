import { describe, expect, it } from 'vitest'
import { ACM_PROBLEMS } from '../../src/data/problems'
import { judgeAllCases, normalizeOutput } from '../../src/utils/judge'

describe('ACM Judge Engine & Full 67-Problem Bank Verification', () => {
  it('normalizes CRLF line endings and trailing spaces', () => {
    expect(normalizeOutput('1 2  \r\n3 4\t\r\n\r\n')).toBe('1 2\n3 4')
  })

  it('reports WA on mismatch and RE on runtime exception', async () => {
    const cases = [{ id: 'c1', label: 'Sample', input: '1 2', expectedOutput: '3' }]

    const wa = await judgeAllCases('javascript', 'function solve() { return "999" }', cases)
    expect(wa.overall).toBe('WA')
    expect(wa.passed).toBe(0)

    const re = await judgeAllCases('javascript', 'function solve() { throw new Error("boom") }', cases)
    expect(re.overall).toBe('RE')
    expect(re.results[0]?.errorMessage).toContain('boom')
  })

  it('supports readline() + console.log() ACM style in JavaScript', async () => {
    const cases = [{ id: 'rl', label: 'Readline', input: '3 5\n', expectedOutput: '8' }]
    const code = 'const [a, b] = readline().split(" ").map(Number); console.log(a + b);'
    const res = await judgeAllCases('javascript', code, cases)
    expect(res.overall).toBe('AC')
  })

  it('verifies every single JavaScript reference solution passes 100% of ACM test cases', async () => {
    expect(ACM_PROBLEMS.length).toBeGreaterThanOrEqual(65)
    for (const problem of ACM_PROBLEMS) {
      const summary = await judgeAllCases(
        'javascript',
        problem.referenceCode.javascript,
        problem.testCases,
        problem.timeLimitMs,
      )
      expect(summary.overall, `JS reference failed for #${problem.number} (${problem.id})`).toBe('AC')
      expect(summary.passed).toBe(problem.testCases.length)
    }
  })
})
