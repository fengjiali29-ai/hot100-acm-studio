<script setup lang="ts">
import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  RotateCcw,
  Sun,
  Terminal,
  Upload,
} from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import CodeEditor from './components/CodeEditor.vue'
import { ACM_PROBLEMS } from './data/problems'
import type {
  AcmProblem,
  JudgeRunSummary,
  Language,
  MasteryStatus,
  ProblemProgress,
} from './types/acm'
import {
  judgeAllCases,
  runCodeInSandbox,
  subscribePyodideState,
  type PyodideEngineState,
} from './utils/judge'

const STORAGE_KEY = 'hot100-acm-studio-progress-v2'

const darkTheme = ref(false)
const drawerOpen = ref(true)
const language = ref<Language>('python')
const pyState = ref<PyodideEngineState>('idle')

const searchQuery = ref('')
const selectedCategory = ref('全部')
const selectedDifficulty = ref<'all' | 'Easy' | 'Medium' | 'Hard'>('all')
const selectedStatus = ref<'all' | MasteryStatus>('all')

const activeProblemId = ref<string>(ACM_PROBLEMS[0]!.id)
const leftTab = ref<'statement' | 'solution' | 'notes'>('statement')
const consoleMode = ref<'judge' | 'custom'>('judge')
const selectedCaseIdx = ref(0)

const isRunning = ref(false)
const judgeSummary = ref<JudgeRunSummary | null>(null)
const customStdin = ref('')
const customStdout = ref('')
const customMeta = ref('')
const copiedTip = ref('')

// Study Timer
const elapsedSeconds = ref(0)
const timerRunning = ref(false)
let timerHandle: ReturnType<typeof setInterval> | null = null
let unsubPy: (() => void) | null = null

const progressMap = ref<Record<string, ProblemProgress>>({})
const importInputRef = ref<HTMLInputElement | null>(null)

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      progressMap.value = JSON.parse(raw) as Record<string, ProblemProgress>
    }
  } catch {
    progressMap.value = {}
  }
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progressMap.value))
  } catch {
    // ignore quota errors
  }
}

const categories = computed(() => {
  const unique = Array.from(new Set(ACM_PROBLEMS.map((p) => p.category)))
  return ['全部', ...unique]
})

const activeProblem = computed<AcmProblem>(
  () => ACM_PROBLEMS.find((p) => p.id === activeProblemId.value) ?? ACM_PROBLEMS[0]!,
)

function getProgress(problem: AcmProblem): ProblemProgress {
  const existing = progressMap.value[problem.id]
  if (existing) return existing
  return {
    status: 'todo',
    codeByLang: {},
    notes: '',
    updatedAt: Date.now(),
  }
}

const currentCode = computed({
  get: () => {
    const prog = getProgress(activeProblem.value)
    return prog.codeByLang[language.value] ?? activeProblem.value.starterCode[language.value]
  },
  set: (val: string) => {
    const cur = getProgress(activeProblem.value)
    progressMap.value[activeProblem.value.id] = {
      ...cur,
      codeByLang: {
        ...cur.codeByLang,
        [language.value]: val,
      },
      updatedAt: Date.now(),
    }
    saveProgress()
  },
})

const currentNotes = computed({
  get: () => getProgress(activeProblem.value).notes,
  set: (val: string) => {
    const cur = getProgress(activeProblem.value)
    progressMap.value[activeProblem.value.id] = {
      ...cur,
      notes: val,
      updatedAt: Date.now(),
    }
    saveProgress()
  },
})

const currentStatus = computed({
  get: () => getProgress(activeProblem.value).status,
  set: (status: MasteryStatus) => {
    const cur = getProgress(activeProblem.value)
    progressMap.value[activeProblem.value.id] = {
      ...cur,
      status,
      updatedAt: Date.now(),
    }
    saveProgress()
  },
})

