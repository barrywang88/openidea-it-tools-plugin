// Cron expression description and upcoming runs.

import { CronExpressionParser } from 'cron-parser';
import cronstrue from 'cronstrue/i18n';

export function describeCron(expression, locale = 'zh_CN') {
  return cronstrue.toString(String(expression).trim(), { locale, throwExceptionOnParseError: true });
}

export function nextRuns(expression, count = 5, from = new Date()) {
  const iterator = CronExpressionParser.parse(String(expression).trim(), { currentDate: from });
  return Array.from({ length: Math.max(1, Math.min(count, 50)) }, () => iterator.next().toDate());
}

export const CRON_EXAMPLES = [
  ['*/5 * * * *', '每 5 分钟'],
  ['0 * * * *', '每小时整点'],
  ['0 9 * * 1-5', '工作日 09:00'],
  ['0 0 * * *', '每天 00:00'],
  ['0 0 1 * *', '每月 1 日 00:00'],
  ['30 2 * * 0', '每周日 02:30'],
  ['0 0 1 1 *', '每年 1 月 1 日'],
];
