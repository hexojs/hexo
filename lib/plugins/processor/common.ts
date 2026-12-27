import moment from 'moment-timezone';
import micromatch from 'micromatch';
import { posix } from 'path';

const DURATION_MINUTE = 1000 * 60;

function isMatch(path: string, patterns?: string| string[]) {
  if (!patterns) return false;

  return micromatch.isMatch(path, patterns);
}

function isTmpFile(path: string) {
  return path.endsWith('%') || path.endsWith('~');
}

function isHiddenFile(path: string) {
  return /(^|\/)[_.]/.test(path);
}

function isExcludedFile(path: string, config) {
  if (isTmpFile(path)) return true;
  if (isMatch(path, config.exclude)) return true;
  if (isHiddenFile(path) && !isMatch(path, config.include)) return true;
  return false;
}

export {isTmpFile};
export {isHiddenFile};
export {isExcludedFile};

export function toDate(date?: string | number | Date | moment.Moment): Date | undefined | moment.Moment {
  if (!date || moment.isMoment(date)) return date as any;

  if (!(date instanceof Date)) {
    date = new Date(date);
  }

  if (isNaN(date.getTime())) return;

  return date;
}

export function adjustDateForTimezone(date: Date | moment.Moment, timezone: string) {
  if (moment.isMoment(date)) date = date.toDate();

  const offset = date.getTimezoneOffset();
  const ms = date.getTime();
  const target = moment.tz.zone(timezone).utcOffset(ms);
  const diff = (offset - target) * DURATION_MINUTE;

  return new Date(ms - diff);
}

export function normalizeCodeDir(codeDir: string) {
  if (!codeDir) return null;
  const path = codeDir.replace(/\\/g, '/');
  if (/^[a-zA-Z]:/.test(path)) return null;
  const normalized = posix.join(path, '.');
  if (normalized === '.') return '';
  return normalized.endsWith('/') ? normalized : `${normalized}/`;
}

export function isCodeFile(path: string, codeDir: string) {
  const codeDirPrefix = normalizeCodeDir(codeDir);
  if (codeDirPrefix === null) return false;
  return codeDirPrefix === '' || path.startsWith(codeDirPrefix);
}

export {isMatch};
