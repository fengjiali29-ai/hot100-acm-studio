import type { AcmTestCase, CaseJudgeResult, JudgeRunSummary, Verdict } from '../types/acm'

/**
 * Normalizes ACM stdout: unifies CRLF -> LF, strips trailing whitespace on each line,
 * and trims trailing empty lines.
 */
export function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/\n+$/g, '')
}

interface ExecutionOutcome {
  ok: boolean
  output: string
  durationMs: number
  timedOut?: boolean
  errorMessage?: string
}

/**
 * Runs user code in an isolated Blob Web Worker with hard TLE timeout termination.
 * Prevents infinite loops from freezing the browser UI.
 */
export function runCodeInSandbox(
  userCode: string,
  stdin: string,
  timeoutMs = 1500,
): Promise<ExecutionOutcome> {
  if (typeof Worker === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return Promise.resolve(runCodeSync(userCode, stdin))
  }

  const workerSource = `
    self.onmessage = function(e) {
      const { userCode, stdin } = e.data;
      const t0 = performance.now();
      try {
        const logs = [];
        const customConsole = {
          log: (...args) => logs.push(args.map((a) => String(a)).join(' '))
        };
        const factory = new Function('console', userCode + ';\\nif (typeof solve !== "function") { throw new Error("未定义 solve(input) 函数"); }\\nreturn solve;');
        const solveFn = factory(customConsole);
        const ret = solveFn(stdin);
        const output = (ret !== undefined && ret !== null && String(ret).length > 0)
          ? String(ret)
          : logs.join('\\n');
        self.postMessage({
          ok: true,
          output,
          durationMs: Number((performance.now() - t0).toFixed(2))
        });
      } catch (err) {
        self.postMessage({
          ok: false,
          output: '',
          durationMs: Number((performance.now() - t0).toFixed(2)),
          errorMessage: err && err.message ? err.message : String(err)
        });
      }
    };
  `

  return new Promise((resolve) => {
    const blob = new Blob([workerSource], { type: 'application/javascript' })
    const workerUrl = URL.createObjectURL(blob)
    const worker = new Worker(workerUrl)
    let settled = false

    const cleanup = () => {
      worker.terminate()
      URL.revokeObjectURL(workerUrl)
    }

    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      cleanup()
      resolve({
        ok: false,
        output: '',
        durationMs: timeoutMs,
        timedOut: true,
        errorMessage: `执行超时 (超过 ${timeoutMs} ms，可能存在死循环)`,
      })
    }, timeoutMs)

    worker.onmessage = (event: MessageEvent<ExecutionOutcome>) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      cleanup()
      resolve(event.data)
    }

    worker.onerror = (event) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      cleanup()
      resolve({
        ok: false,
        output: '',
        durationMs: 0,
        errorMessage: event.message || '沙箱运行异常',
      })
    }

    worker.postMessage({ userCode, stdin })
  })
}

/**
 * Synchronous runner used in unit tests / environments without Web Workers.
 */
export function runCodeSync(userCode: string, stdin: string): ExecutionOutcome {
  const t0 = performance.now()
  try {
    const logs: string[] = []
    const customConsole = {
      log: (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' ')),
    }
    const factory = new Function(
      'console',
      `${userCode};\nif (typeof solve !== "function") { throw new Error("未定义 solve(input) 函数"); }\nreturn solve;`,
    ) as (c: typeof customConsole) => (input: string) => unknown
    const solveFn = factory(customConsole)
    const ret = solveFn(stdin)
    const output =
      ret !== undefined && ret !== null && String(ret).length > 0 ? String(ret) : logs.join('\n')
    return {
      ok: true,
      output,
      durationMs: Number((performance.now() - t0).toFixed(2)),
    }
  } catch (err) {
    return {
      ok: false,
      output: '',
      durationMs: Number((performance.now() - t0).toFixed(2)),
      errorMessage: err instanceof Error ? err.message : String(err),
    }
  }
}

export async function judgeAllCases(
  userCode: string,
  testCases: AcmTestCase[],
  timeLimitMs = 1500,
): Promise<JudgeRunSummary> {
  const results: CaseJudgeResult[] = []
  let passed = 0
  let totalMs = 0
  let overall: Verdict = 'AC'

  for (const tc of testCases) {
    const outcome = await runCodeInSandbox(userCode, tc.input, timeLimitMs)
    totalMs += outcome.durationMs

    let verdict: Verdict
    if (outcome.timedOut) {
      verdict = 'TLE'
    } else if (!outcome.ok) {
      verdict = 'RE'
    } else if (normalizeOutput(outcome.output) === normalizeOutput(tc.expectedOutput)) {
      verdict = 'AC'
      passed++
    } else {
      verdict = 'WA'
    }

    if (verdict !== 'AC' && overall === 'AC') {
      overall = verdict
    }

    results.push({
      caseId: tc.id,
      label: tc.label,
      verdict,
      durationMs: outcome.durationMs,
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      actualOutput: outcome.output,
      errorMessage: outcome.errorMessage,
    })
  }

  return {
    overall,
    passed,
    total: testCases.length,
    totalMs: Number(totalMs.toFixed(2)),
    results,
  }
}
