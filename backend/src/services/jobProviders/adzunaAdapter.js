import axios from 'axios';
import {
  getJobId,
  inferRemote,
  normalizedJob,
  normalizeJobType,
  toIsoDate,
  toPlainText
} from './jobProviderUtils.js';

export const ADZUNA_COUNTRIES = [
  'us', 'gb', 'ca', 'de', 'fr', 'au', 'nz', 'in', 'za', 'br',
  'pl', 'at', 'nl', 'sg', 'ch', 'it', 'es', 'be', 'mx'
];

const MAX_DAYS_OLD = {
  '24h': 1,
  '1d': 1,
  '3d': 3,
  week: 7,
  '7d': 7,
  month: 30,
  '30d': 30
};

const dateLimit = (datePosted) => {
  if (datePosted === undefined || datePosted === null || datePosted === '') return undefined;
  const value = String(datePosted).trim().toLowerCase();
  const days = MAX_DAYS_OLD[value] || Number(value);
  return Number.isInteger(days) && days > 0 ? days : undefined;
};

const jobTypeOptions = (jobType) => {
  const type = String(jobType || '').toLowerCase();
  if (/part[\s-]?time/.test(type)) return { part_time: 1 };
  if (/contract|freelance|temporary|temp/.test(type)) return { contract: 1 };
  if (/full[\s-]?time/.test(type)) return { full_time: 1 };
  if (/permanent/.test(type)) return { permanent: 1 };
  return {};
};

const normalizeSort = (sort) => {
  if (sort === 'date') return 'date';
  if (sort === 'salary') return 'salary';
  return 'relevance';
};

export const searchAdzunaJobs = async ({
  q = '',
  country = '',
  location = '',
  jobType = '',
  salaryMin,
  datePosted,
  sort = 'relevance',
  page = 1
} = {}) => {
  const countryCode = String(country).toLowerCase();
  const { ADZUNA_APP_ID: appId, ADZUNA_APP_KEY: appKey } = process.env;
  if (!ADZUNA_COUNTRIES.includes(countryCode) || !appId || !appKey) {
    return { totalCount: 0, jobs: [] };
  }

  const response = await axios.get(
    `https://api.adzuna.com/v1/api/jobs/${countryCode}/search/${page}`,
    {
      timeout: 15000,
      params: {
        app_id: appId,
        app_key: appKey,
        what: q,
        where: location,
        results_per_page: 20,
        ...(Number.isFinite(Number(salaryMin)) && Number(salaryMin) > 0
          ? { salary_min: Number(salaryMin) }
          : {}),
        ...(dateLimit(datePosted) ? { max_days_old: dateLimit(datePosted) } : {}),
        ...jobTypeOptions(jobType),
        sort_by: normalizeSort(sort)
      }
    }
  );

  const payload = response.data || {};
  const rawJobs = Array.isArray(payload.results) ? payload.results : [];
  const jobs = rawJobs.map((job) => {
    const jobLocation = job.location?.display_name || '';
    const company = job.company?.display_name || '';
    const normalized = { title: job.title, company, location: jobLocation, applyUrl: job.redirect_url };
    const salaryText = job.salary_min || job.salary_max
      ? `${job.salary_min ? Number(job.salary_min).toLocaleString('en-US') : ''}${job.salary_min && job.salary_max ? ' - ' : ''}${job.salary_max ? Number(job.salary_max).toLocaleString('en-US') : ''}`
      : '';
    return normalizedJob({
      id: getJobId('Adzuna', job.id, normalized),
      source: 'Adzuna',
      title: job.title,
      company,
      location: jobLocation,
      country: countryCode,
      isRemote: inferRemote(job.title, jobLocation, job.description),
      salaryText,
      jobType: normalizeJobType(job.contract_time || job.contract_type),
      description: toPlainText(job.description),
      applyUrl: job.redirect_url,
      postedAt: toIsoDate(job.created)
    });
  });

  return {
    totalCount: Number(payload.count) || jobs.length,
    jobs
  };
};

export default searchAdzunaJobs;
