import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BriefcaseBusiness,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ExternalLink,
  FileText,
  Loader2,
  MapPin,
  Search,
  X,
  XCircle
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import axiosClient from '../api/axiosClient.js';
import { useAuth } from '../context/AuthContext.jsx';

const COUNTRIES = [
  { code: 'ng', label: '🇳🇬 Nigeria' },
  { code: 'us', label: '🇺🇸 United States' },
  { code: 'gb', label: '🇬🇧 United Kingdom' },
  { code: 'ca', label: '🇨🇦 Canada' },
  { code: 'de', label: '🇩🇪 Germany' },
  { code: 'za', label: '🇿🇦 South Africa' },
  { code: 'au', label: '🇦🇺 Australia' },
  { code: 'in', label: '🇮🇳 India' },
  { code: 'fr', label: '🇫🇷 France' },
  { code: 'ke', label: '🇰🇪 Kenya' },
  { code: 'gh', label: '🇬🇭 Ghana' },
  { code: 'remote', label: '🌍 Remote Global' }
];

const CATEGORIES = [
  'Customer Support',
  'Sales',
  'Accounting',
  'Healthcare',
  'Software Engineer',
  'Marketing',
  'Operations',
  'Internship'
];

const FIELD_CLASS = 'w-full rounded-lg border border-white/10 bg-[#111116] px-3 py-2.5 text-sm text-gray-100 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20';
const SEARCH_FIELD_CLASS = 'w-full rounded-lg border border-white/10 bg-black/20 px-3 py-3 text-sm text-gray-100 outline-none placeholder:text-gray-500 focus:border-indigo-400';

const getErrorMessage = (error, fallbackMessage) => {
  const data = error?.response?.data;
  if (!data) return error?.message || fallbackMessage;
  if (typeof data.error === 'string') return data.error;
  if (typeof data.error?.message === 'string') return data.error.message;
  if (typeof data.message === 'string') return data.message;
  return fallbackMessage;
};

const formatRelativeDate = (postedAt) => {
  if (!postedAt) return '';
  const date = new Date(postedAt);
  if (Number.isNaN(date.getTime())) return String(postedAt);

  const elapsedDays = Math.max(0, Math.floor((Date.now() - date.getTime()) / 86400000));
  if (elapsedDays === 0) return 'Today';
  if (elapsedDays === 1) return '1 day ago';
  if (elapsedDays < 7) return `${elapsedDays} days ago`;
  const weeks = Math.floor(elapsedDays / 7);
  if (weeks < 5) return `${weeks} ${weeks === 1 ? 'week' : 'weeks'} ago`;
  const months = Math.floor(elapsedDays / 30);
  if (months < 12) return `${months} ${months === 1 ? 'month' : 'months'} ago`;
  const years = Math.floor(elapsedDays / 365);
  return `${years} ${years === 1 ? 'year' : 'years'} ago`;
};

const getCountryLabel = (country) => (
  COUNTRIES.find((item) => item.code === country)?.label.replace(/^[^\s]+\s/, '') || country
);

const readSearchForm = (params) => ({
  q: params.get('q') || '',
  locationQuery: params.get('location') || '',
  country: params.get('country') || 'ng',
  jobType: params.get('jobType') || '',
  datePosted: params.get('datePosted') || '',
  salaryMin: params.get('salaryMin') || '',
  sort: params.get('sort') || 'relevance'
});

const isValidApplyUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
};

