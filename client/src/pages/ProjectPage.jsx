import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AppShell from '../components/AppShell';
import { issueApi, projectApi, sprintApi } from '../api/jiraApi';
import { apiErrorMessage } from '../api/http';
import { useAuth } from '../context/AuthContext';
import { CalendarIcon, ClockIcon, CommentIcon, FilterIcon, IssueTypeIcon } from '../components/Icons';

const STATUS_COLUMNS = ['To Do', 'In Progress', 'In Review', 'Done'];
const ISSUE_TYPES = ['Story', 'Task', 'Bug', 'Epic', 'Sub-task'];
const PRIORITIES = ['Highest', 'High', 'Medium', 'Low', 'Lowest'];
const PRIORITY_WEIGHT = { Highest: 5, High: 4, Medium: 3, Low: 2, Lowest: 1 };

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const toTimestamp = (value) => {
  if (!value) {
    return null;
  }

  return new Date(value).getTime();
};

const compareIssuesBySmartRank = (a, b) => {
  const priorityDelta = (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0);
  if (priorityDelta !== 0) {
    return priorityDelta;
  }

  const dueA = toTimestamp(a.dueDate) ?? Number.POSITIVE_INFINITY;
  const dueB = toTimestamp(b.dueDate) ?? Number.POSITIVE_INFINITY;
  if (dueA !== dueB) {
    return dueA - dueB;
  }

  const staleA = toTimestamp(a.updatedAt) ?? Date.now();
  const staleB = toTimestamp(b.updatedAt) ?? Date.now();
  return staleA - staleB;
};

const analyzeIssueRisk = (issue, now = Date.now()) => {
  let score = 0;
  const tags = [];

  const dueDateTime = toTimestamp(issue.dueDate);
  if (dueDateTime && issue.status !== 'Done' && dueDateTime < now) {
    score += 4;
    tags.push('Overdue');
  }

  if (!issue.assignee) {
    score += 2;
    tags.push('Unassigned');
  }

  const updatedAt = toTimestamp(issue.updatedAt);
  const staleDays = updatedAt ? Math.floor((now - updatedAt) / (24 * 60 * 60 * 1000)) : 0;
  if (issue.status === 'In Progress' && staleDays >= 3) {
    score += 3;
    tags.push(`Stale ${staleDays}d`);
  }

  if (issue.priority === 'Highest' || issue.priority === 'High') {
    score += 2;
    tags.push(issue.priority);
  }

  if ((issue.commentsCount || 0) === 0 && staleDays >= 5) {
    score += 1;
    tags.push('No discussion');
  }

  return { score, tags, staleDays };
};

const initialIssueForm = {
  title: '',
  description: '',
  type: 'Task',
  status: 'To Do',
  priority: 'Medium',
  assignee: '',
  storyPoints: '',
  labels: ''
};

const initialSprintForm = {
  name: '',
  goal: '',
  startDate: '',
  endDate: ''
};

const parseLabels = (value) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const toShortDate = (value) => {
  if (!value) {
    return '-';
  }

  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric'
  });
};

const toDateTime = (value) => {
  if (!value) {
    return '-';
  }

  return new Date(value).toLocaleString();
};

