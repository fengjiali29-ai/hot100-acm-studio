# Hot100 ACM Studio

> 浏览器端校招高频题 **ACM 标准输入输出（stdin/stdout）** 刷题 IDE  
> **Vue 3 + TypeScript + CodeMirror 6 + Python 3 (Pyodide Web Worker) + JavaScript 沙箱 + Vitest**

[![CI & Pages](https://github.com/fengjiali29-ai/hot100-acm-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/fengjiali29-ai/hot100-acm-studio/actions/workflows/ci.yml)

**在线体验**：https://fengjiali29-ai.github.io/hot100-acm-studio/

---

## 核心升级亮点

- **CodeMirror 6 专业代码编辑器**：支持行号、语法高亮、括号自动配对、Tab 缩进、亮暗主题无缝切换以及 `Ctrl+Enter` / `Cmd+Enter` 一键运行用例。
- **多语言支持（Python 3 / JavaScript 在线判题 + C++17 ACM 模板）**：
  - **Python 3 模式**：基于 WebAssembly（Pyodide）运行在独立 Web Worker 中，支持写标准 `sys.stdin` / `input()` / `print()` ACM 代码，死循环自动超时强杀不卡页面；
  - **JavaScript 模式**：零延迟 Blob Web Worker 隔离执行，同时兼容 `solve(input)` 与牛客风格 `readline()` + `console.log()`；
  - **C++17 模式**：100 题全覆盖标准 `ios::sync_with_stdio(false)` ACM 读入模板与核心题解，支持 CodeMirror C++ 语法高亮与一键导出 `.cpp` 本地编译。
- **完整 100 道校招 Hot 100 ACM 题库（300 组用例全量双语言自动验证）**：覆盖哈希表、双指针、滑动窗口、子串与前缀和、普通数组、矩阵、链表、二叉树、图论、回溯、二分查找、栈与单调栈、堆与 TopK、贪心、动态规划、多维 DP、位运算与技巧。
- **全屏锁定 IDE 三栏布局**：独立滚动互不干扰，题库抽屉可收起，底部判题结果与 Diff 面板固定可见，支持自定义 `stdin` 调试、计时器、本地 `localStorage` 笔记和 JSON 进度备份。

---

## 本地运行与测试

```bash
npm install
npm run dev
npm run typecheck
npm run test:unit
npm run build
```
