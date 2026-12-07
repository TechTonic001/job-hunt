import axios from 'axios';
import { HttpsProxyAgent } from 'https-proxy-agent';
import {
  getJobId,
  inferRemote,
  normalizedJob,
  normalizeJobType,
  toIsoDate,
  toPlainText
} from './jobProviderUtils.js';

const LOCALE_CODES = {
  ng: 'en_NG',
  us: 'en_US',
  gb: 'en_GB',
  ca: 'en_CA',
  de: 'de_DE',
  za: 'en_ZA',
  au: 'en_AU',
  in: 'en_IN',
  fr: 'fr_FR',
  ke: 'en_KE',
  gh: 'en_GH'
};

const jobTypeOptions = (jobType) => {
  const type = String(jobType || '').toLowerCase();
  if (/part[\s-]?time/.test(type)) return { work_hours: 'p' };
  if (/intern/.test(type)) return { contract_type: 'i' };
  if (/contract|freelance/.test(type)) return { contract_type: 'c' };
  if (/temporary|temp/.test(type)) return { contract_type: 't' };
  if (/full[\s-]?time|permanent/.test(type)) return { work_hours: 'f' };
  return {};
};

const normalizeSort = (sort) => ['relevance', 'date', 'salary'].includes(sort) ? sort : 'relevance';

const careerjetJobType = (job) => {
  const contractType = String(job.contract_type || '').toLowerCase();
  if (contractType === 'i') return 'Internship';
  if (contractType === 'c') return 'Contract';
  if (contractType === 't') return 'Temporary';
  if (contractType === 'p') return 'Part-time';
  return normalizeJobType(job.work_hours || job.job_type);
};

export const searchCareerjetJobs = async ({
  q = '',
  country = 'gb',
  location = '',
  jobType = '',
  sort = 'relevance',
  page = 1,
  userIp = '',
  userAgent = ''
} = {}) => {
  const apiKey = process.env.CAREERJET_API_KEY;
  if (!apiKey) return { totalCount: 0, jobs: [] };

  const proxyUrl = process.env.CAREERJET_PROXY_URL || process.env.FIXIE_URL;
  const httpsAgent = proxyUrl ? new HttpsProxyAgent(proxyUrl) : undefined;

  const response = await axios.get('https://search.api.careerjet.net/v4/query', {
    timeout: 15000,
    headers: {
      Authorization: `Basic ${Buffer.from(`${apiKey}:`).toString('base64')}`,
      Accept: 'application/json',
      Referer: process.env.APP_URL || 'https://job-hunt-wheat-kappa.vercel.app'
    },
    httpsAgent,
    proxy: false,
    params: {
      locale_code: LOCALE_CODES[String(country).toLowerCase()] || 'en_GB',
      keywords: q,
      location,
      page,
      page_size: 20,
      sort: normalizeSort(sort),
      ...jobTypeOptions(jobType),
      user_ip: userIp || '127.0.0.1',
      user_agent: userAgent || 'JobAggregator/1.0'
    }
  });

  const payload = response.data || {};
  const rawJobs = Array.isArray(payload.jobs) ? payload.jobs : [];
  const jobs = rawJobs.map((job) => {
    const normalized = {
      title: job.title,
      company: job.company,
      location: job.locations || job.location,
      applyUrl: job.url
    };
    return normalizedJob({
      id: getJobId('Careerjet', job.id, normalized),
      source: 'Careerjet',
      title: job.title,
      company: job.company,
      location: job.locations || job.location,
      country,
      isRemote: inferRemote(job.title, job.locations, job.location, job.description),
      salaryText: job.salary,
      jobType: careerjetJobType(job),
      description: toPlainText(job.description),
      applyUrl: job.url,
      postedAt: toIsoDate(job.date)
    });
  });

  return {
    totalCount: Number(payload.count) || jobs.length,
    jobs
  };
};

export default searchCareerjetJobs;
