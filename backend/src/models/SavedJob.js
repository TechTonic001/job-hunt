import mongoose from 'mongoose';

const savedJobSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    id: { type: String, required: true, maxlength: 250 },
    source: { type: String, required: true, maxlength: 80 },
    title: { type: String, required: true, maxlength: 300 },
    company: { type: String, default: '', maxlength: 300 },
    location: { type: String, default: '', maxlength: 300 },
    country: { type: String, default: '', maxlength: 2, lowercase: true },
    isRemote: { type: Boolean, default: false },
    salaryText: { type: String, default: '', maxlength: 300 },
    jobType: { type: String, default: '', maxlength: 100 },
    description: { type: String, default: '', maxlength: 12000 },
    applyUrl: { type: String, default: '', maxlength: 2048 },
    postedAt: { type: String, default: '', maxlength: 100 }
  },
  { timestamps: true }
);

savedJobSchema.index({ userId: 1, id: 1 }, { unique: true });

export default mongoose.models.SavedJob || mongoose.model('SavedJob', savedJobSchema);
