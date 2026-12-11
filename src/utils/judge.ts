import type {
  AcmTestCase,
  CaseJudgeResult,
  JudgeRunSummary,
  Language,
  Verdict,
} from '../types/acm'

export type PyodideEngineState = 'idle' | 'loading' | 'ready' | 'error'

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

export interface ExecutionOutcome {
  ok: boolean
  output: string
  durationMs: number
  timedOut?: boolean
  errorMessage?: string
}

// Reusable Pyodide Web Worker for fast Python 3 execution after first boot
let pyWorker: Worker | null = null
let pyWorkerReadyPromise: Promise<void> | null = null
let pyWorkerState: PyodideEngineState = 'idle'
const stateListeners = new Set<(state: PyodideEngineState) => void>()

function setPyState(next: PyodideEngineState) {
  pyWorkerState = next
  for (const listener of stateListeners) {
    listener(next)
  }
}

export function subscribePyodideState(listener: (state: PyodideEngineState) => void): () => void {
  stateListeners.add(listener)
  listener(pyWorkerState)
  return () => stateListeners.delete(listener)
}

function resetPyWorker() {
  if (pyWorker) {
    pyWorker.terminate()
    pyWorker = null
  }
  pyWorkerReadyPromise = null
  setPyState('idle')
}

function ensurePyWorker(): Promise<Worker> {
  if (pyWorker && pyWorkerReadyPromise) {
    return pyWorkerReadyPromise.then(() => pyWorker!)
  }

  const pyWorkerSource = `
    let pyodide = null;
    async function init() {
      importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.5/full/pyodide.js');
      pyodide = await loadPyodide({
        indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/'
      });
      self.postMessage({ type: 'ready' });
    }
    init().catch((err) => {
      self.postMessage({ type: 'init-error', error: err && err.message ? err.message : String(err) });
    });

    self.onmessage = async function(e) {
      const { id, code, stdin } = e.data;
      const t0 = performance.now();
      try {
        pyodide.globals.set('__acm_stdin__', stdin);
        pyodide.globals.set('__acm_code__', code);
        const out = await pyodide.runPythonAsync(\`
import sys, io, traceback
sys.stdin = io.StringIO(__acm_stdin__)
__buf = io.StringIO()
__old_out = sys.stdout
sys.stdout = __buf
__err_msg = None
try:
    __ns = {'__name__': '__main__'}
    exec(compile(__acm_code__, '<acm>', 'exec'), __ns)
except SystemExit:
    pass
except Exception:
    __err_msg = traceback.format_exc(limit=4)
finally:
    sys.stdout = __old_out
(__err_msg, __buf.getvalue())
        \`);
        const jsRes = out.toJs();
        const errMsg = jsRes[0];
        const stdoutText = jsRes[1] || '';
        const durationMs = Number((performance.now() - t0).toFixed(2));
        if (errMsg) {
          self.postMessage({ type: 'result', id, ok: false, output: stdoutText, durationMs, errorMessage: String(errMsg) });
        } else {
          self.postMessage({ type: 'result', id, ok: true, output: String(stdoutText), durationMs });
        }
      } catch (err) {
        self.postMessage({
          type: 'result',
          id,
          ok: false,
          output: '',
          durationMs: Number((performance.now() - t0).toFixed(2)),
          errorMessage: err && err.message ? err.message : String(err)
        });
      }
    };
  `

  setPyState('loading')
  const blob = new Blob([pyWorkerSource], { type: 'application/javascript' })
  const url = URL.createObjectURL(blob)
  const worker = new Worker(url)
  pyWorker = worker

  pyWorkerReadyPromise = new Promise<void>((resolve, reject) => {
    const bootTimer = setTimeout(() => {
      URL.revokeObjectURL(url)
      resetPyWorker()
      setPyState('error')
      reject(new Error('Python 3 (Pyodide) 引擎加载超时，请检查网络或切换 JavaScript 模式运行。'))
    }, 35_000)

    const onInit = (event: MessageEvent) => {
      if (event.data?.type === 'ready') {
        clearTimeout(bootTimer)
        worker.removeEventListener('message', onInit)
        URL.revokeObjectURL(url)
        setPyState('ready')
        resolve()
      } else if (event.data?.type === 'init-error') {
        clearTimeout(bootTimer)
        worker.removeEventListener('message', onInit)
        URL.revokeObjectURL(url)
        resetPyWorker()
        setPyState('error')
        reject(new Error(`Python 引擎初始化失败：${event.data.error}`))
      }
    }
    worker.addEventListener('message', onInit)
    worker.onerror = (ev) => {
      clearTimeout(bootTimer)
      URL.revokeObjectURL(url)
      resetPyWorker()
      setPyState('error')
      reject(new Error(ev.message || 'Python Worker 启动失败'))
    }
  })

  return pyWorkerReadyPromise.then(() => worker)
}

