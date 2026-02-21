import mongoose from 'mongoose';

const issueActivitySchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true
    },
    issue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Issue',
      default: null
    },
    issueKey: {
      type: String,
      required: true,
      trim: true
    },
    issueTitle: {
      type: String,
      required: true,
      trim: true
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    actionType: {
      type: String,
      enum: ['issue_created', 'issue_updated', 'status_changed', 'comment_added', 'issue_deleted'],
      required: true
    },
    fromStatus: {
      type: String,
      default: null
    },
    toStatus: {
      type: String,
      default: null
    },
    changedFields: {
      type: [String],
      default: []
    },
    details: {
      type: String,
      required: true
    }
  },
  { timestamps: true }
);

issueActivitySchema.index({ project: 1, createdAt: -1 });

export const IssueActivity = mongoose.model('IssueActivity', issueActivitySchema);
