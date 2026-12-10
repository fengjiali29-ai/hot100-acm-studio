<script setup lang="ts">
import {
  CheckCircle2,
  Clock,
  Code2,
  Download,
  Moon,
  Play,
  RotateCcw,
  Sun,
  Terminal,
  Upload,
} from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ACM_PROBLEMS } from './data/problems'
import type {
  AcmProblem,
  JudgeRunSummary,
  MasteryStatus,
  ProblemProgress,
} from './types/acm'
import { judgeAllCases, runCodeInSandbox } from './utils/judge'

const STORAGE_KEY = 'hot100-acm-studio-progress-v1'

const darkTheme = ref(false)
const searchQuery = ref('')
const selectedCategory = ref('全部')
const selectedStatus = ref<'all' | MasteryStatus>('all')
const activeProblemId = ref<string>(ACM_PROBLEMS[0]!.id)
const leftTab = ref<'statement' | 'solution' | 'notes'>('statement')
const consoleMode = ref<'judge' | 'custom'>('judge')

const isRunning = ref(false)
const judgeSummary = ref<JudgeRunSummary | null>(null)
const customStdin = ref('')
const customStdout = ref('')
const customMeta = ref('')

// Study Timer
const elapsedSeconds = ref(0)
const timerRunning = ref(false)
let timerHandle: ReturnType<typeof setInterval> | null = null

// Persisted progress map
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
    // Ignore storage quota errors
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
    code: problem.starterCode,
    notes: '',
    updatedAt: Date.now(),
  }
}

const currentCode = computed({
  get: () => getProgress(activeProblem.value).code,
  set: (val: string) => {
    const cur = getProgress(activeProblem.value)
    progressMap.value[activeProblem.value.id] = {
      ...cur,
      code: val,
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
    const status = getProgress(p).status
    const matchStatus = selectedStatus.value === 'all' || status === selectedStatus.value
    const matchSearch =
      !q || p.title.toLowerCase().includes(q) || String(p.number).includes(q) || p.category.includes(q)
    return matchCategory && matchStatus && matchSearch
  })
})

const acCount = computed(
  () => ACM_PROBLEMS.filter((p) => getProgress(p).status === 'ac').length,
)

const progressPercent = computed(() =>
  Math.round((acCount.value / Math.max(1, ACM_PROBLEMS.length)) * 100),
)

const formattedTimer = computed(() => {
  const m = String(Math.floor(elapsedSeconds.value / 60)).padStart(2, '0')
  const s = String(elapsedSeconds.value % 60).padStart(2, '0')
  return `${m}:${s}`
})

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
  customStdin.value = problem.testCases[0]?.input ?? ''
  customStdout.value = ''
  customMeta.value = ''
}

function resetStarterCode() {
  currentCode.value = activeProblem.value.starterCode
}

function loadReferenceCode() {
  currentCode.value = activeProblem.value.referenceCode
}

