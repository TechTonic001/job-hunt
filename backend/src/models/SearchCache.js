import mongoose from 'mongoose';

const searchCacheSchema = new mongoose.Schema({
  cacheKey: { type: String, required: true, unique: true, index: true },
  totalCount: { type: Number, default: 0 },
  jobs: { type: Array, default: [] },
  createdAt: { type: Date, default: Date.now, expires: 21600 }
});

export default mongoose.models.SearchCache || mongoose.model('SearchCache', searchCacheSchema);
