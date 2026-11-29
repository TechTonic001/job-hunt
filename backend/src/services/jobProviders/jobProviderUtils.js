import { createHash } from 'node:crypto';
import { load } from 'cheerio';

export const toPlainText = (value, limit = 1200) => {
  if (typeof value !== 'string') return '';
  const document = load(value);
  document('script, style, noscript').remove();
  return document.text().replace(/\s+/g, ' ').trim().slice(0, limit);
};

export const getJobId = (source, providerId, job) => {
  if (providerId !== undefined && providerId !== null && String(providerId).trim()) {
    return `${source.toLowerCase()}:${String(providerId).trim()}`;
  }
  const key = [job.title, job.company, job.location, job.applyUrl].join('|');
  const hash = createHash('sha256').update(key.toLowerCase()).digest('hex').slice(0, 24);
  return `${source.toLowerCase()}:${hash}`;
};

export const toIsoDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
};

export const normalizedJob = ({
  id,
  source,
  title,
  company,
  location,
  country,
  isRemote,
  salaryText,
  jobType,
  description,
  applyUrl,
  postedAt
}) => ({
  id: String(id || ''),
  source: String(source || ''),
  title: String(title || ''),
  company: String(company || ''),
  location: String(location || ''),
  country: String(country || '').toLowerCase(),
  isRemote: Boolean(isRemote),
  salaryText: String(salaryText || ''),
  jobType: String(jobType || ''),
  description: String(description || ''),
  applyUrl: String(applyUrl || ''),
  postedAt: String(postedAt || '')
});

export const inferRemote = (...values) => values
  .filter((value) => typeof value === 'string')
  .some((value) => /\bremote\b/i.test(value));

export const normalizeJobType = (value) => {
  const type = (Array.isArray(value) ? value.join(' ') : String(value || '')).replace(/_/g, ' ');
  if (/intern/i.test(type)) return 'Internship';
  if (/contract|freelance|temporary|temp/i.test(type)) return 'Contract';
  if (/part[\s-]?time/i.test(type)) return 'Part-time';
  if (/full[\s-]?time|permanent/i.test(type)) return 'Full-time';
  if (/^p$/i.test(type)) return 'Part-time';
  if (/^f$/i.test(type)) return 'Full-time';
  return type.trim()
    ? type.trim().replace(/\b\w/g, (letter) => letter.toUpperCase())
    : '';
};
