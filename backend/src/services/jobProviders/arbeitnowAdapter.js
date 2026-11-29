import axios from 'axios';
import {
  getJobId,
  normalizedJob,
  normalizeJobType,
  toIsoDate,
  toPlainText
} from './jobProviderUtils.js';

const COUNTRY_NAMES = {
  germany: 'de',
  deutschland: 'de',
  'united states': 'us',
  usa: 'us',
  'united kingdom': 'gb',
  uk: 'gb',
  canada: 'ca',
  australia: 'au',
  france: 'fr',
  india: 'in',
  nigeria: 'ng',
  'south africa': 'za',
  remote: 'de'
};

const countryForJob = (job, requestedCountry) => {
  const code = String(job.country_code || job.country || '').trim().toLowerCase();
  if (/^[a-z]{2}$/.test(code)) return code;
  const location = String(job.location || '').toLowerCase();
  const countryName = Object.keys(COUNTRY_NAMES).find((name) => location.includes(name));
  if (countryName) return COUNTRY_NAMES[countryName];
  const requested = String(requestedCountry || '').toLowerCase();
  return /^[a-z]{2}$/.test(requested) ? requested : 'de';
};

const matchesKeywords = (job, query) => {
  const terms = String(query || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const searchableText = [
    job.title,
    job.company_name,
    job.company,
    job.description,
    ...(Array.isArray(job.tags) ? job.tags : [])
  ].join(' ').toLowerCase();
  return terms.every((term) => searchableText.includes(term));
};

export const searchArbeitnowJobs = async ({
  q = '',
  country = '',
  location = '',
  jobType = '',
  page = 1
} = {}) => {
  const response = await axios.get('https://www.arbeitnow.com/api/job-board-api', {
    timeout: 15000,
    headers: { Accept: 'application/json' }
  });
  const rawJobs = Array.isArray(response.data?.data) ? response.data.data : [];
  const remoteOnly = String(country).toLowerCase() === 'remote';
  const filteredJobs = rawJobs.filter((job) => (
    matchesKeywords(job, q) &&
    (!remoteOnly || job.remote === true || String(job.remote).toLowerCase() === 'true') &&
    (!location || String(job.location || '').toLowerCase().includes(String(location).toLowerCase())) &&
    (!jobType || normalizeJobType(job.job_types) === normalizeJobType(jobType))
  ));
  const start = (Math.max(1, Number(page) || 1) - 1) * 20;
  const pageJobs = filteredJobs.slice(start, start + 20);
  const jobs = pageJobs.map((job) => {
    const title = job.title || '';
    const company = job.company_name || job.company || '';
    const jobLocation = job.location || (job.remote ? 'Remote' : '');
    const normalized = { title, company, location: jobLocation, applyUrl: job.url };
    return normalizedJob({
      id: getJobId('Arbeitnow', job.slug, normalized),
      source: 'Arbeitnow',
      title,
      company,
      location: jobLocation,
      country: countryForJob(job, country),
      isRemote: job.remote === true || String(job.remote).toLowerCase() === 'true',
      salaryText: job.salary,
      jobType: normalizeJobType(job.job_types),
      description: toPlainText(job.description),
      applyUrl: job.url,
      postedAt: toIsoDate(job.created_at)
    });
  });

  return { totalCount: filteredJobs.length, jobs };
};

export default searchArbeitnowJobs;
