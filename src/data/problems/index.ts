import type { AcmProblem } from '../../types/acm'
import { PART1_PROBLEMS } from './part1'
import { PART2_PROBLEMS } from './part2'
import { PART3_PROBLEMS } from './part3'
import { PART4_PROBLEMS } from './part4'

export const ACM_PROBLEMS: AcmProblem[] = [
  ...PART1_PROBLEMS,
  ...PART2_PROBLEMS,
  ...PART3_PROBLEMS,
  ...PART4_PROBLEMS,
]
