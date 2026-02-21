import mongoose from 'mongoose';

const sprintSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    name: { type: String, required: true, trim: true },
    goal: { type: String, default: '' },
    startDate: { type: Date },
    endDate: { type: Date },
    status: {
      type: String,
      enum: ['planned', 'active', 'completed'],
      default: 'planned'
    }
  },
  { timestamps: true }
);

export const Sprint = mongoose.model('Sprint', sprintSchema);