const toRelativeTime = (value) => {
  if (!value) {
    return 'just now';
  }

  const seconds = Math.max(1, Math.round((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) {
    return `${seconds}s ago`;
  }

  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.round(hours / 24);
  if (days < 30) {
    return `${days}d ago`;
  }

  const months = Math.round(days / 30);
  if (months < 12) {
    return `${months}mo ago`;
  }

  const years = Math.round(months / 12);
  return `${years}y ago`;
};

const initialsFor = (name) => {
  if (!name) {
    return '?';
  }

  const parts = name
    .split(' ')
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return '?';
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const normalizeIssue = (issue) => ({
  ...issue,
  assignee: issue.assignee || null,
  sprint: issue.sprint || null
});

const IssueCard = ({ issue, onOpen, canDrag = true }) => {
  const assigneeName = issue.assignee?.name || 'Unassigned';
  const visibleLabels = (issue.labels || []).slice(0, 2);
  const remainingLabels = Math.max(0, (issue.labels || []).length - visibleLabels.length);
  const dueDateTime = issue.dueDate ? new Date(issue.dueDate).getTime() : null;
  const isDueSoon =
    dueDateTime && issue.status !== 'Done' && dueDateTime - Date.now() <= 3 * 24 * 60 * 60 * 1000;
  const isOverdue = dueDateTime && issue.status !== 'Done' && dueDateTime < Date.now();

  return (
    <article
      className="issue-card"
      draggable={canDrag}
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', issue._id);
        event.dataTransfer.effectAllowed = 'move';
      }}
      onClick={() => onOpen(issue)}
    >
      <div className="issue-card-top">
        <span className={`issue-type issue-type-${issue.type.toLowerCase().replace(/[^a-z]/g, '')}`}>
          <IssueTypeIcon type={issue.type} />
          {issue.type}
        </span>
        <span className="issue-key">{issue.key}</span>
      </div>
      <h4>{issue.title}</h4>

      {issue.description ? <p className="issue-card-desc">{issue.description}</p> : null}

      {visibleLabels.length > 0 ? (
        <div className="issue-label-row">
          {visibleLabels.map((label) => (
            <span className="issue-label" key={`${issue._id}-${label}`}>
              {label}
            </span>
          ))}
          {remainingLabels > 0 ? <span className="issue-label issue-label-more">+{remainingLabels}</span> : null}
        </div>
      ) : null}

      <div className="issue-card-meta">
        <span className="issue-meta-pill">{issue.storyPoints ?? 0} pts</span>
        <span className="issue-meta-pill">
          <CommentIcon className="icon-xs" />
          {issue.commentsCount || 0}
        </span>
        {issue.dueDate ? (
          <span className={`issue-meta-pill ${isOverdue ? 'is-overdue' : ''} ${isDueSoon ? 'is-due-soon' : ''}`}>
            <CalendarIcon className="icon-xs" />
            {toShortDate(issue.dueDate)}
          </span>
        ) : null}
      </div>

      <div className="issue-card-bottom">
        <span className={`priority-tag priority-${issue.priority.toLowerCase()}`}>{issue.priority}</span>
        <span className="assignee-pill">
          <span className="assignee-avatar">{initialsFor(assigneeName)}</span>
          <span>{assigneeName}</span>
        </span>
      </div>

      <div className="issue-card-foot">
        <ClockIcon className="icon-xs" />
        Updated {toRelativeTime(issue.updatedAt)}
      </div>
    </article>
  );
};

const CreateIssueForm = ({ members, onSubmit, loading, defaultSprintId, disabled }) => {
  const [form, setForm] = useState(initialIssueForm);

  const submit = async (event) => {
    event.preventDefault();
    if (disabled) {
      return;
    }
    await onSubmit({
      ...form,
      sprint: defaultSprintId || null,
      storyPoints: form.storyPoints ? Number(form.storyPoints) : null,
      labels: parseLabels(form.labels),
      assignee: form.assignee || null
    });
    setForm(initialIssueForm);
  };

  return (
    <form className="card panel-form" onSubmit={submit}>
      <h3>Create issue</h3>

      <label>
        Summary
        <input
          value={form.title}
          onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
          placeholder="Issue summary"
          disabled={disabled}
          required
        />
      </label>

      <label>
        Description
        <textarea
          rows={3}
          value={form.description}
          onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
          disabled={disabled}
        />
      </label>

      <div className="inline-grid">
        <label>
          Type
          <select
            value={form.type}
            onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value }))}
            disabled={disabled}
          >
            {ISSUE_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>

        <label>
          Priority
          <select
            value={form.priority}
            onChange={(event) => setForm((prev) => ({ ...prev, priority: event.target.value }))}
            disabled={disabled}
          >
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="inline-grid">
        <label>
          Assignee
          <select
            value={form.assignee}
            onChange={(event) => setForm((prev) => ({ ...prev, assignee: event.target.value }))}
            disabled={disabled}
          >
            <option value="">Unassigned</option>
            {members.map((member) => (
              <option key={member.user._id} value={member.user._id}>
                {member.user.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Story points
          <input
            type="number"
            min={0}
            value={form.storyPoints}
            onChange={(event) => setForm((prev) => ({ ...prev, storyPoints: event.target.value }))}
            disabled={disabled}
          />
        </label>
      </div>

      <label>
        Labels (comma separated)
        <input
          value={form.labels}
          onChange={(event) => setForm((prev) => ({ ...prev, labels: event.target.value }))}
          placeholder="frontend, auth"
          disabled={disabled}
        />
      </label>

      <button type="submit" className="primary-btn" disabled={loading || disabled}>
        {loading ? 'Creating...' : 'Create issue'}
      </button>
    </form>
  );
};

const CreateSprintForm = ({ onSubmit, loading, disabled }) => {
  const [form, setForm] = useState(initialSprintForm);

  const submit = async (event) => {
    event.preventDefault();
    if (disabled) {
      return;
    }
    await onSubmit({
      name: form.name,
      goal: form.goal,
      startDate: form.startDate || null,
      endDate: form.endDate || null
    });
    setForm(initialSprintForm);
  };

  return (
    <form className="card panel-form" onSubmit={submit}>
      <h3>Create sprint</h3>

      <label>
        Name
        <input
          value={form.name}
          onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
          disabled={disabled}
          required
        />
      </label>

      <label>
        Goal
        <textarea
          rows={2}
          value={form.goal}
          onChange={(event) => setForm((prev) => ({ ...prev, goal: event.target.value }))}
          disabled={disabled}
        />
      </label>

      <div className="inline-grid">
        <label>
          Start date
          <input
            type="date"
            value={form.startDate}
            onChange={(event) => setForm((prev) => ({ ...prev, startDate: event.target.value }))}
            disabled={disabled}
          />
        </label>

        <label>
          End date
          <input
            type="date"
            value={form.endDate}
            onChange={(event) => setForm((prev) => ({ ...prev, endDate: event.target.value }))}
            disabled={disabled}
          />
        </label>
      </div>

      <button type="submit" className="primary-btn" disabled={loading || disabled}>
        {loading ? 'Creating...' : 'Create sprint'}
      </button>
    </form>
  );
};

const QuickCreateModal = ({ open, onClose, members, onSubmit, loading, canEdit }) => {
  const [form, setForm] = useState(initialIssueForm);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      setForm(initialIssueForm);
    }
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card quick-create-modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <h3>Create issue</h3>
          <button type="button" className="ghost-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <form
          className="quick-create-form"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!canEdit) {
              return;
            }

            await onSubmit({
              ...form,
              storyPoints: form.storyPoints ? Number(form.storyPoints) : null,
              labels: parseLabels(form.labels),
              assignee: form.assignee || null
            });
          }}
        >
          <label>
            Summary
            <input
              value={form.title}
              onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
              placeholder="Issue summary"
              disabled={!canEdit}
              required
            />
          </label>

          <label>
            Description
            <textarea
              rows={4}
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              disabled={!canEdit}
            />
          </label>

          <div className="inline-grid">
            <label>
              Type
              <select
                value={form.type}
                onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value }))}
                disabled={!canEdit}
              >
                {ISSUE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Priority
              <select
                value={form.priority}
                onChange={(event) => setForm((prev) => ({ ...prev, priority: event.target.value }))}
                disabled={!canEdit}
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="inline-grid">
            <label>
              Assignee
              <select
                value={form.assignee}
                onChange={(event) => setForm((prev) => ({ ...prev, assignee: event.target.value }))}
                disabled={!canEdit}
              >
                <option value="">Unassigned</option>
                {members.map((member) => (
                  <option key={member.user._id} value={member.user._id}>
                    {member.user.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Story points
              <input
                type="number"
                min={0}
                value={form.storyPoints}
                onChange={(event) => setForm((prev) => ({ ...prev, storyPoints: event.target.value }))}
                disabled={!canEdit}
              />
            </label>
          </div>

          <label>
            Labels (comma separated)
            <input
              value={form.labels}
              onChange={(event) => setForm((prev) => ({ ...prev, labels: event.target.value }))}
              placeholder="frontend, auth"
              disabled={!canEdit}
            />
          </label>

          <div className="quick-create-actions">
            <button type="button" className="ghost-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary-btn" disabled={loading || !canEdit}>
              {loading ? 'Creating...' : 'Create issue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const StandupModal = ({ open, onClose, summary, onCopy, copyLabel }) => {
  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card standup-modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <h3>Smart Standup Builder</h3>
          <button type="button" className="ghost-btn" onClick={onClose}>
            Close
          </button>
        </div>
        <p className="standup-subtitle">Auto-generated from live board activity and issue risk signals.</p>
        <pre className="standup-output">{summary}</pre>
        <div className="quick-create-actions">
          <button type="button" className="ghost-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="primary-btn" onClick={onCopy}>
            {copyLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

const IssueModal = ({
  issue,
  onClose,
  onDelete,
  onSave,
  members,
  sprints,
  comments,
  onComment,
  commentLoading,
  canEdit
}) => {
  const [draft, setDraft] = useState(issue);
  const [comment, setComment] = useState('');

  useEffect(() => {
    setDraft(issue);
  }, [issue]);

  if (!issue || !draft) {
    return null;
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <h3>
            {issue.key} · {issue.title}
          </h3>
          <button className="ghost-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="modal-layout">
          <div className="modal-main">
            <label>
              Summary
              <input
                value={draft.title}
                onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value }))}
                disabled={!canEdit}
              />
            </label>

            <label>
              Description
              <textarea
                rows={6}
                value={draft.description || ''}
                onChange={(event) => setDraft((prev) => ({ ...prev, description: event.target.value }))}
                disabled={!canEdit}
              />
            </label>

            <div className="comments-block">
              <h4>Comments</h4>
              <div className="comments-list">
                {comments.map((item) => (
                  <article key={item._id} className="comment-item">
                    <div className="comment-head">
                      <strong>{item.author?.name || item.author?.email || 'User'}</strong>
                      <span>{toDateTime(item.createdAt)}</span>
                    </div>
                    <p>{item.body}</p>
                  </article>
                ))}
                {comments.length === 0 ? <p>No comments yet.</p> : null}
              </div>

              <form
                className="comment-form"
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (!comment.trim()) {
                    return;
                  }
                  await onComment(comment);
                  setComment('');
                }}
              >
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="Add a comment"
                />
                <button type="submit" className="primary-btn" disabled={commentLoading}>
                  {commentLoading ? 'Adding...' : 'Add comment'}
                </button>
              </form>
            </div>
          </div>

          <aside className="modal-sidebar">
            <label>
              Status
              <select
                value={draft.status}
                onChange={(event) => setDraft((prev) => ({ ...prev, status: event.target.value }))}
                disabled={!canEdit}
              >
                {STATUS_COLUMNS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Type
              <select
                value={draft.type}
                onChange={(event) => setDraft((prev) => ({ ...prev, type: event.target.value }))}
                disabled={!canEdit}
              >
                {ISSUE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Priority
              <select
                value={draft.priority}
                onChange={(event) => setDraft((prev) => ({ ...prev, priority: event.target.value }))}
                disabled={!canEdit}
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Assignee
              <select
                value={draft.assignee?._id || ''}
                onChange={(event) =>
                  setDraft((prev) => ({
                    ...prev,
                    assignee: members
                      .map((member) => member.user)
                      .find((user) => user._id === event.target.value) || null
                  }))
                }
                disabled={!canEdit}
              >
                <option value="">Unassigned</option>
                {members.map((member) => (
                  <option key={member.user._id} value={member.user._id}>
                    {member.user.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Sprint
              <select
                value={draft.sprint?._id || ''}
                onChange={(event) =>
                  setDraft((prev) => ({
                    ...prev,
                    sprint: sprints.find((sprint) => sprint._id === event.target.value) || null
                  }))
                }
                disabled={!canEdit}
              >
                <option value="">Backlog</option>
                {sprints.map((sprint) => (
                  <option key={sprint._id} value={sprint._id}>
                    {sprint.name} ({sprint.status})
                  </option>
                ))}
              </select>
            </label>

            <label>
              Story points
              <input
                type="number"
                min={0}
                value={draft.storyPoints ?? ''}
                onChange={(event) => setDraft((prev) => ({ ...prev, storyPoints: event.target.value }))}
                disabled={!canEdit}
              />
            </label>

            <label>
              Labels
              <input
                value={(draft.labels || []).join(', ')}
                onChange={(event) => setDraft((prev) => ({ ...prev, labels: parseLabels(event.target.value) }))}
                disabled={!canEdit}
              />
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="primary-btn"
                disabled={!canEdit}
                onClick={() =>
                  onSave({
                    ...draft,
                    assignee: draft.assignee?._id || null,
                    sprint: draft.sprint?._id || null,
                    storyPoints:
                      draft.storyPoints === '' ||
                      draft.storyPoints === null ||
                      draft.storyPoints === undefined
                        ? null
                        : Number(draft.storyPoints)
                  })
                }
              >
                Save changes
              </button>
              <button type="button" className="danger-btn" disabled={!canEdit} onClick={() => onDelete(issue)}>
                Delete issue
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

const SettingsPanel = ({ project, members, onAddMember, onRemoveMember, loading, canManage }) => {
  const [form, setForm] = useState({ email: '', role: 'member' });

  return (
    <div className="settings-grid">
      <section className="card">
        <h3>Project details</h3>
        <p>
          <strong>{project.key}</strong> · {project.name}
        </p>
        <p>{project.description || 'No description provided.'}</p>
      </section>

      <section className="card">
        <h3>Members</h3>
        <div className="member-list">
          {members.map((member) => (
            <div className="member-row" key={member.user._id}>
              <div>
                <strong>{member.user.name}</strong>
                <div>{member.user.email}</div>
              </div>
              <div className="member-actions">
                <span className="role-tag">{member.role}</span>
                {canManage ? (
                  <button className="ghost-btn" onClick={() => onRemoveMember(member.user._id)}>
                    Remove
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        {canManage ? (
          <form
            className="inline-form"
            onSubmit={async (event) => {
              event.preventDefault();
              await onAddMember(form);
              setForm({ email: '', role: 'member' });
            }}
          >
            <input
              type="email"
              placeholder="member@example.com"
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              required
            />
            <select
              value={form.role}
              onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value }))}
            >
              <option value="admin">admin</option>
              <option value="member">member</option>
              <option value="viewer">viewer</option>
            </select>
            <button className="primary-btn" disabled={loading}>
              {loading ? 'Saving...' : 'Add member'}
            </button>
          </form>
        ) : (
          <p>Only project admins can manage members.</p>
        )}
      </section>
    </div>
  );
};

const ProjectPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [projects, setProjects] = useState([]);
  const [project, setProject] = useState(null);
  const [issues, setIssues] = useState([]);
  const [sprints, setSprints] = useState([]);
  const [activities, setActivities] = useState([]);
  const [comments, setComments] = useState([]);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [isQuickCreateOpen, setIsQuickCreateOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('board');
  const [activityFilter, setActivityFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [focusMode, setFocusMode] = useState(false);
  const [smartSort, setSmartSort] = useState(true);
  const [isStandupOpen, setIsStandupOpen] = useState(false);
  const [standupCopyLabel, setStandupCopyLabel] = useState('Copy standup');

  const [loading, setLoading] = useState(true);
  const [issueCreating, setIssueCreating] = useState(false);
  const [sprintCreating, setSprintCreating] = useState(false);
  const [commentLoading, setCommentLoading] = useState(false);
  const [memberLoading, setMemberLoading] = useState(false);
  const [error, setError] = useState('');

  const projectMembers = useMemo(
    () => (project?.members || []).filter((member) => member?.user?._id),
    [project]
  );

  const currentMembership = useMemo(
    () => projectMembers.find((member) => member.user._id === user?.id),
    [projectMembers, user]
  );

  const canEdit = currentMembership ? ['admin', 'member'].includes(currentMembership.role) : false;
  const canManageMembers = currentMembership?.role === 'admin';

  const loadProjects = async () => {
    const { data } = await projectApi.list();
    setProjects(data.projects);
  };

  const refreshActivity = async () => {
    try {
      const { data } = await projectApi.listActivity(projectId, { limit: 120 });
      setActivities(data.activities || []);
    } catch {
      // Keep existing timeline if activity refresh fails.
    }
  };

  const loadWorkspace = async () => {
    setLoading(true);
    setError('');

    try {
      await loadProjects();

      const [projectRes, issuesRes, sprintRes, activityRes] = await Promise.all([
        projectApi.get(projectId),
        projectApi.listIssues(projectId),
        projectApi.listSprints(projectId),
        projectApi.listActivity(projectId, { limit: 120 })
      ]);

      setProject(projectRes.data.project);
      setIssues(issuesRes.data.issues.map(normalizeIssue));
      setSprints(sprintRes.data.sprints);
      setActivities(activityRes.data.activities || []);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [projectId]);

  useEffect(() => {
    const fetchComments = async () => {
      if (!selectedIssue?._id) {
        setComments([]);
        return;
      }

      try {
        const { data } = await issueApi.listComments(selectedIssue._id);
        setComments(data.comments);
      } catch {
        setComments([]);
      }
    };

    fetchComments();
  }, [selectedIssue?._id]);

  useEffect(() => {
    if (activeTab !== 'board' && showFilters) {
      setShowFilters(false);
    }
  }, [activeTab, showFilters]);

  const onProjectChange = (id) => {
    if (!id || id === projectId) {
      return;
    }
    navigate(`/projects/${id}`);
  };

  const onTopNavAction = (action) => {
    if (action === 'your-work' || action === 'projects') {
      navigate('/projects');
      return;
    }

    if (action === 'filters') {
      setActiveTab('board');
      setShowFilters((prev) => !prev);
      return;
    }

    if (action === 'dashboards') {
      setActiveTab('dashboard');
      return;
    }

    if (action === 'create') {
      if (!canEdit) {
        setError('You do not have permission to create issues in this project');
        return;
      }
      setIsQuickCreateOpen(true);
    }
  };

  const activeSprint = useMemo(
    () => sprints.find((sprint) => sprint.status === 'active') || null,
    [sprints]
  );

  const boardIssues = useMemo(() => {
    const lowerSearch = search.toLowerCase();

    return issues.filter((issue) => {
      const inScope = activeSprint
        ? issue.sprint?._id === activeSprint._id
        : issue.sprint === null || issue.sprint?._id === null;

      const matches =
        issue.title.toLowerCase().includes(lowerSearch) ||
        issue.key.toLowerCase().includes(lowerSearch);

      const matchesStatus = statusFilter ? issue.status === statusFilter : true;
      const matchesAssignee = assigneeFilter ? issue.assignee?._id === assigneeFilter : true;
      const matchesFocusMode = focusMode
        ? issue.status !== 'Done' && !['Low', 'Lowest'].includes(issue.priority)
        : true;

      return inScope && matches && matchesStatus && matchesAssignee && matchesFocusMode;
    });
  }, [issues, activeSprint, search, statusFilter, assigneeFilter, focusMode]);

  const sortedBoardIssues = useMemo(() => {
    if (!smartSort) {
      return boardIssues;
    }

    return [...boardIssues].sort(compareIssuesBySmartRank);
  }, [boardIssues, smartSort]);

  const boardIssuesByStatus = useMemo(
    () =>
      STATUS_COLUMNS.reduce((acc, status) => {
        acc[status] = sortedBoardIssues.filter((issue) => issue.status === status);
        return acc;
      }, {}),
    [sortedBoardIssues]
  );

  const backlogIssues = useMemo(() => issues.filter((issue) => !issue.sprint), [issues]);

  const issuesBySprint = useMemo(() => {
    const map = new Map();
    sprints.forEach((sprint) => map.set(sprint._id, []));

    issues.forEach((issue) => {
      if (issue.sprint?._id && map.has(issue.sprint._id)) {
        map.get(issue.sprint._id).push(issue);
      }
    });

    return map;
  }, [issues, sprints]);

  const applyIssueUpdate = (updatedIssue) => {
    setIssues((prev) => prev.map((issue) => (issue._id === updatedIssue._id ? normalizeIssue(updatedIssue) : issue)));
    setSelectedIssue((prev) => (prev?._id === updatedIssue._id ? normalizeIssue(updatedIssue) : prev));
  };

  const handleIssueCreate = async (payload) => {
    if (!canEdit) {
      return null;
    }

    setIssueCreating(true);
    setError('');

    try {
      const { data } = await projectApi.createIssue(projectId, payload);
      const createdIssue = normalizeIssue(data.issue);
      setIssues((prev) => [createdIssue, ...prev]);
      await refreshActivity();
      return createdIssue;
    } catch (err) {
      setError(apiErrorMessage(err));
      return null;
    } finally {
      setIssueCreating(false);
    }
  };

  const handleQuickCreate = async (payload) => {
    const createdIssue = await handleIssueCreate({
      ...payload,
      sprint: payload.sprint ?? activeSprint?._id ?? null
    });
    if (!createdIssue) {
      return null;
    }

    setIsQuickCreateOpen(false);
    setActiveTab('board');
    return createdIssue;
  };

  const handleIssueSave = async (draft) => {
    if (!canEdit) {
      return;
    }

    try {
      const { data } = await issueApi.update(draft._id, {
        title: draft.title,
        description: draft.description,
        type: draft.type,
        status: draft.status,
        priority: draft.priority,
        assignee: draft.assignee,
        sprint: draft.sprint,
        storyPoints: draft.storyPoints,
        labels: draft.labels
      });

      applyIssueUpdate(data.issue);
      setSelectedIssue(normalizeIssue(data.issue));
      await refreshActivity();
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  const handleIssueDelete = async (issue) => {
    if (!canEdit) {
      return;
    }

    const confirmed = window.confirm(`Delete ${issue.key}?`);
    if (!confirmed) {
      return;
    }

    try {
      await issueApi.delete(issue._id);
      setIssues((prev) => prev.filter((item) => item._id !== issue._id));
      setSelectedIssue(null);
      await refreshActivity();
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  const updateIssueField = async (issue, patch) => {
    if (!canEdit) {
      return;
    }

    try {
      const { data } = await issueApi.update(issue._id, patch);
      applyIssueUpdate(data.issue);
      await refreshActivity();
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  const handleDropToStatus = async (event, status) => {
    event.preventDefault();
    const issueId = event.dataTransfer.getData('text/plain');
    const issue = issues.find((item) => item._id === issueId);

    if (!issue || issue.status === status || !canEdit) {
      return;
    }

    await updateIssueField(issue, { status });
  };

  const handleDropToSprint = async (event, sprintId) => {
    event.preventDefault();
    const issueId = event.dataTransfer.getData('text/plain');
    const issue = issues.find((item) => item._id === issueId);

    if (!issue || !canEdit) {
      return;
    }

    const currentSprintId = issue.sprint?._id || null;
    if (currentSprintId === sprintId) {
      return;
    }

    await updateIssueField(issue, { sprint: sprintId });
  };

  const handleSprintCreate = async (payload) => {
    if (!canEdit) {
      return;
    }

    setSprintCreating(true);
    setError('');

    try {
      const { data } = await projectApi.createSprint(projectId, payload);
      setSprints((prev) => [data.sprint, ...prev]);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSprintCreating(false);
    }
  };

  const startSprint = async (sprint) => {
    if (!canEdit) {
      return;
    }

    try {
      const { data } = await sprintApi.start(sprint._id);
      setSprints((prev) => prev.map((item) => (item._id === sprint._id ? data.sprint : item)));
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  const completeSprint = async (sprint) => {
    if (!canEdit) {
      return;
    }

    const confirmed = window.confirm(`Complete sprint "${sprint.name}"?`);
    if (!confirmed) {
      return;
    }

    try {
      const { data } = await sprintApi.complete(sprint._id, { moveIncompleteToBacklog: true });
      setSprints((prev) => prev.map((item) => (item._id === sprint._id ? data.sprint : item)));
      await loadWorkspace();
    } catch (err) {
      setError(apiErrorMessage(err));
    }
  };

  const addComment = async (text) => {
    if (!selectedIssue) {
      return;
    }

    setCommentLoading(true);

    try {
      const { data } = await issueApi.addComment(selectedIssue._id, { body: text });
      setComments((prev) => [...prev, data.comment]);
      setIssues((prev) =>
        prev.map((item) =>
          item._id === selectedIssue._id
            ? {
                ...item,
                commentsCount: (item.commentsCount || 0) + 1
              }
            : item
        )
      );
      await refreshActivity();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setCommentLoading(false);
    }
  };

  const addMember = async (payload) => {
    if (!canManageMembers) {
      return;
    }

    setMemberLoading(true);
    try {
      const { data } = await projectApi.addMember(projectId, payload);
      setProject(data.project);
      await loadProjects();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setMemberLoading(false);
    }
  };

  const removeMember = async (userId) => {
    if (!canManageMembers) {
      return;
    }

    const confirmed = window.confirm('Remove this member from project?');
    if (!confirmed) {
      return;
    }

    setMemberLoading(true);
    try {
      const { data } = await projectApi.removeMember(projectId, userId);
      setProject(data.project);
      await loadProjects();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setMemberLoading(false);
    }
  };

  const boardCounts = useMemo(
    () =>
      issues.reduce(
        (acc, issue) => {
          acc[issue.status] = (acc[issue.status] || 0) + 1;
          return acc;
        },
        {
          'To Do': 0,
          'In Progress': 0,
          'In Review': 0,
          Done: 0
        }
      ),
    [issues]
  );

  const activeFilterCount = useMemo(
    () => [Boolean(search), Boolean(statusFilter), Boolean(assigneeFilter), focusMode].filter(Boolean).length,
    [search, statusFilter, assigneeFilter, focusMode]
  );

  const dashboardStats = useMemo(() => {
    const now = Date.now();
    const total = issues.length;
    const done = boardCounts.Done;
    const inProgress = boardCounts['In Progress'];
    const completion = total > 0 ? Math.round((done / total) * 100) : 0;
    const inSprint = activeSprint
      ? issues.filter((issue) => issue.sprint?._id === activeSprint._id).length
      : 0;
    const overdue = issues.filter(
      (issue) => issue.dueDate && issue.status !== 'Done' && new Date(issue.dueDate).getTime() < now
    ).length;
    const recentlyUpdated = issues.filter(
      (issue) => now - new Date(issue.updatedAt).getTime() <= 7 * 24 * 60 * 60 * 1000
    ).length;
    const doneThisWeek = activities.filter(
      (activity) =>
        activity.actionType === 'status_changed' &&
        activity.toStatus === 'Done' &&
        now - new Date(activity.createdAt).getTime() <= 7 * 24 * 60 * 60 * 1000
    ).length;

    const byType = ISSUE_TYPES.map((type) => ({
      type,
      count: issues.filter((issue) => issue.type === type).length
    }));

    const byPriority = PRIORITIES.map((priority) => ({
      priority,
      count: issues.filter((issue) => issue.priority === priority).length
    }));

    return {
      total,
      done,
      inProgress,
      completion,
      inSprint,
      overdue,
      recentlyUpdated,
      doneThisWeek,
      byType,
      byPriority
    };
  }, [issues, boardCounts, activeSprint, activities]);

  const focusQueue = useMemo(
    () =>
      issues
        .filter((issue) => issue.status !== 'Done')
        .sort(compareIssuesBySmartRank)
        .slice(0, 6),
    [issues]
  );

  const riskRadar = useMemo(() => {
    const now = Date.now();
    const scored = issues
      .filter((issue) => issue.status !== 'Done')
      .map((issue) => {
        const risk = analyzeIssueRisk(issue, now);
        return { ...issue, risk };
      })
      .sort((a, b) => b.risk.score - a.risk.score || compareIssuesBySmartRank(a, b));

    const criticalCount = scored.filter((issue) => issue.risk.score >= 6).length;
    const warningCount = scored.filter((issue) => issue.risk.score >= 3 && issue.risk.score < 6).length;

    return {
      criticalCount,
      warningCount,
      top: scored.slice(0, 6)
    };
  }, [issues]);

  const sprintForecast = useMemo(() => {
    if (!activeSprint) {
      return {
        hasActiveSprint: false
      };
    }

    const now = Date.now();
    const activeIssues = issues.filter((issue) => issue.sprint?._id === activeSprint._id);
    const remaining = activeIssues.filter((issue) => issue.status !== 'Done').length;
    const completedRecently = activities.filter(
      (activity) =>
        activity.actionType === 'status_changed' &&
        activity.toStatus === 'Done' &&
        now - new Date(activity.createdAt).getTime() <= 14 * 24 * 60 * 60 * 1000
    ).length;

    const velocityPerDay = completedRecently / 14;
    const daysToFinish = velocityPerDay > 0 ? remaining / velocityPerDay : null;
    const projectedEndDate = daysToFinish ? new Date(now + daysToFinish * 24 * 60 * 60 * 1000) : null;
    const confidence = clamp(Math.round(35 + completedRecently * 4 - remaining * 2), 20, 96);

    return {
      hasActiveSprint: true,
      sprintName: activeSprint.name,
      remaining,
      completedRecently,
      velocityPerDay,
      daysToFinish,
      projectedEndDate,
      confidence
    };
  }, [activeSprint, issues, activities]);

  const standupSummary = useMemo(() => {
    const now = Date.now();
    const dayWindow = 24 * 60 * 60 * 1000;
    const recentDone = activities
      .filter(
        (activity) =>
          activity.actionType === 'status_changed' &&
          activity.toStatus === 'Done' &&
          now - new Date(activity.createdAt).getTime() <= dayWindow
      )
      .slice(0, 6);
    const inProgressTouched = issues
      .filter((issue) => issue.status === 'In Progress' && now - new Date(issue.updatedAt).getTime() <= dayWindow)
      .sort(compareIssuesBySmartRank)
      .slice(0, 6);
    const blockers = riskRadar.top.filter((issue) => issue.risk.score >= 5).slice(0, 5);

    const lines = [`Standup Update - ${new Date().toLocaleDateString()}`, '', 'Done (last 24h):'];

    if (recentDone.length === 0) {
      lines.push('- No issues moved to Done in the last 24h.');
    } else {
      recentDone.forEach((item) => {
        lines.push(`- ${item.issueKey}: ${item.issueTitle}`);
      });
    }

    lines.push('', 'In Progress:');
    if (inProgressTouched.length === 0) {
      lines.push('- No active tasks touched in the last 24h.');
    } else {
      inProgressTouched.forEach((issue) => {
        lines.push(`- ${issue.key}: ${issue.title}`);
      });
    }

    lines.push('', 'Blockers / Risks:');
    if (blockers.length === 0) {
      lines.push('- No blockers detected by risk radar.');
    } else {
      blockers.forEach((issue) => {
        lines.push(`- ${issue.key}: ${issue.risk.tags.join(', ')}`);
      });
    }

    lines.push('');
    lines.push(
      `Forecast: ${sprintForecast.hasActiveSprint ? `${sprintForecast.remaining} issues remaining in ${sprintForecast.sprintName}` : 'No active sprint'}`
    );

    return lines.join('\n');
  }, [activities, issues, riskRadar.top, sprintForecast]);

  const activityHeadline = (activity) => {
    const actorName = activity.actor?.name || activity.actor?.email || 'Someone';

    if (activity.actionType === 'status_changed') {
      return `${actorName} moved ${activity.issueKey} from ${activity.fromStatus || 'Unknown'} to ${activity.toStatus || 'Unknown'}`;
    }

    if (activity.actionType === 'issue_created') {
      return `${actorName} created ${activity.issueKey}`;
    }

    if (activity.actionType === 'comment_added') {
      return `${actorName} commented on ${activity.issueKey}`;
    }

    if (activity.actionType === 'issue_deleted') {
      return `${actorName} deleted ${activity.issueKey}`;
    }

    return `${actorName} updated ${activity.issueKey}`;
  };

  const filteredActivities = useMemo(() => {
    if (activityFilter === 'status') {
      return activities.filter((activity) => activity.actionType === 'status_changed');
    }

    if (activityFilter === 'updates') {
      return activities.filter((activity) =>
        ['issue_created', 'issue_updated', 'issue_deleted'].includes(activity.actionType)
      );
    }

    if (activityFilter === 'comments') {
      return activities.filter((activity) => activity.actionType === 'comment_added');
    }

    return activities;
  }, [activities, activityFilter]);

  const activityKindLabel = (actionType) => {
    if (actionType === 'status_changed') {
      return 'Status';
    }

    if (actionType === 'comment_added') {
      return 'Comment';
    }

    if (actionType === 'issue_deleted') {
      return 'Deletion';
    }

    if (actionType === 'issue_created') {
      return 'Creation';
    }

    return 'Update';
  };

  const copyStandupToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(standupSummary);
      setStandupCopyLabel('Copied');
      window.setTimeout(() => setStandupCopyLabel('Copy standup'), 1800);
    } catch {
      setStandupCopyLabel('Copy failed');
      window.setTimeout(() => setStandupCopyLabel('Copy standup'), 1800);
    }
  };

  if (loading) {
    return (
      <div className="screen-center">
        <div className="loader" />
        <p>Loading project...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="screen-center">
        <p>{error || 'Project unavailable'}</p>
      </div>
    );
  }

  return (
    <AppShell
      user={user}
      projects={projects}
      currentProjectId={projectId}
      onProjectChange={onProjectChange}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onTopNavAction={onTopNavAction}
      activeTopNav={activeTab === 'dashboard' ? 'dashboards' : showFilters ? 'filters' : 'your-work'}
      quickSearchValue={search}
      onQuickSearchChange={setSearch}
      onLogout={() => {
        logout();
        navigate('/login');
      }}
      project={project}
    >
      <div className="page-header">
        <div>
          <div className="page-breadcrumbs">Projects / {project.key}</div>
          <h1>{project.name}</h1>
          <p>{project.description || 'No description'}</p>
        </div>
        <div className="header-metrics">
          {STATUS_COLUMNS.map((status) => (
            <div className="metric-pill" key={status}>
              {status}: <strong>{boardCounts[status]}</strong>
            </div>
          ))}
        </div>
      </div>

      {error ? <div className="form-error global-error">{error}</div> : null}

      {activeTab === 'board' ? (
        <section className="board-view">
          <div className="board-toolbar">
            <div className="board-toolbar-left">
              <input
                className="search-input"
                placeholder="Search issues"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <div className="board-sprint-pill">
                {activeSprint ? `Active sprint: ${activeSprint.name}` : 'No active sprint (showing backlog)'}
              </div>
            </div>
            <div className="board-toolbar-right">
              <span className="board-count-pill">{sortedBoardIssues.length} visible issues</span>
              {activeFilterCount > 0 ? (
                <span className="board-filter-pill">{activeFilterCount} active filters</span>
              ) : null}
              <button
                type="button"
                className={`ghost-btn ${focusMode ? 'is-active' : ''}`}
                onClick={() => setFocusMode((prev) => !prev)}
              >
                Focus mode
              </button>
              <button
                type="button"
                className={`ghost-btn ${smartSort ? 'is-active' : ''}`}
                onClick={() => setSmartSort((prev) => !prev)}
              >
                Smart sort
              </button>
              <button
                type="button"
                className={`ghost-btn ${showFilters ? 'is-active' : ''}`}
                onClick={() => setShowFilters((prev) => !prev)}
              >
                <FilterIcon className="icon-sm" />
                Filters
              </button>
              <button
                type="button"
                className="ghost-btn"
                disabled={activeFilterCount === 0}
                onClick={() => {
                  setSearch('');
                  setStatusFilter('');
                  setAssigneeFilter('');
                  setFocusMode(false);
                }}
              >
                Clear all
              </button>
            </div>
          </div>

          {showFilters ? (
            <div className="board-filters card">
              <label>
                Status
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                  <option value="">All statuses</option>
                  {STATUS_COLUMNS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Assignee
                <select value={assigneeFilter} onChange={(event) => setAssigneeFilter(event.target.value)}>
                  <option value="">All assignees</option>
                  {projectMembers.map((member) => (
                    <option key={member.user._id} value={member.user._id}>
                      {member.user.name}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className="ghost-btn"
                onClick={() => {
                  setStatusFilter('');
                  setAssigneeFilter('');
                }}
              >
                Clear filters
              </button>
            </div>
          ) : null}

          <div className="board-columns">
            {STATUS_COLUMNS.map((status) => {
              const columnIssues = boardIssuesByStatus[status] || [];

              return (
                <div
                  className="board-column"
                  key={status}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => handleDropToStatus(event, status)}
                >
                  <header>
                    <h3>{status}</h3>
                    <span>{columnIssues.length}</span>
                  </header>

                  <div className="column-scroll">
                    {columnIssues.map((issue) => (
                      <IssueCard key={issue._id} issue={issue} onOpen={setSelectedIssue} canDrag={canEdit} />
                    ))}
                    {columnIssues.length === 0 ? <p className="empty-hint">No issues</p> : null}
                  </div>
                </div>
              );
            })}
          </div>

        </section>
      ) : null}

      {activeTab === 'backlog' ? (
        <section className="backlog-view">
          <div className="backlog-main">
            <section className="card sprint-card" onDragOver={(event) => event.preventDefault()} onDrop={(event) => handleDropToSprint(event, null)}>
              <header className="sprint-header">
                <h3>Backlog</h3>
                <span>{backlogIssues.length}</span>
              </header>
              <div className="backlog-issue-list">
                {backlogIssues.map((issue) => (
                  <IssueCard key={issue._id} issue={issue} onOpen={setSelectedIssue} canDrag={canEdit} />
                ))}
                {backlogIssues.length === 0 ? <p className="empty-hint">Backlog is empty</p> : null}
              </div>
            </section>

            {sprints.map((sprint) => {
              const sprintIssues = issuesBySprint.get(sprint._id) || [];

              return (
                <section
                  className="card sprint-card"
                  key={sprint._id}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => handleDropToSprint(event, sprint._id)}
                >
                  <header className="sprint-header">
                    <div>
                      <h3>{sprint.name}</h3>
                      <p>{sprint.goal || 'No goal'}</p>
                    </div>
                    <div className="sprint-actions">
                      <span className={`status-chip status-${sprint.status}`}>{sprint.status}</span>
                      {sprint.status === 'planned' ? (
                        <button className="ghost-btn" onClick={() => startSprint(sprint)} disabled={!canEdit}>
                          Start
                        </button>
                      ) : null}
                      {sprint.status === 'active' ? (
                        <button className="ghost-btn" onClick={() => completeSprint(sprint)} disabled={!canEdit}>
                          Complete
                        </button>
                      ) : null}
                    </div>
                  </header>

                  <div className="backlog-issue-list">
                    {sprintIssues.map((issue) => (
                      <IssueCard key={issue._id} issue={issue} onOpen={setSelectedIssue} canDrag={canEdit} />
                    ))}
                    {sprintIssues.length === 0 ? <p className="empty-hint">No issues in sprint</p> : null}
                  </div>
                </section>
              );
            })}
          </div>

          <aside className="backlog-side">
            <CreateIssueForm
              members={projectMembers}
              onSubmit={handleIssueCreate}
              loading={issueCreating}
              defaultSprintId={activeSprint?._id || null}
              disabled={!canEdit}
            />
            <CreateSprintForm onSubmit={handleSprintCreate} loading={sprintCreating} disabled={!canEdit} />
          </aside>
        </section>
      ) : null}

      {activeTab === 'dashboard' ? (
        <section className="dashboard-view">
          <div className="dashboard-grid">
            <article className="card dashboard-stat">
              <span>Total issues</span>
              <strong>{dashboardStats.total}</strong>
              <small>Across board and backlog</small>
            </article>
            <article className="card dashboard-stat">
              <span>Done</span>
              <strong>{dashboardStats.done}</strong>
              <small>{dashboardStats.doneThisWeek} completed this week</small>
            </article>
            <article className="card dashboard-stat">
              <span>In progress</span>
              <strong>{dashboardStats.inProgress}</strong>
              <small>{dashboardStats.recentlyUpdated} touched this week</small>
            </article>
            <article className="card dashboard-stat">
              <span>Sprint completion</span>
              <strong>{dashboardStats.completion}%</strong>
              <small>{dashboardStats.inSprint} currently in sprint</small>
            </article>
            <article className="card dashboard-stat">
              <span>Overdue</span>
              <strong>{dashboardStats.overdue}</strong>
              <small>Open tasks past due date</small>
            </article>
            <article className="card dashboard-stat">
              <span>Project velocity</span>
              <strong>{dashboardStats.doneThisWeek}</strong>
              <small>Moved to Done in 7 days</small>
            </article>
          </div>

          <div className="dashboard-panels">
            <section className="card dashboard-table">
              <h3>Issues by type</h3>
              {dashboardStats.byType.map((item) => (
                <div className="dashboard-row" key={item.type}>
                  <span>{item.type}</span>
                  <strong>{item.count}</strong>
                </div>
              ))}
            </section>

            <section className="card dashboard-table">
              <h3>Issues by priority</h3>
              {dashboardStats.byPriority.map((item) => (
                <div className="dashboard-row" key={item.priority}>
                  <span>{item.priority}</span>
                  <strong>{item.count}</strong>
                </div>
              ))}
            </section>

            <section className="card dashboard-table activity-timeline-panel">
              <div className="dashboard-table-head">
                <h3>Activity timeline</h3>
                <div className="dashboard-table-actions">
                  <div className="activity-filter-tabs">
                    <button
                      type="button"
                      className={`activity-filter-tab ${activityFilter === 'all' ? 'active' : ''}`}
                      onClick={() => setActivityFilter('all')}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      className={`activity-filter-tab ${activityFilter === 'status' ? 'active' : ''}`}
                      onClick={() => setActivityFilter('status')}
                    >
                      Status
                    </button>
                    <button
                      type="button"
                      className={`activity-filter-tab ${activityFilter === 'updates' ? 'active' : ''}`}
                      onClick={() => setActivityFilter('updates')}
                    >
                      Updates
                    </button>
                    <button
                      type="button"
                      className={`activity-filter-tab ${activityFilter === 'comments' ? 'active' : ''}`}
                      onClick={() => setActivityFilter('comments')}
                    >
                      Comments
                    </button>
                  </div>
                  <button
                    type="button"
                    className="ghost-btn"
                    onClick={() => {
                      setStandupCopyLabel('Copy standup');
                      setIsStandupOpen(true);
                    }}
                  >
                    Generate standup
                  </button>
                </div>
              </div>
              {filteredActivities.length === 0 ? <p className="empty-hint">No activity yet</p> : null}
              {filteredActivities.length > 0 ? (
                <div className="activity-list">
                  {filteredActivities.map((activity) => {
                    const actorName = activity.actor?.name || activity.actor?.email || 'Someone';

                    return (
                      <article className="activity-item" key={activity._id}>
                        <div className="activity-avatar">{initialsFor(actorName)}</div>
                        <div className="activity-body">
                          <div className="activity-content">
                            <strong>{activityHeadline(activity)}</strong>
                            <p>{activity.details}</p>
                          </div>
                          {activity.actionType === 'status_changed' ? (
                            <div className="activity-status-path">
                              <span>{activity.fromStatus || 'Unknown'}</span>
                              <span aria-hidden="true">→</span>
                              <span>{activity.toStatus || 'Unknown'}</span>
                            </div>
                          ) : null}
                          <div className="activity-meta-line">
                            <span className={`activity-kind activity-kind-${activity.actionType}`}>
                              {activityKindLabel(activity.actionType)}
                            </span>
                            <span className="activity-time">
                              <ClockIcon className="icon-xs" />
                              {toRelativeTime(activity.createdAt)} · {toDateTime(activity.createdAt)}
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : null}
            </section>
          </div>

          <div className="innovation-grid">
            <section className="card innovation-panel">
              <div className="innovation-head">
                <h3>Sprint forecaster</h3>
                <span className="innovation-badge">Predictive</span>
              </div>
              {!sprintForecast.hasActiveSprint ? (
                <p className="empty-hint">Start a sprint to unlock completion forecasting and confidence.</p>
              ) : (
                <>
                  <div className="innovation-kpis">
                    <div>
                      <span>Remaining work</span>
                      <strong>{sprintForecast.remaining}</strong>
                    </div>
                    <div>
                      <span>Throughput/day</span>
                      <strong>{sprintForecast.velocityPerDay > 0 ? sprintForecast.velocityPerDay.toFixed(2) : '0.00'}</strong>
                    </div>
                    <div>
                      <span>Projected finish</span>
                      <strong>{sprintForecast.projectedEndDate ? toShortDate(sprintForecast.projectedEndDate) : 'Unknown'}</strong>
                    </div>
                    <div>
                      <span>Confidence</span>
                      <strong>{sprintForecast.confidence}%</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => {
                      setStandupCopyLabel('Copy standup');
                      setIsStandupOpen(true);
                    }}
                  >
                    Build standup update
                  </button>
                </>
              )}
            </section>

            <section className="card innovation-panel">
              <div className="innovation-head">
                <h3>Risk radar</h3>
                <span className="innovation-badge is-danger">{riskRadar.criticalCount} critical</span>
              </div>
              <p className="innovation-summary">
                {riskRadar.warningCount} medium-risk issues detected by stale updates, overdue dates, and ownership gaps.
              </p>
              <div className="innovation-list">
                {riskRadar.top.length === 0 ? <p className="empty-hint">No risks detected.</p> : null}
                {riskRadar.top.map((issue) => (
                  <article key={issue._id} className="innovation-row">
                    <div>
                      <strong>{issue.key}</strong>
                      <p>{issue.title}</p>
                      <div className="innovation-tags">
                        {issue.risk.tags.slice(0, 3).map((tag) => (
                          <span key={`${issue._id}-${tag}`}>{tag}</span>
                        ))}
                      </div>
                    </div>
                    <button type="button" className="ghost-btn" onClick={() => setSelectedIssue(normalizeIssue(issue))}>
                      Open
                    </button>
                  </article>
                ))}
              </div>
            </section>

            <section className="card innovation-panel">
              <div className="innovation-head">
                <h3>Focus queue</h3>
                <span className="innovation-badge is-neutral">Prioritized</span>
              </div>
              <p className="innovation-summary">Top tasks ranked by priority, deadline pressure, and freshness of updates.</p>
              <div className="innovation-list">
                {focusQueue.length === 0 ? <p className="empty-hint">No open work right now.</p> : null}
                {focusQueue.map((issue) => (
                  <article key={issue._id} className="innovation-row">
                    <div>
                      <strong>{issue.key}</strong>
                      <p>{issue.title}</p>
                    </div>
                    <button type="button" className="ghost-btn" onClick={() => setSelectedIssue(issue)}>
                      Open
                    </button>
                  </article>
                ))}
              </div>
            </section>
          </div>
        </section>
      ) : null}

      {activeTab === 'settings' ? (
        <SettingsPanel
          project={project}
          members={projectMembers}
          onAddMember={addMember}
          onRemoveMember={removeMember}
          loading={memberLoading}
          canManage={canManageMembers}
        />
      ) : null}

      <StandupModal
        open={isStandupOpen}
        onClose={() => setIsStandupOpen(false)}
        summary={standupSummary}
        onCopy={copyStandupToClipboard}
        copyLabel={standupCopyLabel}
      />

      <QuickCreateModal
        open={isQuickCreateOpen}
        onClose={() => setIsQuickCreateOpen(false)}
        members={projectMembers}
        onSubmit={handleQuickCreate}
        loading={issueCreating}
        canEdit={canEdit}
      />

      <IssueModal
        issue={selectedIssue}
        onClose={() => setSelectedIssue(null)}
        onDelete={handleIssueDelete}
        onSave={handleIssueSave}
        members={projectMembers}
        sprints={sprints}
        comments={comments}
        onComment={addComment}
        commentLoading={commentLoading}
        canEdit={canEdit}
      />
    </AppShell>
  );
};

export default ProjectPage;
