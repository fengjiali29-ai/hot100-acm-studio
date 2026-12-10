# Hot100 ACM Studio

> 纯浏览器端校招高频题 **ACM 标准输入输出（stdin/stdout）** 刷题与沙箱判题工作台  
> **Vue 3 + TypeScript + Vite + Web Worker Sandbox Judge + Vitest**

[![CI & Pages](https://github.com/fengjiali29-ai/hot100-acm-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/fengjiali29-ai/hot100-acm-studio/actions/workflows/ci.yml)

**在线体验（GitHub Pages）**：`https://fengjiali29-ai.github.io/hot100-acm-studio/`（在仓库 Settings -> Pages 开启 GitHub Actions 部署后生效）

---

## 为什么做这个项目？

国内校招笔试（牛客/赛码/大厂自研笔试系统）普遍采用 **ACM 模式**（需要自己处理 `stdin` 文本切分和 `stdout` 格式输出），而平时刷题大多是核心代码模式，真正上笔试经常在输入输出解析和边界条件上翻车。

本项目是一个**零后端依赖、完全在浏览器本地运行**的 ACM 刷题训练台，把“刷题训练”与“前端沙箱执行 / 自动化测试”结合在一起：

- **Web Worker 沙箱判题 + TLE 硬超时保护**：将用户提交代码封装到独立 Blob Worker 中运行，支持 `AC / WA / RE / TLE` 四种判题结果；一旦检测到死循环超过时限，主线程立即 `worker.terminate()` 强制回收，绝不卡死页面。
- **ACM 标准输出归一化比对**：自动兼容 `\r\n` 与 `\n` 换行、行尾空格与文末空行，并对 `WA` 用例提供期望输出 vs 实际输出并排 Diff。
- **校招高频题库与本地持久化**：内置哈希表、双指针、滑动窗口、前缀和、单调栈、二分查找、贪心、动态规划等经典 ACM 题型，支持自定义 `stdin` 调试、刷题计时器、个人复盘笔记、本地 `localStorage` 保存与 JSON 进度导入/导出。
- **全量题库自动化校验（Vitest）**：单元测试自动验证判题机逻辑，并回归执行题库中全部参考解通过 100% 测试用例。

---

## 本地运行与测试

```bash
npm install
npm run dev
npm run typecheck
npm run test:unit
npm run build
```
