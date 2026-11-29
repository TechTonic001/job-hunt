import { createHash } from 'node:crypto';
import SearchCache from '../models/SearchCache.js';
import logger from '../utils/logger.js';
import { searchAdzunaJobs } from './jobProviders/adzunaAdapter.js';
import { searchArbeitnowJobs } from './jobProviders/arbeitnowAdapter.js';
import { searchCareerjetJobs } from './jobProviders/careerjetAdapter.js';

const PAGE_SIZE = 20;
const normalizeSearchText = (value) => String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();

const normalizePage = (page) => {
  const parsedPage = Number.parseInt(page, 10);
  return Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
};

const normalizeParameters = ({
  q,
  country,
  location,
  jobType,
  salaryMin,
  datePosted,
  sort,
  page
}) => ({
  q: normalizeSearchText(q),
  country: normalizeSearchText(country) || 'gb',
  location: normalizeSearchText(location),
  jobType: normalizeSearchText(jobType),
  salaryMin: salaryMin !== undefined && salaryMin !== null && salaryMin !== '' && Number.isFinite(Number(salaryMin))
    ? Number(salaryMin)
    : '',
  datePosted: normalizeSearchText(datePosted),
  sort: ['relevance', 'date', 'salary'].includes(normalizeSearchText(sort))
    ? normalizeSearchText(sort)
    : 'relevance',
  page: normalizePage(page)
});

const makeCacheKey = (parameters) => createHash('sha256')
  .update(JSON.stringify(parameters))
  .digest('hex');

const fulfilledResults = (settledResults, providerNames) => settledResults.flatMap((result, index) => {
  if (result.status === 'fulfilled') return [result.value];
  logger.warn({ err: result.reason, provider: providerNames[index] }, 'Job provider search failed');
  return [];
});

const deduplicateJobs = (jobs) => {
  const seen = new Set();
  return jobs.filter((job) => {
    const key = `${String(job.title || '').toLowerCase().trim()}|${String(job.company || '').toLowerCase().trim()}|${String(job.location || '').toLowerCase().trim()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const buildResult = (jobs, totalCount, page) => ({
  jobs,
  totalCount,
  page,
  totalPages: Math.ceil(totalCount / PAGE_SIZE),
  sourcesUsed: [...new Set(jobs.map((job) => job.source).filter(Boolean))]
});

export const searchMultiCountryJobs = async (input = {}) => {
  const parameters = normalizeParameters(input);
  const cacheKey = makeCacheKey(parameters);
  const cached = await SearchCache.findOne({ cacheKey }).lean();
  if (cached) return buildResult(cached.jobs || [], cached.totalCount || 0, parameters.page);

  let providerResults = [];
  if (parameters.country === 'remote') {
    const [remoteResult] = await Promise.allSettled([
      searchArbeitnowJobs({ ...input, ...parameters })
    ]);
    providerResults = fulfilledResults([remoteResult], ['Arbeitnow']);
  } else {
    const primaryResults = await Promise.allSettled([
      searchCareerjetJobs({
        ...input,
        ...parameters,
        country: parameters.country,
        q: parameters.q,
        page: parameters.page,
        userIp: input.userIp,
        userAgent: input.userAgent
      }),
      searchAdzunaJobs({
        ...input,
        ...parameters,
        country: parameters.country,
        q: parameters.q,
        page: parameters.page
      })
    ]);
    providerResults = fulfilledResults(primaryResults, ['Careerjet', 'Adzuna']);

    if (!providerResults.some((result) => Array.isArray(result.jobs) && result.jobs.length > 0)) {
      const [fallbackResult] = await Promise.allSettled([
        searchArbeitnowJobs({ ...input, ...parameters, country: parameters.country })
      ]);
      providerResults = [
        ...providerResults,
        ...fulfilledResults([fallbackResult], ['Arbeitnow'])
      ];
    }
  }

  const jobs = deduplicateJobs(providerResults.flatMap((result) => (
    Array.isArray(result.jobs) ? result.jobs : []
  )));
  const totalCount = providerResults.reduce((count, result) => (
    count + (Number(result.totalCount) || 0)
  ), 0);

  if (jobs.length > 0) {
    await SearchCache.findOneAndUpdate(
      { cacheKey },
      { $set: { totalCount, jobs, createdAt: new Date() } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  return buildResult(jobs, totalCount, parameters.page);
};

export default searchMultiCountryJobs;
