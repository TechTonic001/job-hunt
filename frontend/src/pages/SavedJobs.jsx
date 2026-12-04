import { useEffect, useState } from 'react';
import { ArrowUpRight, Bookmark, Loader2, MapPin, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import axiosClient from '../api/axiosClient.js';

const getErrorMessage = (error) => {
  const data = error?.response?.data;
  if (typeof data?.error === 'string') return data.error;
  if (typeof data?.error?.message === 'string') return data.error.message;
  return error?.message || 'Unable to load saved jobs.';
};

const isValidApplyUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
};

export const SavedJobs = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    axiosClient.get('/api/jobs/saved')
      .then(({ data }) => {
        if (active) setJobs(Array.isArray(data) ? data : []);
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const removeJob = async (jobId) => {
    setRemovingId(jobId);
    setError('');
    try {
      await axiosClient.delete(`/api/jobs/save/${encodeURIComponent(jobId)}`);
      setJobs((current) => current.filter((job) => job.id !== jobId));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setRemovingId('');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300">Your workspace</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-100">Saved Jobs</h1>
        <p className="mt-2 text-sm text-gray-400">Keep promising opportunities close while you prepare your applications.</p>
      </header>

      {error && (
        <div role="alert" className="mb-5 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-12 text-gray-400">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
          Loading your saved jobs…
        </div>
      ) : jobs.length ? (
        <section aria-label="Saved jobs" className="space-y-3">
          {jobs.map((job) => (
            <article key={job.id} className="rounded-xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-gray-100">{job.title}</h2>
                  <p className="mt-1 text-sm font-medium text-indigo-300">{job.company || 'Company not listed'}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-400">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" />
                      {job.location || 'Location not listed'}
                    </span>
                    {job.salaryText && <span className="text-emerald-300">{job.salaryText}</span>}
                    {job.jobType && <span>{job.jobType}</span>}
                    {job.source && <span>{job.source}</span>}
                  </div>
                  {job.description && (
                    <p className="mt-3 line-clamp-3 text-sm leading-6 text-gray-400">{job.description}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {isValidApplyUrl(job.applyUrl) && (
                    <a
                      href={job.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-500"
                    >
                      Apply
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => removeJob(job.id)}
                    disabled={removingId === job.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-gray-300 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
                    aria-label={`Remove ${job.title} from saved jobs`}
                  >
                    {removingId === job.id
                      ? <Loader2 className="h-4 w-4 animate-spin" />
                      : <Trash2 className="h-4 w-4" />}
                    Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      ) : !error ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-10 text-center">
          <Bookmark className="mx-auto h-9 w-9 text-gray-600" />
          <h2 className="mt-4 text-lg font-semibold text-gray-200">No saved jobs yet</h2>
          <p className="mt-2 text-sm text-gray-400">Save an interesting role from search and it will appear here.</p>
          <Link
            to="/"
            className="mt-5 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Find jobs
          </Link>
        </div>
      ) : null}
    </div>
  );
};

export default SavedJobs;
