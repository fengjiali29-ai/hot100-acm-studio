import type { AcmProblem } from '../types/acm'

export const ACM_PROBLEMS: AcmProblem[] = [
  {
    id: 'two-sum',
    number: 1,
    title: '两数之和 (ACM 标准输入)',
    category: '哈希表',
    difficulty: 'Easy',
    timeLimitMs: 1000,
    description:
      '给定一个整数数组 nums 和一个目标值 target，请你在该数组中找出和为目标值 target 的两个整数，并按升序输出它们的下标（0-indexed）。保证存在唯一解。',
    inputFormat: '第一行包含两个整数 n 和 target；第二行包含 n 个空格分隔的整数。',
    outputFormat: '输出两个整数 i j（i < j），用单个空格分隔。',
    constraints: ['2 <= n <= 10^5', '-10^9 <= nums[i], target <= 10^9'],
    hints: ['暴力枚举是 O(n^2)，用哈希表边遍历边记录 value -> index 即可降到 O(n)。'],
    complexity: { time: 'O(n)', space: 'O(n)' },
    starterCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const target = tokens[1]
  const nums = tokens.slice(2, 2 + n)

  // TODO: 返回标准输出字符串，例如 "0 1"
  return ''
}`,
    referenceCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const target = tokens[1]
  const nums = tokens.slice(2, 2 + n)

  const seen = new Map()
  for (let i = 0; i < n; i++) {
    const need = target - nums[i]
    if (seen.has(need)) {
      return seen.get(need) + ' ' + i
    }
    seen.set(nums[i], i)
  }
  return ''
}`,
    testCases: [
      { id: 'tc1', label: '样例 1', input: '4 9\n2 7 11 15', expectedOutput: '0 1' },
      { id: 'tc2', label: '样例 2', input: '3 6\n3 2 4', expectedOutput: '1 2' },
      { id: 'tc3', label: '重复值边界', input: '2 6\n3 3', expectedOutput: '0 1' },
      { id: 'tc4', label: '负数场景', input: '5 -8\n-1 -2 -3 -4 -5', expectedOutput: '2 4' },
    ],
  },
  {
    id: 'longest-consecutive',
    number: 128,
    title: '最长连续序列',
    category: '哈希表',
    difficulty: 'Medium',
    timeLimitMs: 1000,
    description:
      '给定一个未排序的整数数组 nums，找出数字连续的最长序列（不要求序列元素在原数组中连续）的长度，要求时间复杂度 O(n)。',
    inputFormat: '第一行整数 n（可能为 0）；若 n > 0，第二行包含 n 个空格分隔的整数。',
    outputFormat: '输出一个整数，表示最长连续序列的长度。',
    constraints: ['0 <= n <= 10^5', '-10^9 <= nums[i] <= 10^9'],
    hints: [
      '把所有数字存入 Set；仅当 num - 1 不在 Set 中时，才把 num 当作连续序列起点向后扩展。',
    ],
    complexity: { time: 'O(n)', space: 'O(n)' },
    starterCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).filter(Boolean).map(Number)
  const n = tokens[0] || 0
  const nums = tokens.slice(1, 1 + n)

  // TODO
  return '0'
}`,
    referenceCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).filter(Boolean).map(Number)
  const n = tokens[0] || 0
  if (n === 0) return '0'
  const set = new Set(tokens.slice(1, 1 + n))
  let best = 0
  for (const x of set) {
    if (!set.has(x - 1)) {
      let cur = x
      let len = 1
      while (set.has(cur + 1)) {
        cur++
        len++
      }
      if (len > best) best = len
    }
  }
  return String(best)
}`,
    testCases: [
      { id: 'tc1', label: '样例 1', input: '6\n100 4 200 1 3 2', expectedOutput: '4' },
      { id: 'tc2', label: '含重复元素', input: '10\n0 3 7 2 5 8 4 6 0 1', expectedOutput: '9' },
      { id: 'tc3', label: '空数组边界', input: '0\n', expectedOutput: '0' },
    ],
  },
  {
    id: 'container-most-water',
    number: 11,
    title: '盛最多水的容器',
    category: '双指针',
    difficulty: 'Medium',
    timeLimitMs: 1000,
    description:
      '给定长度为 n 的整数数组 height，第 i 条垂线的端点是 (i, 0) 和 (i, height[i])。找出两条线，使其与 x 轴共同构成的容器可以容纳最多的水。',
    inputFormat: '第一行整数 n；第二行 n 个非负整数 height[i]。',
    outputFormat: '输出最大容积（整数）。',
    constraints: ['2 <= n <= 10^5', '0 <= height[i] <= 10^4'],
    hints: ['左右双指针从两端向中间收缩，每次移动较短的那一侧才有可能让面积增大。'],
    complexity: { time: 'O(n)', space: 'O(1)' },
    starterCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const h = tokens.slice(1, 1 + n)

  // TODO
  return '0'
}`,
    referenceCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const h = tokens.slice(1, 1 + n)
  let l = 0
  let r = n - 1
  let best = 0
  while (l < r) {
    const area = Math.min(h[l], h[r]) * (r - l)
    if (area > best) best = area
    if (h[l] < h[r]) l++
    else r--
  }
  return String(best)
}`,
    testCases: [
      { id: 'tc1', label: '样例 1', input: '9\n1 8 6 2 5 4 8 3 7', expectedOutput: '49' },
      { id: 'tc2', label: '双元素', input: '2\n1 1', expectedOutput: '1' },
      { id: 'tc3', label: '全零边界', input: '4\n0 0 0 0', expectedOutput: '0' },
    ],
  },
  {
    id: 'trapping-rain-water',
    number: 42,
    title: '接雨水',
    category: '双指针',
    difficulty: 'Hard',
    timeLimitMs: 1000,
    description: '给定 n 个非负整数表示每个宽度为 1 的柱子的高度图，计算按此排列的柱子下雨之后能接多少雨水。',
    inputFormat: '第一行整数 n；第二行 n 个非负整数表示高度。',
    outputFormat: '输出总接水量（整数）。',
    constraints: ['1 <= n <= 10^5', '0 <= height[i] <= 10^5'],
    hints: ['双指针维护 leftMax 与 rightMax；较低一侧的接水量由该侧前缀最大值唯一决定。'],
    complexity: { time: 'O(n)', space: 'O(1)' },
    starterCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const h = tokens.slice(1, 1 + n)

  // TODO
  return '0'
}`,
    referenceCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const h = tokens.slice(1, 1 + n)
  let l = 0, r = n - 1, lMax = 0, rMax = 0, ans = 0
  while (l < r) {
    if (h[l] < h[r]) {
      if (h[l] >= lMax) lMax = h[l]
      else ans += lMax - h[l]
      l++
    } else {
      if (h[r] >= rMax) rMax = h[r]
      else ans += rMax - h[r]
      r--
    }
  }
  return String(ans)
}`,
    testCases: [
      { id: 'tc1', label: '样例 1', input: '12\n0 1 0 2 1 0 1 3 2 1 2 1', expectedOutput: '6' },
      { id: 'tc2', label: '样例 2', input: '6\n4 2 0 3 2 5', expectedOutput: '9' },
      { id: 'tc3', label: '单调递增', input: '5\n1 2 3 4 5', expectedOutput: '0' },
    ],
  },
  {
    id: 'longest-substring-no-repeat',
    number: 3,
    title: '无重复字符的最长子串',
    category: '滑动窗口',
    difficulty: 'Medium',
    timeLimitMs: 1000,
    description: '给定一个字符串 s，请你找出其中不含有重复字符的最长子串的长度。',
    inputFormat: '一行字符串 s（可能为空行）。',
    outputFormat: '输出最长无重复字符子串的长度。',
    constraints: ['0 <= s.length <= 5 * 10^4'],
    hints: ['维护窗口 [left, right] 与字符上次出现下标，遇到重复字符时 left = max(left, lastPos + 1)。'],
    complexity: { time: 'O(n)', space: 'O(|Σ|)' },
    starterCode: `function solve(input) {
  const s = input.replace(/\\r?\\n$/, '')

  // TODO
  return '0'
}`,
    referenceCode: `function solve(input) {
  const s = input.replace(/\\r?\\n$/, '')
  const last = new Map()
  let left = 0
  let best = 0
  for (let r = 0; r < s.length; r++) {
    const ch = s[r]
    if (last.has(ch) && last.get(ch) >= left) {
      left = last.get(ch) + 1
    }
    last.set(ch, r)
    if (r - left + 1 > best) best = r - left + 1
  }
  return String(best)
}`,
    testCases: [
      { id: 'tc1', label: '样例 1', input: 'abcabcbb', expectedOutput: '3' },
      { id: 'tc2', label: '全相同字符', input: 'bbbbb', expectedOutput: '1' },
      { id: 'tc3', label: '样例 3', input: 'pwwkew', expectedOutput: '3' },
      { id: 'tc4', label: '空字符串', input: '', expectedOutput: '0' },
    ],
  },
  {
    id: 'subarray-sum-k',
    number: 560,
    title: '和为 K 的子数组',
    category: '前缀和',
    difficulty: 'Medium',
    timeLimitMs: 1000,
    description: '给你一个整数数组 nums 和一个整数 k，请你统计并返回该数组中和为 k 的连续子数组的个数。',
    inputFormat: '第一行两个整数 n 和 k；第二行 n 个整数 nums[i]。',
    outputFormat: '输出满足条件的连续子数组个数。',
    constraints: ['1 <= n <= 2 * 10^4', '-1000 <= nums[i] <= 1000'],
    hints: ['数组中可能有负数，不能用双指针；使用「前缀和 + 哈希表记录 prefix 出现次数」，初始化 map.set(0, 1)。'],
    complexity: { time: 'O(n)', space: 'O(n)' },
    starterCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const k = tokens[1]
  const nums = tokens.slice(2, 2 + n)

  // TODO
  return '0'
}`,
    referenceCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const k = tokens[1]
  const nums = tokens.slice(2, 2 + n)
  const freq = new Map([[0, 1]])
  let prefix = 0
  let count = 0
  for (let i = 0; i < n; i++) {
    prefix += nums[i]
    count += freq.get(prefix - k) || 0
    freq.set(prefix, (freq.get(prefix) || 0) + 1)
  }
  return String(count)
}`,
    testCases: [
      { id: 'tc1', label: '样例 1', input: '3 2\n1 1 1', expectedOutput: '2' },
      { id: 'tc2', label: '样例 2', input: '3 3\n1 2 3', expectedOutput: '2' },
      { id: 'tc3', label: '含负数与零', input: '5 0\n1 -1 0 1 -1', expectedOutput: '7' },
    ],
  },
  {
    id: 'max-subarray',
    number: 53,
    title: '最大子数组和',
    category: '动态规划',
    difficulty: 'Medium',
    timeLimitMs: 1000,
    description: '给你一个整数数组 nums，请你找出一个具有最大和的连续子数组（子数组最少包含一个元素），返回其最大和。',
    inputFormat: '第一行整数 n；第二行 n 个整数。',
    outputFormat: '输出最大连续子数组和。',
    constraints: ['1 <= n <= 10^5', '-10^4 <= nums[i] <= 10^4'],
    hints: ['Kadane 算法：dp[i] = max(nums[i], dp[i-1] + nums[i])，滚动变量即可 O(1) 空间。'],
    complexity: { time: 'O(n)', space: 'O(1)' },
    starterCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const nums = tokens.slice(1, 1 + n)

  // TODO
  return '0'
}`,
    referenceCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const nums = tokens.slice(1, 1 + n)
  let cur = nums[0]
  let best = nums[0]
  for (let i = 1; i < n; i++) {
    cur = Math.max(nums[i], cur + nums[i])
    if (cur > best) best = cur
  }
  return String(best)
}`,
    testCases: [
      { id: 'tc1', label: '样例 1', input: '9\n-2 1 -3 4 -1 2 1 -5 4', expectedOutput: '6' },
      { id: 'tc2', label: '全负数边界', input: '4\n-5 -2 -9 -3', expectedOutput: '-2' },
      { id: 'tc3', label: '单元素', input: '1\n7', expectedOutput: '7' },
    ],
  },
  {
    id: 'daily-temperatures',
    number: 739,
    title: '每日温度 (单调栈)',
    category: '栈与队列',
    difficulty: 'Medium',
    timeLimitMs: 1000,
    description:
      '给定每日气温列表 temperatures，返回一个等长数组 answer，其中 answer[i] 表示对于第 i 天，下一个更高温度出现在几天后；如果之后都不会升高，则该位置为 0。',
    inputFormat: '第一行整数 n；第二行 n 个整数表示每日温度。',
    outputFormat: '输出 n 个空格分隔的整数。',
    constraints: ['1 <= n <= 10^5', '30 <= temperatures[i] <= 100'],
    hints: ['维护一个单调递减栈（存下标），遇到更高温度时依次弹栈并结算天数差。'],
    complexity: { time: 'O(n)', space: 'O(n)' },
    starterCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const temps = tokens.slice(1, 1 + n)

  // TODO
  return ''
}`,
    referenceCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const temps = tokens.slice(1, 1 + n)
  const ans = new Array(n).fill(0)
  const stack = []
  for (let i = 0; i < n; i++) {
    while (stack.length > 0 && temps[i] > temps[stack[stack.length - 1]]) {
      const prev = stack.pop()
      ans[prev] = i - prev
    }
    stack.push(i)
  }
  return ans.join(' ')
}`,
    testCases: [
      {
        id: 'tc1',
        label: '样例 1',
        input: '8\n73 74 75 71 69 72 76 73',
        expectedOutput: '1 1 4 2 1 1 0 0',
      },
      { id: 'tc2', label: '严格递增', input: '4\n30 40 50 60', expectedOutput: '1 1 1 0' },
      { id: 'tc3', label: '严格递减', input: '3\n60 50 40', expectedOutput: '0 0 0' },
    ],
  },
  {
    id: 'search-rotated-array',
    number: 33,
    title: '搜索旋转排序数组',
    category: '二分查找',
    difficulty: 'Medium',
    timeLimitMs: 1000,
    description:
      '整数数组 nums 按升序排列，数组中值互不相同，并在某个未知下标处进行了旋转。给定目标值 target，若存在返回其下标，否则返回 -1。要求 O(log n)。',
    inputFormat: '第一行两个整数 n 和 target；第二行 n 个整数。',
    outputFormat: '输出下标或 -1。',
    constraints: ['1 <= n <= 10^5'],
    hints: ['二分中点 mid 必然将区间分成一侧有序、一侧可能无序；先判断有序侧是否包含 target。'],
    complexity: { time: 'O(log n)', space: 'O(1)' },
    starterCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const target = tokens[1]
  const nums = tokens.slice(2, 2 + n)

  // TODO
  return '-1'
}`,
    referenceCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const target = tokens[1]
  const nums = tokens.slice(2, 2 + n)
  let l = 0, r = n - 1
  while (l <= r) {
    const mid = (l + r) >> 1
    if (nums[mid] === target) return String(mid)
    if (nums[l] <= nums[mid]) {
      if (nums[l] <= target && target < nums[mid]) r = mid - 1
      else l = mid + 1
    } else {
      if (nums[mid] < target && target <= nums[r]) l = mid + 1
      else r = mid - 1
    }
  }
  return '-1'
}`,
    testCases: [
      { id: 'tc1', label: '样例 1', input: '7 0\n4 5 6 7 0 1 2', expectedOutput: '4' },
      { id: 'tc2', label: '不存在', input: '7 3\n4 5 6 7 0 1 2', expectedOutput: '-1' },
      { id: 'tc3', label: '单元素命中', input: '1 5\n5', expectedOutput: '0' },
    ],
  },
  {
    id: 'coin-change',
    number: 322,
    title: '零钱兑换 (完全背包 DP)',
    category: '动态规划',
    difficulty: 'Medium',
    timeLimitMs: 1000,
    description:
      '给你不同面额的硬币数组 coins 和总金额 amount。计算可以凑成总金额所需的最少硬币个数；若无法凑出则返回 -1。每种硬币数量无限。',
    inputFormat: '第一行两个整数 n 和 amount；第二行 n 个正整数表示硬币面额。',
    outputFormat: '输出最少硬币数或 -1。',
    constraints: ['1 <= n <= 12', '0 <= amount <= 10^4'],
    hints: ['dp[x] 表示凑成金额 x 的最少硬币数，初始化 dp[0] = 0，其余为 Infinity。'],
    complexity: { time: 'O(amount * n)', space: 'O(amount)' },
    starterCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const amount = tokens[1]
  const coins = tokens.slice(2, 2 + n)

  // TODO
  return '-1'
}`,
    referenceCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const amount = tokens[1]
  const coins = tokens.slice(2, 2 + n)
  const dp = new Array(amount + 1).fill(Infinity)
  dp[0] = 0
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      if (a >= c && dp[a - c] + 1 < dp[a]) {
        dp[a] = dp[a - c] + 1
      }
    }
  }
  return dp[amount] === Infinity ? '-1' : String(dp[amount])
}`,
    testCases: [
      { id: 'tc1', label: '样例 1', input: '3 11\n1 2 5', expectedOutput: '3' },
      { id: 'tc2', label: '无解', input: '1 3\n2', expectedOutput: '-1' },
      { id: 'tc3', label: '金额为 0', input: '2 0\n1 2', expectedOutput: '0' },
    ],
  },
  {
    id: 'jump-game-ii',
    number: 45,
    title: '跳跃游戏 II (贪心)',
    category: '贪心',
    difficulty: 'Medium',
    timeLimitMs: 1000,
    description:
      '给定长度为 n 的非负整数数组 nums，你最初位于下标 0，nums[i] 表示你在下标 i 处可以向前跳跃的最大长度。返回到达下标 n - 1 的最小跳跃次数（保证可达）。',
    inputFormat: '第一行整数 n；第二行 n 个非负整数。',
    outputFormat: '输出最小跳跃次数。',
    constraints: ['1 <= n <= 10^4'],
    hints: ['维护当前这一步能到达的边界 end 和下一步最远可达位置 farthest，到达 end 时步数 +1。'],
    complexity: { time: 'O(n)', space: 'O(1)' },
    starterCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const nums = tokens.slice(1, 1 + n)

  // TODO
  return '0'
}`,
    referenceCode: `function solve(input) {
  const tokens = input.trim().split(/\\s+/).map(Number)
  const n = tokens[0]
  const nums = tokens.slice(1, 1 + n)
  let steps = 0, end = 0, farthest = 0
  for (let i = 0; i < n - 1; i++) {
    farthest = Math.max(farthest, i + nums[i])
    if (i === end) {
      steps++
      end = farthest
    }
  }
  return String(steps)
}`,
    testCases: [
      { id: 'tc1', label: '样例 1', input: '5\n2 3 1 1 4', expectedOutput: '2' },
      { id: 'tc2', label: '样例 2', input: '5\n2 3 0 1 4', expectedOutput: '2' },
      { id: 'tc3', label: '单元素', input: '1\n0', expectedOutput: '0' },
    ],
  },
  {
    id: 'merge-intervals',
    number: 56,
    title: '合并区间',
    category: '排序与区间',
    difficulty: 'Medium',
    timeLimitMs: 1000,
    description: '以二维数组给出 n 个区间 [start, end]，请你合并所有重叠的区间，并按左端点升序输出合并后的结果。',
    inputFormat: '第一行整数 n；接下来 n 行每行两个整数 start end。',
    outputFormat: '每行输出一个合并后的区间 start end。',
    constraints: ['1 <= n <= 10^4'],
    hints: ['按区间左端点升序排序，遍历时如果当前左端点 <= 上一个右端点则更新右端点取最大值。'],
    complexity: { time: 'O(n log n)', space: 'O(n)' },
    starterCode: `function solve(input) {
  const lines = input.trim().split(/\\r?\\n/).filter(Boolean)
  const n = Number(lines[0])
  const intervals = lines.slice(1, 1 + n).map((l) => l.trim().split(/\\s+/).map(Number))

  // TODO: 每行 "start end"
  return ''
}`,
    referenceCode: `function solve(input) {
  const lines = input.trim().split(/\\r?\\n/).filter(Boolean)
  const n = Number(lines[0])
  const intervals = lines.slice(1, 1 + n).map((l) => l.trim().split(/\\s+/).map(Number))
  intervals.sort((a, b) => a[0] - b[0])
  const merged = []
  for (const [s, e] of intervals) {
    if (merged.length === 0 || s > merged[merged.length - 1][1]) {
      merged.push([s, e])
    } else {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], e)
    }
  }
  return merged.map((it) => it[0] + ' ' + it[1]).join('\\n')
}`,
    testCases: [
      {
        id: 'tc1',
        label: '样例 1',
        input: '4\n1 3\n2 6\n8 10\n15 18',
        expectedOutput: '1 6\n8 10\n15 18',
      },
      { id: 'tc2', label: '端点相接', input: '2\n1 4\n4 5', expectedOutput: '1 5' },
      { id: 'tc3', label: '乱序嵌套', input: '3\n5 8\n1 10\n2 4', expectedOutput: '1 10' },
    ],
  },
]