let pyReqCounter = 0

async function runPythonInSandbox(
  userCode: string,
  stdin: string,
  timeoutMs: number,
): Promise<ExecutionOutcome> {
  let worker: Worker
  try {
    worker = await ensurePyWorker()
  } catch (err) {
    return {
      ok: false,
      output: '',
      durationMs: 0,
      errorMessage: err instanceof Error ? err.message : String(err),
    }
  }

  const reqId = ++pyReqCounter
  return new Promise<ExecutionOutcome>((resolve) => {
    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      resetPyWorker()
      resolve({
        ok: false,
        output: '',
        durationMs: timeoutMs,
        timedOut: true,
        errorMessage: `执行超时 (超过 ${timeoutMs} ms，已强制终止 Python 沙箱)`,
      })
    }, timeoutMs)

    const onMsg = (event: MessageEvent) => {
      if (event.data?.type !== 'result' || event.data?.id !== reqId) return
      if (settled) return
      settled = true
      clearTimeout(timer)
      worker.removeEventListener('message', onMsg)
      resolve({
        ok: Boolean(event.data.ok),
        output: String(event.data.output ?? ''),
        durationMs: Number(event.data.durationMs ?? 0),
        errorMessage: event.data.errorMessage,
      })
    }

    worker.addEventListener('message', onMsg)
    worker.postMessage({ id: reqId, code: userCode, stdin })
  })
}

function runJsInSandbox(
  userCode: string,
  stdin: string,
  timeoutMs = 1500,
): Promise<ExecutionOutcome> {
  if (typeof Worker === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return Promise.resolve(runJsSync(userCode, stdin))
  }

  const workerSource = `
    self.onmessage = function(e) {
      const { userCode, stdin } = e.data;
      const t0 = performance.now();
      try {
        const logs = [];
        const lines = stdin.replace(/\\r\\n/g, '\\n').split('\\n');
        let lineCursor = 0;
        const readline = () => (lineCursor < lines.length ? lines[lineCursor++] : undefined);
        const customConsole = {
          log: (...args) => logs.push(args.map((a) => String(a)).join(' '))
        };
        const factory = new Function(
          'console',
          'readline',
          '__stdin__',
          userCode + ';\\nreturn typeof solve === "function" ? solve(__stdin__) : undefined;'
        );
        const ret = factory(customConsole, readline, stdin);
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

export function runJsSync(userCode: string, stdin: string): ExecutionOutcome {
  const t0 = performance.now()
  try {
    const logs: string[] = []
    const lines = stdin.replace(/\r\n/g, '\n').split('\n')
    let lineCursor = 0
    const readline = () => (lineCursor < lines.length ? lines[lineCursor++] : undefined)
    const customConsole = {
      log: (...args: unknown[]) => logs.push(args.map((a) => String(a)).join(' ')),
    }
    const factory = new Function(
      'console',
      'readline',
      '__stdin__',
      `${userCode};\nreturn typeof solve === "function" ? solve(__stdin__) : undefined;`,
    ) as (c: typeof customConsole, rl: () => string | undefined, s: string) => unknown
    const ret = factory(customConsole, readline, stdin)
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

export async function runCodeInSandbox(
  language: Language,
  userCode: string,
  stdin: string,
  timeoutMs = 2000,
): Promise<ExecutionOutcome> {
  if (language === 'cpp') {
    return {
      ok: false,
      output: '',
      durationMs: 0,
      errorMessage:
        '浏览器端暂不内置 g++ 编译器；请点击右上角「下载 main.cpp」本地执行 g++ -O2 -std=c++17 main.cpp -o main && ./main，或切换 Python 3 / JavaScript 在线实时判题。',
    }
  }
  if (language === 'python') {
    return runPythonInSandbox(userCode, stdin, Math.max(timeoutMs, 2500))
  }
  return runJsInSandbox(userCode, stdin, timeoutMs)
}

export async function judgeAllCases(
  language: Language,
  userCode: string,
  testCases: AcmTestCase[],
  timeLimitMs = 1500,
): Promise<JudgeRunSummary> {
  const results: CaseJudgeResult[] = []
  let passed = 0
  let totalMs = 0
  let overall: Verdict = 'AC'

  for (const tc of testCases) {
    const outcome = await runCodeInSandbox(language, userCode, tc.input, timeLimitMs)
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
    language,
    overall,
    passed,
    total: testCases.length,
    totalMs: Number(totalMs.toFixed(2)),
    results,
  }
}
