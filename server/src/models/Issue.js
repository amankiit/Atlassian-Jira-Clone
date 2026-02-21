import mongoose from 'mongoose';

const issueSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    key: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    type: {
      type: String,
      enum: ['Story', 'Task', 'Bug', 'Epic', 'Sub-task'],
      default: 'Task'
    },
    status: {
      type: String,
      enum: ['To Do', 'In Progress', 'In Review', 'Done'],
      default: 'To Do'
    },
    priority: {
      type: String,
      enum: ['Highest', 'High', 'Medium', 'Low', 'Lowest'],
      default: 'Medium'
    },
    assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sprint: { type: mongoose.Schema.Types.ObjectId, ref: 'Sprint', default: null },
    storyPoints: { type: Number, default: null },
    labels: { type: [String], default: [] },
    dueDate: { type: Date, default: null },
    commentsCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

issueSchema.index({ project: 1, createdAt: -1 });

export const Issue = mongoose.model('Issue', issueSchema);
