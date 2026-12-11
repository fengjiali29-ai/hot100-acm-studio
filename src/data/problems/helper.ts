import type { AcmProblem, AcmTestCase, Difficulty } from '../../types/acm'
import { CPP_REFERENCES } from './cppRefs'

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
  cppStarter?: string
  cppRef?: string
  cases: Array<[label: string, input: string, expectedOutput: string]>
}

function buildDefaultCppStarter(spec: CompactProblemSpec): string {
  const fmt = spec.inputFormat
  let readBlock = `    // 按题目输入格式读入数据：${fmt}\n    // 示例: int n; cin >> n; vector<int> nums(n); for (int &x : nums) cin >> x;`

  if (fmt.includes('第一行整数 n；第二行 n 个')) {
    readBlock = `    int n;\n    if (!(cin >> n)) return 0;\n    vector<int> nums(n);\n    for (int i = 0; i < n; ++i) cin >> nums[i];`
  } else if (fmt.includes('第一行 n 和') || fmt.includes('第一行两个整数 n 和')) {
    readBlock = `    int n, k;\n    if (!(cin >> n >> k)) return 0;\n    vector<int> nums(n);\n    for (int i = 0; i < n; ++i) cin >> nums[i];`
  } else if (fmt.includes('第一行 m 和 n')) {
    readBlock = `    int m, n;\n    if (!(cin >> m >> n)) return 0;\n    vector<vector<int>> grid(m, vector<int>(n));\n    for (int i = 0; i < m; ++i)\n        for (int j = 0; j < n; ++j) cin >> grid[i][j];`
  } else if (fmt.includes('一行层序序列')) {
    readBlock = `    vector<string> tokens;\n    string tok;\n    while (cin >> tok) tokens.push_back(tok);`
  } else if (fmt.includes('一行字符串') || fmt.includes('一行小写字母') || fmt.includes('一行括号')) {
    readBlock = `    string s;\n    getline(cin, s);`
  } else if (fmt.includes('两行')) {
    readBlock = `    string a, b;\n    getline(cin, a);\n    getline(cin, b);`
  } else if (fmt.includes('一行整数 n') || fmt.includes('一行正整数 n')) {
    readBlock = `    int n;\n    if (!(cin >> n)) return 0;`
  }

  return `#include <bits/stdc++.h>
using namespace std;

// #${spec.number} ${spec.title} (C++17 ACM 标准输入输出模板)
// 本地编译运行: g++ -O2 -std=c++17 main.cpp -o main && ./main < input.txt
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

${readBlock}

    // TODO: 实现核心逻辑并输出结果
    return 0;
}
`
}

export function p(spec: CompactProblemSpec): AcmProblem {
  const testCases: AcmTestCase[] = spec.cases.map(([label, input, expectedOutput], idx) => ({
    id: `${spec.id}-tc${idx + 1}`,
    label,
    input,
    expectedOutput,
  }))

  const cppStarter = (spec.cppStarter ?? buildDefaultCppStarter(spec)).trimStart()
  const cppRef = (
    spec.cppRef ??
    CPP_REFERENCES[spec.id] ??
    `// #${spec.number} ${spec.title} — C++17 核心思路\n// 时间复杂度: ${spec.time} | 空间复杂度: ${spec.space}\n// 提示: ${spec.hints.join('；')}\n${cppStarter}`
  ).trimStart()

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
      cpp: cppStarter,
    },
    referenceCode: {
      python: spec.pyRef.trimStart(),
      javascript: spec.jsRef.trimStart(),
      cpp: cppRef,
    },
    testCases,
  }
}
