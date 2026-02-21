import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { projectApi } from '../api/jiraApi';
import { apiErrorMessage } from '../api/http';
import { useAuth } from '../context/AuthContext';
import ThemeToggleButton from '../components/ThemeToggleButton';

const initialForm = { name: '', key: '', description: '' };

const ProjectsPage = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(initialForm);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState('');

  const loadProjects = async () => {
    setLoading(true);
    setError('');

    try {
      const { data } = await projectApi.list();
      setProjects(data.projects);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const sortedProjects = useMemo(
    () => [...projects].sort((a, b) => a.name.localeCompare(b.name)),
    [projects]
  );

  const filteredProjects = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) {
      return sortedProjects;
    }

    return sortedProjects.filter((project) =>
      `${project.key} ${project.name} ${project.description || ''}`.toLowerCase().includes(value)
    );
  }, [sortedProjects, query]);

  const createProject = async (event) => {
    event.preventDefault();
    setCreating(true);
    setError('');

    try {
      const payload = {
        ...form,
        key: form.key.toUpperCase()
      };
      const { data } = await projectApi.create(payload);
      setForm(initialForm);
      navigate(`/projects/${data.project._id}`);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="projects-page">
      <header className="projects-header">
        <div>
          <div className="page-breadcrumbs">Projects / Browse</div>
          <h1>Your projects</h1>
        </div>
        <div className="projects-header-actions">
          <ThemeToggleButton />
          <button className="ghost-btn" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      <div className="projects-grid">
        <section className="projects-panel">
          <h2>Open project</h2>
          <div className="projects-toolbar">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search projects by key or name"
            />
            <span className="projects-count">{filteredProjects.length} visible</span>
          </div>
          {loading ? <p>Loading projects...</p> : null}
          {!loading && sortedProjects.length === 0 ? <p>No projects yet.</p> : null}

          <div className="projects-list">
            {filteredProjects.map((project) => (
              <button
                type="button"
                className="project-item"
                key={project._id}
                onClick={() => navigate(`/projects/${project._id}`)}
              >
                <div className="project-key">{project.key}</div>
                <div>
                  <div className="project-name">{project.name}</div>
                  <div className="project-description">{project.description || 'No description'}</div>
                </div>
              </button>
            ))}
            {!loading && filteredProjects.length === 0 ? <p>No projects match your search.</p> : null}
          </div>
        </section>

        <section className="projects-panel">
          <h2>Create project</h2>

          <form className="project-create-form" onSubmit={createProject}>
            <label>
              Name
              <input
                value={form.name}
                onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                required
              />
            </label>

            <label>
              Key (2-10 chars)
              <input
                value={form.key}
                onChange={(event) =>
                  setForm((prev) => ({
                    ...prev,
                    key: event.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 10)
                  }))
                }
                required
              />
            </label>

            <label>
              Description
              <textarea
                rows={4}
                value={form.description}
                onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              />
            </label>

            {error ? <div className="form-error">{error}</div> : null}

            <button className="primary-btn" disabled={creating}>
              {creating ? 'Creating...' : 'Create project'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};

export default ProjectsPage;
