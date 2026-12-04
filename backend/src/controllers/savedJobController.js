import SavedJob from '../models/SavedJob.js';

const getUserId = (req) => {
  const userId = req.user?.uid || req.user?._id || req.user?.id;
  return userId ? String(userId) : '';
};

const REQUIRED_STRING_FIELDS = ['id', 'source', 'title'];
const STRING_FIELDS = [
  'id',
  'source',
  'title',
  'company',
  'location',
  'country',
  'salaryText',
  'jobType',
  'description',
  'applyUrl',
  'postedAt'
];

const toSavedJobPayload = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  if (
    !REQUIRED_STRING_FIELDS.every((field) => typeof body[field] === 'string' && body[field].trim()) ||
    !STRING_FIELDS.every((field) => body[field] === undefined || typeof body[field] === 'string') ||
    (body.isRemote !== undefined && typeof body.isRemote !== 'boolean')
  ) {
    return null;
  }

  const payload = Object.fromEntries(
    STRING_FIELDS.map((field) => [field, typeof body[field] === 'string' ? body[field].trim() : ''])
  );
  payload.isRemote = body.isRemote === true;

  if (payload.applyUrl) {
    try {
      const url = new URL(payload.applyUrl);
      if (!['http:', 'https:'].includes(url.protocol)) return null;
    } catch {
      return null;
    }
  }

  return payload;
};

export const saveJob = async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const job = toSavedJobPayload(req.body);
    if (!job) {
      return res.status(400).json({
        error: 'A valid job object with id, source, and title is required.'
      });
    }

    const savedJob = await SavedJob.findOneAndUpdate(
      { userId, id: job.id },
      { $setOnInsert: { ...job, userId } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );

    return res.status(201).json(savedJob);
  } catch (error) {
    return next(error);
  }
};

export const getSavedJobs = async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const jobs = await SavedJob.find({ userId }).sort({ createdAt: -1 }).lean();
    return res.status(200).json(jobs);
  } catch (error) {
    return next(error);
  }
};

export const removeSavedJob = async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (!userId) return res.status(401).json({ error: 'Authentication required.' });

    const deletedJob = await SavedJob.findOneAndDelete({
      userId,
      id: req.params.jobId
    });
    if (!deletedJob) return res.status(404).json({ error: 'Saved job not found.' });

    return res.status(200).json({ success: true, id: deletedJob.id });
  } catch (error) {
    return next(error);
  }
};