const filteredProblems = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return ACM_PROBLEMS.filter((p) => {
    const matchCategory = selectedCategory.value === '全部' || p.category === selectedCategory.value
    const matchDiff = selectedDifficulty.value === 'all' || p.difficulty === selectedDifficulty.value
    const status = getProgress(p).status
    const matchStatus = selectedStatus.value === 'all' || status === selectedStatus.value
    const matchSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      String(p.number).includes(q) ||
      p.category.includes(q)
    return matchCategory && matchDiff && matchStatus && matchSearch
  })
})

const acCount = computed(
  () => ACM_PROBLEMS.filter((p) => getProgress(p).status === 'ac').length,
)

const formattedTimer = computed(() => {
  const m = String(Math.floor(elapsedSeconds.value / 60)).padStart(2, '0')
  const s = String(elapsedSeconds.value % 60).padStart(2, '0')
  return `${m}:${s}`
})

const selectedCaseResult = computed(
  () => judgeSummary.value?.results[selectedCaseIdx.value] ?? null,
)

const pyStatusLabel = computed(() => {
  if (language.value === 'cpp') return 'C++17 模板模式'
  if (language.value !== 'python') return 'JS 沙箱就绪'
  if (pyState.value === 'loading') return 'Python 引擎首次加载中...'
  if (pyState.value === 'ready') return 'Python 3 就绪'
  if (pyState.value === 'error') return 'Python 加载失败'
  return 'Python 3 (按需启动)'
})

