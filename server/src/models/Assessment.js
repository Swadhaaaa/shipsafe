import mongoose from 'mongoose';

// An assessment is a snapshot. Names and weights are copied in, so old
// results stay correct even if the checklist changes later.
const responseSchema = new mongoose.Schema(
  {
    checkId: { type: String, required: true },
    checkName: { type: String, required: true },
    weight: { type: Number, required: true },
    answer: { type: String, enum: ['done', 'not_done', 'not_applicable'], required: true },
    completed: { type: Boolean, required: true },
    verified: { type: Boolean, default: false },
    note: { type: String, default: '' },
    detail: { type: String, default: '' },
  },
  { _id: false }
);

const issueSchema = new mongoose.Schema(
  { checkId: String, checkName: String, risk: String, action: String },
  { _id: false }
);

const assessmentSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    environment: { type: String, required: true },
    checklistResponses: [responseSchema],
    readinessScore: { type: Number, required: true, min: 0, max: 100 },
    verifiedPercent: { type: Number, required: true, min: 0, max: 100 },
    status: {
      type: String,
      enum: ['Blocked', 'Ready for review', 'Needs attention', 'High risk'],
      required: true,
    },
    criticalBlockers: [issueSchema],
    recommendations: [issueSchema],
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export default mongoose.model('Assessment', assessmentSchema);