async function runAllTests() {
  isRunning.value = true
  consoleMode.value = 'judge'
  try {
    const summary = await judgeAllCases(
      currentCode.value,
      activeProblem.value.testCases,
      activeProblem.value.timeLimitMs,
    )
    judgeSummary.value = summary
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
  isRunning.value = true
  consoleMode.value = 'custom'
  try {
    const res = await runCodeInSandbox(
      currentCode.value,
      customStdin.value,
      activeProblem.value.timeLimitMs,
    )
    if (res.ok) {
      customStdout.value = res.output
      customMeta.value = `运行成功 · ${res.durationMs} ms`
    } else {
      customStdout.value = res.errorMessage ?? '运行失败'
      customMeta.value = res.timedOut ? `TLE 超时 (${res.durationMs} ms)` : 'RE 运行时错误'
    }
  } finally {
    isRunning.value = false
  }
}

function handleEditorKeydown(event: KeyboardEvent) {
  if (event.key === 'Tab') {
    event.preventDefault()
    const target = event.target as HTMLTextAreaElement
    const start = target.selectionStart
    const end = target.selectionEnd
    const value = currentCode.value
    currentCode.value = value.slice(0, start) + '  ' + value.slice(end)
    requestAnimationFrame(() => {
      target.selectionStart = target.selectionEnd = start + 2
    })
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
    // Ignore malformed JSON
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

onMounted(() => {
  loadProgress()
  document.documentElement.setAttribute('data-theme', 'light')
  customStdin.value = activeProblem.value.testCases[0]?.input ?? ''
})

onBeforeUnmount(() => {
  if (timerHandle) clearInterval(timerHandle)
})
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <div class="brand">
        <div class="brand-mark" aria-hidden="true">
          <Terminal :size="17" />
        </div>
        <div>
          <h1 class="brand-title">Hot100 ACM Studio</h1>
          <p class="brand-sub">校招高频题标准输入输出 (ACM 模式) · Web Worker 沙箱判题与本地进度台</p>
        </div>
      </div>

      <div class="topbar-right">
        <div class="timer-pill mono">
          <Clock :size="14" />
          <span>{{ formattedTimer }}</span>
          <button type="button" class="btn" style="height: 24px; padding: 0 7px" @click="toggleTimer">
            {{ timerRunning ? '暂停' : '计时' }}
          </button>
          <button type="button" class="btn" style="height: 24px; padding: 0 7px" @click="resetTimer">
            归零
          </button>
        </div>

        <button type="button" class="btn" @click="exportBackup">
          <Download :size="14" />
          导出进度
        </button>
        <button type="button" class="btn" @click="importInputRef?.click()">
          <Upload :size="14" />
          导入备份
        </button>
        <input
          ref="importInputRef"
          type="file"
          accept=".json,application/json"
          style="display: none"
          @change="importBackup"
        />

        <button type="button" class="btn" @click="toggleTheme">
          <Sun v-if="darkTheme" :size="14" />
          <Moon v-else :size="14" />
          {{ darkTheme ? '亮色' : '暗色' }}
        </button>
      </div>
    </header>

    <div class="studio-grid">
      <!-- Left: Problem Bank -->
      <aside class="pane" aria-label="题目列表">
        <div class="progress-box">
          <div class="progress-row">
            <span>ACM 通关进度</span>
            <span class="mono">{{ acCount }} / {{ ACM_PROBLEMS.length }} ({{ progressPercent }}%)</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" :style="{ width: `${progressPercent}%` }" />
          </div>
        </div>

        <div class="filter-stack">
          <input
            v-model="searchQuery"
            type="text"
            class="text-input"
            placeholder="搜索题号、标题或标签..."
          />
          <div class="filter-row">
            <select v-model="selectedCategory" class="select-input">
              <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
            </select>
            <select v-model="selectedStatus" class="select-input">
              <option value="all">全部状态</option>
              <option value="todo">未完成</option>
              <option value="ac">已 AC</option>
              <option value="review">需二刷</option>
            </select>
          </div>
        </div>

        <div class="problem-list">
          <button
            v-for="p in filteredProblems"
            :key="p.id"
            type="button"
            class="problem-item"
            :class="{ active: p.id === activeProblem.id }"
            @click="selectProblem(p)"
          >
            <div class="problem-item-top">
              <span>#{{ p.number }} {{ p.title }}</span>
              <CheckCircle2
                v-if="getProgress(p).status === 'ac'"
                :size="15"
                style="color: var(--ac); flex-shrink: 0"
              />
            </div>
            <div class="problem-item-meta">
              <span>{{ p.category }}</span>
              <span class="badge" :class="`badge-${p.difficulty}`">{{ p.difficulty }}</span>
            </div>
          </button>
        </div>
      </aside>

      <!-- Middle: Statement, Reference & Notes -->
      <section class="pane" aria-label="题目详情">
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
              我的笔记
            </button>
          </div>

          <select v-model="currentStatus" class="select-input" style="width: 100px; height: 28px">
            <option value="todo">未完成</option>
            <option value="ac">已 AC</option>
            <option value="review">需二刷</option>
          </select>
        </div>

        <div class="pane-body">
          <template v-if="leftTab === 'statement'">
            <h2 class="statement-title">#{{ activeProblem.number }} {{ activeProblem.title }}</h2>
            <div class="meta-chips">
              <span class="badge" :class="`badge-${activeProblem.difficulty}`">
                {{ activeProblem.difficulty }}
              </span>
              <span>分类：{{ activeProblem.category }}</span>
              <span class="mono">限时：{{ activeProblem.timeLimitMs }} ms</span>
            </div>

            <p class="statement-text">{{ activeProblem.description }}</p>

            <h3 class="section-label">标准输入格式 (stdin)</h3>
            <p class="statement-text">{{ activeProblem.inputFormat }}</p>

            <h3 class="section-label">标准输出格式 (stdout)</h3>
            <p class="statement-text">{{ activeProblem.outputFormat }}</p>

            <h3 class="section-label">数据范围</h3>
            <ul style="margin: 0; padding-left: 18px; font-size: 13px">
              <li v-for="c in activeProblem.constraints" :key="c" class="mono">{{ c }}</li>
            </ul>

            <h3 class="section-label">示例测试用例</h3>
            <div v-for="tc in activeProblem.testCases.slice(0, 2)" :key="tc.id" class="sample-box">
              <div style="font-weight: 600; margin-bottom: 4px">{{ tc.label }}</div>
              <div class="sample-grid">
                <div>
                  <div style="color: var(--text-muted)">输入</div>
                  <pre class="sample-pre mono">{{ tc.input || '(空)' }}</pre>
                </div>
                <div>
                  <div style="color: var(--text-muted)">期望输出</div>
                  <pre class="sample-pre mono">{{ tc.expectedOutput }}</pre>
                </div>
              </div>
            </div>
          </template>

          <template v-else-if="leftTab === 'solution'">
            <h3 class="section-label" style="margin-top: 0">面试高频解题思路</h3>
            <ul style="margin: 0 0 12px; padding-left: 18px; font-size: 13.5px">
              <li v-for="hint in activeProblem.hints" :key="hint">{{ hint }}</li>
            </ul>
            <div class="meta-chips mono">
              <span>时间复杂度：{{ activeProblem.complexity.time }}</span>
              <span>空间复杂度：{{ activeProblem.complexity.space }}</span>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px">
              <h3 class="section-label" style="margin: 0">参考实现 (JavaScript ACM)</h3>
              <button type="button" class="btn" @click="loadReferenceCode">填入编辑器</button>
            </div>
            <pre class="sample-pre mono" style="padding: 12px; overflow-x: auto">{{ activeProblem.referenceCode }}</pre>
          </template>

          <template v-else>
            <h3 class="section-label" style="margin-top: 0">个人复盘笔记（自动保存至浏览器本地）</h3>
            <textarea
              v-model="currentNotes"
              class="notes-area"
              placeholder="记录这道题的易错边界、ACM 读入坑点或二刷思路..."
            />
          </template>
        </div>
      </section>

      <!-- Right: Code Editor + ACM Sandbox Judge -->
      <section class="pane" aria-label="代码编辑器与判题台">
        <div class="pane-head">
          <div style="display: flex; align-items: center; gap: 8px">
            <Code2 :size="15" style="color: var(--accent)" />
            <span class="pane-title">ACM 代码编辑 (JavaScript / Node 风格 solve(input))</span>
          </div>
          <div style="display: flex; gap: 6px">
            <button type="button" class="btn" @click="resetStarterCode">
              <RotateCcw :size="13" />
              重置模板
            </button>
            <button type="button" class="btn btn-primary" :disabled="isRunning" @click="runAllTests">
              <Play :size="13" />
              {{ isRunning ? '判题中...' : '运行全部 ACM 用例' }}
            </button>
          </div>
        </div>

        <textarea
          v-model="currentCode"
          class="code-editor mono"
          spellcheck="false"
          @keydown="handleEditorKeydown"
        />

        <div class="judge-console">
          <div style="display: flex; justify-content: space-between; align-items: center">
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
                自定义 Stdin 调试
              </button>
            </div>

            <div v-if="consoleMode === 'judge' && judgeSummary" class="mono" style="font-size: 12px">
              <span class="badge" :class="`verdict-${judgeSummary.overall}`" style="margin-right: 8px">
                {{ judgeSummary.overall }}
              </span>
              通过 {{ judgeSummary.passed }}/{{ judgeSummary.total }} · {{ judgeSummary.totalMs }} ms
            </div>

            <button
              v-if="consoleMode === 'custom'"
              type="button"
              class="btn"
              :disabled="isRunning"
              @click="runCustomInput"
            >
              <Play :size="12" />
              执行自测
            </button>
          </div>

          <template v-if="consoleMode === 'judge'">
            <div v-if="!judgeSummary" style="font-size: 12.5px; color: var(--text-muted); padding: 6px 2px">
              点击右上角「运行全部 ACM 用例」，将在独立 Web Worker 沙箱中执行标准输入输出校验（带 TLE 死循环超时终止）。
            </div>
            <div v-else style="display: flex; flex-direction: column; gap: 8px">
              <div v-for="res in judgeSummary.results" :key="res.caseId" class="case-card">
                <div class="case-card-head">
                  <span style="font-weight: 600">{{ res.label }}</span>
                  <div class="mono" style="display: flex; align-items: center; gap: 8px">
                    <span style="color: var(--text-muted)">{{ res.durationMs }} ms</span>
                    <span class="badge" :class="`verdict-${res.verdict}`">{{ res.verdict }}</span>
                  </div>
                </div>
                <div v-if="res.errorMessage" style="margin-top: 6px; color: var(--wa)" class="mono">
                  {{ res.errorMessage }}
                </div>
                <div v-else-if="res.verdict === 'WA'" class="diff-grid">
                  <div>
                    <div style="color: var(--text-muted)">期望输出</div>
                    <pre class="sample-pre mono">{{ res.expectedOutput }}</pre>
                  </div>
                  <div>
                    <div style="color: var(--wa)">实际输出</div>
                    <pre class="sample-pre mono">{{ res.actualOutput || '(空)' }}</pre>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <template v-else>
            <div class="custom-io-grid">
              <div>
                <div style="font-size: 11.5px; color: var(--text-muted); margin-bottom: 4px">自定义标准输入 (stdin)</div>
                <textarea v-model="customStdin" class="io-textarea mono" />
              </div>
              <div>
                <div style="font-size: 11.5px; color: var(--text-muted); margin-bottom: 4px">
                  标准输出 (stdout) <span v-if="customMeta" class="mono">· {{ customMeta }}</span>
                </div>
                <textarea :value="customStdout" readonly class="io-textarea mono" />
              </div>
            </div>
          </template>
        </div>
      </section>
    </div>
  </div>
</template>