function downloadCurrentCpp() {
  const blob = new Blob([currentCode.value], { type: 'text/x-c++src;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${activeProblem.value.number}-${activeProblem.value.id}.cpp`
  a.click()
  URL.revokeObjectURL(url)
}

function toggleTimer() {
  if (timerRunning.value) {
    timerRunning.value = false
    if (timerHandle) clearInterval(timerHandle)
    timerHandle = null
  } else {
    timerRunning.value = true
    timerHandle = setInterval(() => {
      elapsedSeconds.value++
    }, 1000)
  }
}

function resetTimer() {
  elapsedSeconds.value = 0
}

function selectProblem(problem: AcmProblem) {
  activeProblemId.value = problem.id
  judgeSummary.value = null
  selectedCaseIdx.value = 0
  customStdin.value = problem.testCases[0]?.input ?? ''
  customStdout.value = ''
  customMeta.value = ''
}

function resetStarterCode() {
  currentCode.value = activeProblem.value.starterCode[language.value]
}

function loadReferenceCode() {
  currentCode.value = activeProblem.value.referenceCode[language.value]
}

async function copySample(text: string, tag: string) {
  try {
    await navigator.clipboard.writeText(text)
    copiedTip.value = tag
    setTimeout(() => {
      if (copiedTip.value === tag) copiedTip.value = ''
    }, 1200)
  } catch {
    // ignore clipboard restrictions
  }
}

async function runAllTests() {
  if (isRunning.value) return
  isRunning.value = true
  consoleMode.value = 'judge'
  try {
    const summary = await judgeAllCases(
      language.value,
      currentCode.value,
      activeProblem.value.testCases,
      activeProblem.value.timeLimitMs,
    )
    judgeSummary.value = summary
    const firstFailed = summary.results.findIndex((r) => r.verdict !== 'AC')
    selectedCaseIdx.value = firstFailed >= 0 ? firstFailed : 0

    const cur = getProgress(activeProblem.value)
    progressMap.value[activeProblem.value.id] = {
      ...cur,
      lastVerdict: summary.overall,
      status: summary.overall === 'AC' ? 'ac' : cur.status,
      updatedAt: Date.now(),
    }
    saveProgress()
  } finally {
    isRunning.value = false
  }
}

async function runCustomInput() {
  if (isRunning.value) return
  isRunning.value = true
  consoleMode.value = 'custom'
  try {
    const res = await runCodeInSandbox(
      language.value,
      currentCode.value,
      customStdin.value,
      activeProblem.value.timeLimitMs,
    )
    if (res.ok) {
      customStdout.value = res.output
      customMeta.value = `OK · ${res.durationMs} ms`
    } else {
      customStdout.value = res.errorMessage ?? '运行失败'
      customMeta.value = res.timedOut ? `TLE (${res.durationMs} ms)` : 'RE 错误'
    }
  } finally {
    isRunning.value = false
  }
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(progressMap.value, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `hot100-acm-progress-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

async function importBackup(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    const parsed = JSON.parse(await file.text()) as Record<string, ProblemProgress>
    progressMap.value = { ...progressMap.value, ...parsed }
    saveProgress()
  } catch {
    // ignore malformed json
  }
  input.value = ''
}

function toggleTheme() {
  darkTheme.value = !darkTheme.value
  document.documentElement.setAttribute('data-theme', darkTheme.value ? 'dark' : 'light')
}

watch(activeProblem, (p) => {
  customStdin.value = p.testCases[0]?.input ?? ''
})

watch(language, () => {
  judgeSummary.value = null
})

onMounted(() => {
  loadProgress()
  document.documentElement.setAttribute('data-theme', 'light')
  customStdin.value = activeProblem.value.testCases[0]?.input ?? ''
  unsubPy = subscribePyodideState((st) => {
    pyState.value = st
  })
})

onBeforeUnmount(() => {
  if (timerHandle) clearInterval(timerHandle)
  unsubPy?.()
})
</script>

<template>
  <div class="ide-shell">
    <header class="topbar">
      <div class="topbar-left">
        <button
          type="button"
          class="btn btn-icon"
          :title="drawerOpen ? '收起题库侧边栏' : '展开题库侧边栏'"
          @click="drawerOpen = !drawerOpen"
        >
          <PanelLeftClose v-if="drawerOpen" :size="15" />
          <PanelLeftOpen v-else :size="15" />
        </button>

        <div class="brand">
          <div class="brand-mark" aria-hidden="true">
            <Terminal :size="15" />
          </div>
          <h1 class="brand-title">Hot100 ACM Studio</h1>
        </div>

        <span class="progress-chip mono" data-testid="ac-progress">
          AC {{ acCount }} / {{ ACM_PROBLEMS.length }}
        </span>
      </div>

      <div class="topbar-right">
        <div class="lang-switch" role="group" aria-label="编程语言切换">
          <button
            id="lang-python"
            type="button"
            class="lang-btn"
            :class="{ active: language === 'python' }"
            @click="language = 'python'"
          >
            Python 3
          </button>
          <button
            id="lang-javascript"
            type="button"
            class="lang-btn"
            :class="{ active: language === 'javascript' }"
            @click="language = 'javascript'"
          >
            JavaScript
          </button>
          <button
            id="lang-cpp"
            type="button"
            class="lang-btn"
            :class="{ active: language === 'cpp' }"
            @click="language = 'cpp'"
          >
            C++17
          </button>
        </div>

        <span class="py-status mono">{{ pyStatusLabel }}</span>

        <div class="timer-group mono">
          <Clock :size="13" />
          <span>{{ formattedTimer }}</span>
          <button type="button" class="btn" style="height: 22px; padding: 0 6px" @click="toggleTimer">
            {{ timerRunning ? '停' : '计' }}
          </button>
          <button type="button" class="btn" style="height: 22px; padding: 0 6px" @click="resetTimer">
            0
          </button>
        </div>

        <button type="button" class="btn" title="导出本地刷题进度" @click="exportBackup">
          <Download :size="13" />
          导出
        </button>
        <button type="button" class="btn" title="导入 JSON 进度备份" @click="importInputRef?.click()">
          <Upload :size="13" />
          导入
        </button>
        <input
          ref="importInputRef"
          type="file"
          accept=".json,application/json"
          style="display: none"
          @change="importBackup"
        />

        <button type="button" class="btn btn-icon" :title="darkTheme ? '切换亮色' : '切换暗色'" @click="toggleTheme">
          <Sun v-if="darkTheme" :size="14" />
          <Moon v-else :size="14" />
        </button>
      </div>
    </header>

    <div class="ide-body" :class="{ 'drawer-collapsed': !drawerOpen }">
      <!-- Left Drawer: 67 Problems -->
      <aside v-if="drawerOpen" class="pane" aria-label="题库列表">
        <div class="filter-bar">
          <input
            v-model="searchQuery"
            type="text"
            class="text-input"
            placeholder="搜索题号 / 标题 / 分类..."
          />
          <div class="filter-row">
            <select v-model="selectedCategory" class="select-input">
              <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
            </select>
            <select v-model="selectedDifficulty" class="select-input">
              <option value="all">全部难度</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
          <select v-model="selectedStatus" class="select-input">
            <option value="all">全部状态 ({{ filteredProblems.length }})</option>
            <option value="todo">未完成</option>
            <option value="ac">已 AC</option>
            <option value="review">需二刷</option>
          </select>
        </div>

        <div class="problem-list">
          <button
            v-for="item in filteredProblems"
            :key="item.id"
            type="button"
            class="problem-item"
            :class="{ active: item.id === activeProblem.id }"
            @click="selectProblem(item)"
          >
            <div class="problem-top">
              <span>#{{ item.number }} {{ item.title }}</span>
              <CheckCircle2
                v-if="getProgress(item).status === 'ac'"
                :size="14"
                style="color: var(--ac); flex-shrink: 0"
              />
            </div>
            <div class="problem-sub">
              <span>{{ item.category }}</span>
              <span class="badge" :class="`badge-${item.difficulty}`">{{ item.difficulty }}</span>
            </div>
          </button>
        </div>
      </aside>

      <!-- Middle Pane: Problem Statement / Reference / Notes -->
      <section class="pane" aria-label="题目说明">
        <div class="pane-head">
          <div class="tabs">
            <button
              type="button"
              class="tab-btn"
              :class="{ active: leftTab === 'statement' }"
              @click="leftTab = 'statement'"
            >
              题目描述
            </button>
            <button
              id="tab-solution"
              type="button"
              class="tab-btn"
              :class="{ active: leftTab === 'solution' }"
              @click="leftTab = 'solution'"
            >
              思路与参考解
            </button>
            <button
              type="button"
              class="tab-btn"
              :class="{ active: leftTab === 'notes' }"
              @click="leftTab = 'notes'"
            >
              笔记
            </button>
          </div>

          <select v-model="currentStatus" class="select-input" style="width: 92px; height: 26px">
            <option value="todo">未完成</option>
            <option value="ac">已 AC</option>
            <option value="review">需二刷</option>
          </select>
        </div>

        <div class="pane-scroll">
          <template v-if="leftTab === 'statement'">
            <h2 class="statement-title">#{{ activeProblem.number }} {{ activeProblem.title }}</h2>
            <div class="meta-row">
              <span class="badge" :class="`badge-${activeProblem.difficulty}`">
                {{ activeProblem.difficulty }}
              </span>
              <span>{{ activeProblem.category }}</span>
              <span class="mono">限时 {{ activeProblem.timeLimitMs }} ms</span>
            </div>

            <p class="stmt-p">{{ activeProblem.description }}</p>

            <h3 class="sec-label">输入格式 (stdin)</h3>
            <p class="stmt-p">{{ activeProblem.inputFormat }}</p>

            <h3 class="sec-label">输出格式 (stdout)</h3>
            <p class="stmt-p">{{ activeProblem.outputFormat }}</p>

            <h3 class="sec-label">数据范围</h3>
            <ul style="margin: 0; padding-left: 18px; font-size: 12.5px">
              <li v-for="c in activeProblem.constraints" :key="c" class="mono">{{ c }}</li>
            </ul>

            <h3 class="sec-label">ACM 示例</h3>
            <div v-for="tc in activeProblem.testCases.slice(0, 2)" :key="tc.id" class="sample-card">
              <div class="sample-head">
                <span>{{ tc.label }}</span>
                <button
                  type="button"
                  class="btn"
                  style="height: 22px; padding: 0 7px; font-size: 11px"
                  @click="copySample(tc.input, tc.id)"
                >
                  <Copy :size="11" />
                  {{ copiedTip === tc.id ? '已复制' : '复制输入' }}
                </button>
              </div>
              <div class="sample-grid">
                <div>
                  <div style="color: var(--text-muted)">stdin</div>
                  <pre class="pre-box mono">{{ tc.input || '(空)' }}</pre>
                </div>
                <div>
                  <div style="color: var(--text-muted)">stdout</div>
                  <pre class="pre-box mono">{{ tc.expectedOutput }}</pre>
                </div>
              </div>
            </div>
          </template>

          <template v-else-if="leftTab === 'solution'">
            <h3 class="sec-label" style="margin-top: 0">核心解题思路</h3>
            <ul style="margin: 0 0 10px; padding-left: 18px; font-size: 13px">
              <li v-for="h in activeProblem.hints" :key="h">{{ h }}</li>
            </ul>
            <div class="meta-row mono">
              <span>时间复杂度：{{ activeProblem.complexity.time }}</span>
              <span>空间复杂度：{{ activeProblem.complexity.space }}</span>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px">
              <h3 class="sec-label" style="margin: 0">
                参考实现 ({{
                  language === 'python'
                    ? 'Python 3 ACM'
                    : language === 'cpp'
                      ? 'C++17 ACM'
                      : 'JavaScript ACM'
                }})
              </h3>
              <button id="btn-load-ref" type="button" class="btn btn-primary" @click="loadReferenceCode">
                填入编辑器
              </button>
            </div>
            <pre class="pre-box mono" style="padding: 10px">{{ activeProblem.referenceCode[language] }}</pre>
          </template>

          <template v-else>
            <h3 class="sec-label" style="margin-top: 0">个人复盘笔记（自动存入浏览器本地）</h3>
            <textarea
              v-model="currentNotes"
              class="notes-area"
              placeholder="记录这道题的边界条件、ACM 读入坑点、优化思路..."
            />
          </template>
        </div>
      </section>

      <!-- Right Pane: CodeMirror 6 Editor + Fixed Bottom Console -->
      <section class="pane" aria-label="代码编辑与判题控制台">
        <div class="right-split">
          <div class="pane-head">
            <span class="mono" style="font-size: 12px; color: var(--text-secondary)">
              {{
                language === 'python'
                  ? 'main.py (sys.stdin / print)'
                  : language === 'cpp'
                    ? 'main.cpp (C++17 cin / cout)'
                    : 'main.js (solve / readline)'
              }}
            </span>
            <div style="display: flex; align-items: center; gap: 6px">
              <button type="button" class="btn" @click="resetStarterCode">
                <RotateCcw :size="13" />
                重置
              </button>
              <button
                v-if="language === 'cpp'"
                id="btn-download-cpp"
                type="button"
                class="btn btn-primary"
                @click="downloadCurrentCpp"
              >
                <Download :size="13" />
                下载 .cpp
              </button>
              <button
                v-else
                id="btn-run-judge"
                type="button"
                class="btn btn-primary"
                :disabled="isRunning"
                @click="runAllTests"
              >
                <Play :size="13" />
                {{ isRunning ? '运行中...' : '运行用例 (Ctrl+Enter)' }}
              </button>
            </div>
          </div>

          <div class="editor-wrap">
            <CodeEditor
              v-model="currentCode"
              :language="language"
              :dark-theme="darkTheme"
              @run="runAllTests"
            />
          </div>

          <div class="console-wrap">
            <div class="console-head">
              <div class="tabs">
                <button
                  type="button"
                  class="tab-btn"
                  :class="{ active: consoleMode === 'judge' }"
                  @click="consoleMode = 'judge'"
                >
                  判题结果
                </button>
                <button
                  type="button"
                  class="tab-btn"
                  :class="{ active: consoleMode === 'custom' }"
                  @click="consoleMode = 'custom'"
                >
                  自定义 Stdin 自测
                </button>
              </div>

              <div v-if="consoleMode === 'judge' && judgeSummary" class="mono" style="font-size: 12px" data-testid="judge-summary">
                <span class="badge" :class="`verdict-${judgeSummary.overall}`" style="margin-right: 6px">
                  {{ judgeSummary.overall }}
                </span>
                {{ judgeSummary.passed }}/{{ judgeSummary.total }} · {{ judgeSummary.totalMs }} ms
              </div>

              <button
                v-if="consoleMode === 'custom' && language !== 'cpp'"
                type="button"
                class="btn"
                :disabled="isRunning"
                @click="runCustomInput"
              >
                <Play :size="12" />
                执行自测
              </button>
            </div>

            <div class="console-body">
              <template v-if="consoleMode === 'judge'">
                <div v-if="language === 'cpp'" style="font-size: 12.5px; color: var(--text-secondary)">
                  <div style="margin-bottom: 6px; font-weight: 600">
                    C++17 ACM 模式（已提供全套 100 题标准读入模板与语法高亮）
                  </div>
                  <div style="color: var(--text-muted); margin-bottom: 8px">
                    浏览器端不内置 g++ 编译器；点击右上角「下载 .cpp」后可直接在本地终端一键编译运行，或切换 Python 3 / JavaScript 在线实时判题：
                  </div>
                  <pre class="pre-box mono">g++ -O2 -std=c++17 {{ activeProblem.number }}-{{ activeProblem.id }}.cpp -o main &amp;&amp; ./main &lt; input.txt</pre>
                </div>
                <div v-else-if="!judgeSummary" style="font-size: 12.5px; color: var(--text-muted)">
                  按 <span class="mono">Ctrl+Enter</span> 或点击「运行用例」执行全部 ACM 标准输入输出用例（支持 Python 3 与 JavaScript，死循环自动超时终止）。
                </div>
                <template v-else>
                  <div class="case-pills">
                    <button
                      v-for="(res, idx) in judgeSummary.results"
                      :key="res.caseId"
                      type="button"
                      class="case-pill mono"
                      :class="{ active: selectedCaseIdx === idx }"
                      @click="selectedCaseIdx = idx"
                    >
                      <span class="badge" :class="`verdict-${res.verdict}`">{{ res.verdict }}</span>
                      <span>{{ res.label }}</span>
                      <span style="color: var(--text-muted)">{{ res.durationMs }}ms</span>
                    </button>
                  </div>

                  <div v-if="selectedCaseResult" style="font-size: 12px">
                    <div v-if="selectedCaseResult.errorMessage" class="pre-box mono" style="color: var(--wa)">
                      {{ selectedCaseResult.errorMessage }}
                    </div>
                    <div v-else class="sample-grid">
                      <div>
                        <div style="color: var(--text-muted)">输入 (stdin)</div>
                        <pre class="pre-box mono">{{ selectedCaseResult.input || '(空)' }}</pre>
                      </div>
                      <div>
                        <div style="color: var(--text-muted)">
                          实际输出 vs 期望输出
                        </div>
                        <pre
                          class="pre-box mono"
                          :style="{ color: selectedCaseResult.verdict === 'AC' ? 'var(--ac)' : 'var(--wa)' }"
                        >实际: {{ selectedCaseResult.actualOutput || '(空)' }}
期望: {{ selectedCaseResult.expectedOutput }}</pre>
                      </div>
                    </div>
                  </div>
                </template>
              </template>

              <template v-else>
                <div class="io-grid">
                  <div>
                    <div style="font-size: 11.5px; color: var(--text-muted); margin-bottom: 4px">自定义 stdin</div>
                    <textarea v-model="customStdin" class="io-area mono" />
                  </div>
                  <div>
                    <div style="font-size: 11.5px; color: var(--text-muted); margin-bottom: 4px">
                      stdout <span v-if="customMeta" class="mono">· {{ customMeta }}</span>
                    </div>
                    <textarea :value="customStdout" readonly class="io-area mono" />
                  </div>
                </div>
              </template>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