const JobDetail = ({
  job,
  currentUser,
  isSaved,
  isSaving,
  matchResult,
  isAnalyzing,
  actionError,
  authPrompt,
  onSave,
  onAnalyze,
  onCoverLetter
}) => {
  if (!job) {
    return (
      <div className="flex h-full min-h-80 flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center">
        <BriefcaseBusiness className="h-10 w-10 text-gray-600" />
        <h2 className="mt-4 text-lg font-semibold text-gray-200">Choose a job to see details</h2>
        <p className="mt-2 max-w-sm text-sm text-gray-500">
          Select an opportunity from the results to review its description and application options.
        </p>
      </div>
    );
  }

  const applyUrl = isValidApplyUrl(job.applyUrl) ? job.applyUrl : '';

  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_0_30px_rgba(0,0,0,0.2)] backdrop-blur-md sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold tracking-tight text-gray-100">{job.title || 'Untitled role'}</h2>
          <p className="mt-2 text-base font-medium text-indigo-300">{job.company || 'Company not listed'}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-400">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-gray-500" />
              {job.location || 'Location not listed'}
            </span>
            {job.postedAt && (
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="h-4 w-4 text-gray-500" />
                {formatRelativeDate(job.postedAt)}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {job.salaryText && (
            <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-sm font-medium text-emerald-300">
              {job.salaryText}
            </span>
          )}
          {job.jobType && (
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-gray-300">
              {job.jobType}
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-y border-white/10 py-4">
        {applyUrl ? (
          <a
            href={applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
          >
            Apply Now
            <ArrowUpRight className="h-4 w-4" />
          </a>
        ) : (
          <span className="rounded-lg border border-white/10 px-4 py-2.5 text-sm text-gray-500">
            Application link unavailable
          </span>
        )}
        <button
          type="button"
          onClick={onSave}
          disabled={isSaved || isSaving}
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-gray-200 transition-colors hover:bg-white/10 disabled:cursor-default disabled:text-emerald-300"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : isSaved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          {isSaving ? 'Saving…' : isSaved ? 'Saved' : 'Save Job'}
        </button>
        <button
          type="button"
          onClick={onAnalyze}
          disabled={isAnalyzing}
          className="inline-flex items-center gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-4 py-2.5 text-sm font-medium text-indigo-200 transition-colors hover:bg-indigo-500/20 disabled:opacity-60"
        >
          {isAnalyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          {isAnalyzing ? 'Analyzing…' : 'Check CV Match (AI)'}
        </button>
        <button
          type="button"
          onClick={onCoverLetter}
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-gray-200 transition-colors hover:bg-white/10"
        >
          <FileText className="h-4 w-4" />
          Generate Cover Letter (AI)
        </button>
      </div>

      {!currentUser && authPrompt && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-indigo-500/20 bg-indigo-500/10 px-4 py-3 text-sm text-indigo-100">
          <span>{authPrompt}</span>
          <Link to="/login" className="font-semibold underline underline-offset-2 hover:text-white">
            Sign in
          </Link>
        </div>
      )}
      {actionError && (
        <p role="alert" className="mt-4 rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {actionError}
        </p>
      )}

      {matchResult && (
        <section className="mt-6 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.06] p-4 sm:p-5" aria-label="CV match result">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-gray-100">Your CV match</h3>
            <span className="text-lg font-bold text-indigo-300">{matchResult.matchScore}%</span>
          </div>
          <div
            className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-label="CV match score"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={matchResult.matchScore}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all"
              style={{ width: `${matchResult.matchScore}%` }}
            />
          </div>
          {matchResult.verdict && <p className="mt-3 text-sm leading-relaxed text-gray-300">{matchResult.verdict}</p>}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-300">Matching skills</p>
              <div className="flex flex-wrap gap-2">
                {matchResult.matchingSkills.length > 0
                  ? matchResult.matchingSkills.map((skill) => (
                    <span key={skill} className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-200">
                      <CheckCircle2 className="h-3 w-3" />{skill}
                    </span>
                  ))
                  : <span className="text-xs text-gray-500">No matching skills returned.</span>}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-rose-300">Skills to develop</p>
              <div className="flex flex-wrap gap-2">
                {matchResult.missingSkills.length > 0
                  ? matchResult.missingSkills.map((skill) => (
                    <span key={skill} className="inline-flex items-center gap-1 rounded-full border border-rose-500/20 bg-rose-500/10 px-2.5 py-1 text-xs text-rose-200">
                      <XCircle className="h-3 w-3" />{skill}
                    </span>
                  ))
                  : <span className="text-xs text-gray-500">No missing skills returned.</span>}
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="mt-7">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-300">Job description</h3>
          <span className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-xs text-gray-400">
            {job.source || 'Job listing'}
          </span>
        </div>
        <div className="whitespace-pre-wrap break-words text-sm leading-7 text-gray-300">
          {job.description || 'No description was provided for this role.'}
        </div>
      </section>
    </article>
  );
};

export const JobFeed = () => {
  const { currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryString = searchParams.toString();
  const [formValues, setFormValues] = useState(() => ({
    ...readSearchForm(searchParams),
    queryString
  }));
  if (formValues.queryString !== queryString) {
    setFormValues({ ...readSearchForm(searchParams), queryString });
  }
  const { q, locationQuery, country, jobType, datePosted, salaryMin, sort } = formValues;
  const [jobs, setJobs] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [loadedQuery, setLoadedQuery] = useState(null);
  const loading = loadedQuery !== queryString;
  const [error, setError] = useState('');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [savedJobIds, setSavedJobIds] = useState(() => new Set());
  const [savingJobId, setSavingJobId] = useState('');
  const [matchResult, setMatchResult] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [actionError, setActionError] = useState('');
  const [authPrompt, setAuthPrompt] = useState('');
  const [coverLetterOpen, setCoverLetterOpen] = useState(false);
  const [coverLetterLoading, setCoverLetterLoading] = useState(false);
  const [coverLetterText, setCoverLetterText] = useState('');
  const [coverLetterError, setCoverLetterError] = useState('');
  const resultsRef = useRef(null);

  useEffect(() => {
    let active = true;
    if (!currentUser) {
      return () => {
        active = false;
      };
    }

    axiosClient.get('/api/jobs/saved')
      .then(({ data }) => {
        if (active) {
          setSavedJobIds(new Set(
            Array.isArray(data) ? data.map((job) => job.id).filter(Boolean) : []
          ));
        }
      })
      .catch((requestError) => {
        if (active) {
          setActionError(getErrorMessage(requestError, 'Could not load your saved jobs.'));
        }
      });

    return () => {
      active = false;
    };
  }, [currentUser]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(queryString);

    axiosClient.get('/api/jobs/search', { params: Object.fromEntries(params.entries()) })
      .then(({ data }) => {
        if (!active) return;
        const resultJobs = Array.isArray(data?.jobs) ? data.jobs : [];
        setJobs(resultJobs);
        setTotalCount(Number(data?.totalCount) || resultJobs.length);
        setTotalPages(Math.max(1, Number(data?.totalPages) || Math.ceil((Number(data?.totalCount) || resultJobs.length) / 20)));
        setPage(Math.max(1, Number(data?.page) || Number(params.get('page')) || 1));
        setSelectedJobId(resultJobs[0]?.id || '');
        setMatchResult(null);
        setActionError('');
        setAuthPrompt('');
        setError('');
        setLoadedQuery(queryString);
      })
      .catch((requestError) => {
        if (active) {
          setError(getErrorMessage(requestError, 'Could not load jobs. Please try again.'));
          setJobs([]);
          setTotalCount(0);
          setTotalPages(1);
          setSelectedJobId('');
          setLoadedQuery(queryString);
        }
      });

    return () => {
      active = false;
    };
  }, [queryString]);

  const selectedJob = jobs.find((job) => job.id === selectedJobId) || jobs[0] || null;

  const updateSearch = useCallback((overrides = {}) => {
    const values = {
      q: formValues.q,
      location: formValues.locationQuery,
      country: formValues.country,
      jobType: formValues.jobType,
      datePosted: formValues.datePosted,
      salaryMin: formValues.salaryMin,
      sort: formValues.sort,
      page: 1,
      ...overrides
    };
    const nextParams = new URLSearchParams();
    if (String(values.q || '').trim()) nextParams.set('q', String(values.q).trim());
    if (String(values.location || '').trim()) nextParams.set('location', String(values.location).trim());
    nextParams.set('country', values.country || 'ng');
    if (values.jobType) nextParams.set('jobType', values.jobType);
    if (values.datePosted) nextParams.set('datePosted', values.datePosted);
    if (values.salaryMin !== '' && values.salaryMin !== null && values.salaryMin !== undefined) {
      nextParams.set('salaryMin', values.salaryMin);
    }
    if (values.sort && values.sort !== 'relevance') nextParams.set('sort', values.sort);
    nextParams.set('page', String(values.page || 1));
    setSearchParams(nextParams);
  }, [formValues, setSearchParams]);

  const handleSearch = (event) => {
    event.preventDefault();
    updateSearch();
  };

  const handleFilterChange = (field, value) => {
    setFormValues((current) => ({ ...current, [field]: value }));
    updateSearch({ [field]: value });
  };

  const handleCategory = (category) => {
    setFormValues((current) => ({ ...current, q: category }));
    updateSearch({ q: category });
  };

  const changePage = (nextPage) => {
    if (nextPage < 1 || nextPage > totalPages) return;
    updateSearch({ page: nextPage });
    window.requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const selectJob = (job) => {
    setSelectedJobId(job.id);
    setMatchResult(null);
    setActionError('');
    setAuthPrompt('');
    setMobileDetailOpen(true);
  };

  const promptSignIn = (message) => {
    setActionError('');
    setAuthPrompt(message);
  };

  const saveJob = async () => {
    if (!selectedJob) return;
    if (!currentUser) {
      promptSignIn('Sign in to save this job to your list.');
      return;
    }
    setSavingJobId(selectedJob.id);
    setActionError('');
    setAuthPrompt('');
    try {
      await axiosClient.post('/api/jobs/save', selectedJob);
      setSavedJobIds((current) => new Set(current).add(selectedJob.id));
    } catch (requestError) {
      setActionError(getErrorMessage(requestError, 'Unable to save this job right now.'));
    } finally {
      setSavingJobId('');
    }
  };

  const analyzeMatch = async () => {
    if (!selectedJob) return;
    if (!currentUser) {
      promptSignIn('Sign in to compare this job with your CV.');
      return;
    }
    setAnalyzing(true);
    setActionError('');
    setAuthPrompt('');
    setMatchResult(null);
    try {
      const { data } = await axiosClient.post('/api/jobs/analyze-match', {
        title: selectedJob.title,
        company: selectedJob.company,
        description: selectedJob.description
      });
      setMatchResult({
        matchScore: Math.max(0, Math.min(100, Number(data.matchScore) || 0)),
        matchingSkills: Array.isArray(data.matchingSkills) ? data.matchingSkills : [],
        missingSkills: Array.isArray(data.missingSkills) ? data.missingSkills : [],
        verdict: typeof data.verdict === 'string' ? data.verdict : ''
      });
    } catch (requestError) {
      setActionError(getErrorMessage(requestError, 'Unable to analyze this job against your CV.'));
    } finally {
      setAnalyzing(false);
    }
  };

  const generateCoverLetter = async () => {
    if (!selectedJob) return;
    if (!currentUser) {
      promptSignIn('Sign in to generate a tailored cover letter.');
      return;
    }
    setAuthPrompt('');
    setActionError('');
    setCoverLetterOpen(true);
    setCoverLetterLoading(true);
    setCoverLetterText('');
    setCoverLetterError('');
    try {
      const { data } = await axiosClient.post('/api/jobs/cover-letter', {
        job_title: selectedJob.title,
        employer_name: selectedJob.company,
        job_description: selectedJob.description || ''
      });
      setCoverLetterText(data?.coverLetter || '');
    } catch (requestError) {
      setCoverLetterError(getErrorMessage(requestError, 'Unable to generate a cover letter.'));
    } finally {
      setCoverLetterLoading(false);
    }
  };

  const copyCoverLetter = async () => {
    try {
      await navigator.clipboard.writeText(coverLetterText);
    } catch (copyError) {
      setCoverLetterError(copyError?.message || 'Unable to copy the cover letter.');
    }
  };

  const detailsProps = {
    job: selectedJob,
    currentUser,
    isSaved: Boolean(currentUser && selectedJob && savedJobIds.has(selectedJob.id)),
    isSaving: Boolean(selectedJob && savingJobId === selectedJob.id),
    matchResult,
    isAnalyzing: analyzing,
    actionError,
    authPrompt,
    onSave: saveJob,
    onAnalyze: analyzeMatch,
    onCoverLetter: generateCoverLetter
  };

  const countryLabel = getCountryLabel(country);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <section className="mb-7">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300">ProTech Jobs · Global search</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-100 sm:text-4xl">Find your next opportunity</h1>
          <p className="mt-2 text-sm text-gray-400">Search jobs across countries, industries, and experience levels.</p>
        </div>

        <form
          onSubmit={handleSearch}
          className="grid gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-3 shadow-[0_16px_60px_rgba(0,0,0,0.2)] backdrop-blur-xl md:grid-cols-2 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(190px,0.85fr)_auto] lg:items-end lg:p-4"
        >
          <label className="block min-w-0">
            <span className="mb-1.5 block text-xs font-medium text-gray-400">What</span>
            <input
              value={q}
              onChange={(event) => setFormValues((current) => ({ ...current, q: event.target.value }))}
              placeholder="Job title, keywords, or company — e.g. Nurse, Accountant, Driver, Engineer"
              className={SEARCH_FIELD_CLASS}
            />
          </label>
          <label className="block min-w-0">
            <span className="mb-1.5 block text-xs font-medium text-gray-400">Where</span>
            <input
              value={locationQuery}
              onChange={(event) => setFormValues((current) => ({ ...current, locationQuery: event.target.value }))}
              placeholder="City, state, or Remote"
              className={SEARCH_FIELD_CLASS}
            />
          </label>
          <label className="block min-w-0">
            <span className="mb-1.5 block text-xs font-medium text-gray-400">Country</span>
            <select
              value={country}
              onChange={(event) => handleFilterChange('country', event.target.value)}
              className={SEARCH_FIELD_CLASS}
            >
              {COUNTRIES.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
            </select>
          </label>
          <button
            type="submit"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_0_20px_rgba(99,102,241,0.2)] transition-colors hover:bg-indigo-500"
          >
            <Search className="h-4 w-4" />
            Find Jobs
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-end gap-3 rounded-xl border border-white/10 bg-white/[0.025] px-3 py-3 sm:px-4">
          <label className="min-w-[145px] flex-1 sm:flex-none">
            <span className="mb-1 block text-[11px] font-medium text-gray-500">Job type</span>
            <select value={jobType} onChange={(event) => handleFilterChange('jobType', event.target.value)} className={FIELD_CLASS}>
              <option value="">All job types</option>
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Contract">Contract</option>
              <option value="Internship">Internship</option>
            </select>
          </label>
          <label className="min-w-[145px] flex-1 sm:flex-none">
            <span className="mb-1 block text-[11px] font-medium text-gray-500">Date posted</span>
            <select value={datePosted} onChange={(event) => handleFilterChange('datePosted', event.target.value)} className={FIELD_CLASS}>
              <option value="">Any time</option>
              <option value="1">Last 24 hours</option>
              <option value="3">Last 3 days</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
            </select>
          </label>
          <label className="min-w-[130px] flex-1 sm:flex-none">
            <span className="mb-1 block text-[11px] font-medium text-gray-500">Minimum salary</span>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={salaryMin}
              onChange={(event) => setFormValues((current) => ({ ...current, salaryMin: event.target.value }))}
              onBlur={() => updateSearch()}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  updateSearch();
                }
              }}
              placeholder="Any salary"
              className={FIELD_CLASS}
            />
          </label>
          <label className="min-w-[145px] flex-1 sm:flex-none">
            <span className="mb-1 block text-[11px] font-medium text-gray-500">Sort by</span>
            <select value={sort} onChange={(event) => handleFilterChange('sort', event.target.value)} className={FIELD_CLASS}>
              <option value="relevance">Relevance</option>
              <option value="date">Newest</option>
              <option value="salary">Highest salary</option>
            </select>
          </label>
        </div>

        {!q.trim() && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-medium text-gray-500">Popular searches</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategory(category)}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-gray-300 transition-colors hover:border-indigo-400/40 hover:bg-indigo-500/10 hover:text-indigo-200"
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <div ref={resultsRef} className="scroll-mt-20">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-100">Job results</h2>
            <p className="mt-1 text-sm text-gray-400">
              {loading
                ? 'Searching listings…'
                : `Showing ${jobs.length} of ${totalCount.toLocaleString()} jobs in ${countryLabel}`}
            </p>
          </div>
          {q && (
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-gray-300">
              “{q}”
            </span>
          )}
        </div>

        {error && !loading && (
          <div role="alert" className="mb-4 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
            {error}
          </div>
        )}

        <div className="flex items-start gap-5">
          <section aria-label="Job search results" className="w-full lg:w-[42%]">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((item) => (
                  <div key={item} className="animate-pulse rounded-xl border border-white/10 bg-white/[0.04] p-5">
                    <div className="h-4 w-3/4 rounded bg-white/10" />
                    <div className="mt-3 h-3 w-1/2 rounded bg-white/10" />
                    <div className="mt-5 h-3 w-1/3 rounded bg-white/10" />
                  </div>
                ))}
              </div>
            ) : jobs.length > 0 ? (
              <>
                <div className="space-y-3">
                  {jobs.map((job, index) => {
                    const selected = selectedJob?.id === job.id;
                    return (
                      <article
                        key={job.id || `${job.title}-${job.company}-${index}`}
                        className={`overflow-hidden rounded-xl border transition-colors ${
                          selected
                            ? 'border-indigo-500 bg-indigo-500/10'
                            : 'border-white/10 bg-white/[0.035] hover:border-white/20 hover:bg-white/[0.05]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => selectJob(job)}
                          aria-pressed={selected}
                          className="block w-full p-4 text-left"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="line-clamp-2 text-[15px] font-semibold leading-5 text-gray-100">{job.title || 'Untitled role'}</h3>
                            {job.salaryText && (
                              <span className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-medium text-emerald-300">
                                {job.salaryText}
                              </span>
                            )}
                          </div>
                          <p className="mt-2 truncate text-sm font-medium text-gray-300">{job.company || 'Company not listed'}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />{job.location || 'Location not listed'}
                            </span>
                            {job.postedAt && <span>{formatRelativeDate(job.postedAt)}</span>}
                          </div>
                        </button>
                        <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-2.5">
                          <span className="rounded-md border border-white/10 bg-black/10 px-2 py-1 text-[10px] font-medium text-gray-400">
                            {job.source || 'Job listing'}
                          </span>
                          {job.source === 'Adzuna' ? (
                            <a
                              href="https://www.adzuna.com/"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[10px] text-gray-500 underline-offset-2 hover:text-indigo-300 hover:underline"
                              onClick={(event) => event.stopPropagation()}
                            >
                              Jobs by Adzuna <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="text-[10px] text-gray-600">{job.jobType || ''}</span>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="mt-5 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.025] px-3 py-3">
                  <button
                    type="button"
                    onClick={() => changePage(page - 1)}
                    disabled={page <= 1 || loading}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-gray-300 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>
                  <span className="text-xs text-gray-400">Page {page} of {totalPages}</span>
                  <button
                    type="button"
                    onClick={() => changePage(page + 1)}
                    disabled={page >= totalPages || loading}
                    className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-gray-300 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </>
            ) : !error ? (
              <div className="rounded-xl border border-white/10 bg-white/[0.035] p-8 text-center">
                <Search className="mx-auto h-8 w-8 text-gray-600" />
                <h3 className="mt-3 font-semibold text-gray-200">No jobs found</h3>
                <p className="mt-1 text-sm text-gray-500">Try another keyword, location, or country.</p>
              </div>
            ) : null}
          </section>

          <section className="sticky top-20 hidden h-[calc(100vh-6rem)] w-[58%] overflow-y-auto lg:block">
            <JobDetail {...detailsProps} />
          </section>
        </div>
      </div>

      {mobileDetailOpen && selectedJob && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm lg:hidden sm:items-center sm:p-4">
          <button
            type="button"
            aria-label="Close job details"
            onClick={() => setMobileDetailOpen(false)}
            className="absolute inset-0 cursor-default"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedJob.title} details`}
            className="relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-white/10 bg-[#09090b] p-3 shadow-2xl sm:max-w-2xl sm:rounded-2xl sm:p-4"
          >
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileDetailOpen(false)}
                className="rounded-lg p-2 text-gray-400 hover:bg-white/5 hover:text-white"
                aria-label="Close details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <JobDetail {...detailsProps} />
          </div>
        </div>
      )}

      {coverLetterOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-cover-letter-title"
            className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111116] text-gray-100 shadow-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
              <div>
                <h2 id="job-cover-letter-title" className="font-semibold">Your AI cover letter</h2>
                <p className="mt-1 text-sm text-gray-400">{selectedJob?.title} at {selectedJob?.company}</p>
              </div>
              <button
                type="button"
                onClick={() => setCoverLetterOpen(false)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-white/5 hover:text-white"
                aria-label="Close cover letter"
              >
                <X className="h-5 w-5" />
              </button>
            </header>
            <div className="min-h-48 flex-1 overflow-y-auto p-5 sm:p-6">
              {coverLetterLoading ? (
                <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-gray-400">
                  <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
                  <p>Generating a tailored cover letter…</p>
                </div>
              ) : coverLetterError ? (
                <p role="alert" className="text-sm text-rose-300">{coverLetterError}</p>
              ) : (
                <p className="whitespace-pre-wrap text-sm leading-7 text-gray-200">{coverLetterText}</p>
              )}
            </div>
            {!coverLetterLoading && !coverLetterError && coverLetterText && (
              <footer className="flex justify-end border-t border-white/10 px-5 py-4 sm:px-6">
                <button
                  type="button"
                  onClick={copyCoverLetter}
                  className="inline-flex items-center gap-2 rounded-lg border border-indigo-500/30 px-4 py-2 text-sm font-medium text-indigo-200 hover:bg-indigo-500/10"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Copy letter
                </button>
              </footer>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default JobFeed;
