import mongoose from 'mongoose';

export const ENVIRONMENTS = ['Development', 'Staging', 'Production'];

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Enter a project name'],
      trim: true,
      maxlength: [60, 'Keep the name under 60 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Keep the description under 300 characters'],
    },
    technologies: {
      type: [{ type: String, trim: true, maxlength: [30, 'Keep each technology under 30 characters'] }],
      validate: [(list) => list.length <= 12, 'Add up to 12 technologies'],
    },
    environment: {
      type: String,
      required: [true, 'Choose an environment'],
      enum: { values: ENVIRONMENTS, message: 'Environment must be Development, Staging or Production' },
    },
  },
  { timestamps: true }
);

export default mongoose.model('Project', projectSchema);
