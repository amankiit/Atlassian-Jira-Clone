import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  BacklogIcon,
  BoardIcon,
  DashboardIcon,
  FilterIcon,
  JiraIcon,
  PlusIcon,
  SearchIcon,
  SettingsIcon
} from './Icons';
import ThemeToggleButton from './ThemeToggleButton';

const AppShell = ({
  user,
  projects,
  currentProjectId,
  onProjectChange,
  activeTab,
  onTabChange,
  onTopNavAction,
  onLogout,
  project,
  activeTopNav = 'projects',
  quickSearchValue = '',
  onQuickSearchChange,
  children
}) => {
  const quickSearchRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (event) => {
      const activeElement = document.activeElement;
      const tagName = activeElement?.tagName?.toLowerCase();
      const typingInInput =
        tagName === 'input' || tagName === 'textarea' || activeElement?.getAttribute('contenteditable') === 'true';

      if (typingInInput) {
        return;
      }

      const isQuickSearchShortcut = event.key === '/' || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k');

      if (isQuickSearchShortcut) {
        event.preventDefault();
        quickSearchRef.current?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="top-nav-left">
          <Link to="/projects" className="brand-link">
            <span className="brand-badge"><JiraIcon className="icon-md" /></span>
            <span>Jira</span>
          </Link>

          <nav className="top-nav-menu">
            <button
              type="button"
              className={`top-menu-item ${activeTopNav === 'your-work' ? 'active' : ''}`}
              onClick={() => onTopNavAction?.('your-work')}
            >
              Your work
            </button>
            <button
              type="button"
              className={`top-menu-item ${activeTopNav === 'projects' ? 'active' : ''}`}
              onClick={() => onTopNavAction?.('projects')}
            >
              Projects
            </button>
            <button
              type="button"
              className={`top-menu-item ${activeTopNav === 'filters' ? 'active' : ''}`}
              onClick={() => onTopNavAction?.('filters')}
            >
              <FilterIcon className="icon-sm" />
              Filters
            </button>
            <button
              type="button"
              className={`top-menu-item ${activeTopNav === 'dashboards' ? 'active' : ''}`}
              onClick={() => onTopNavAction?.('dashboards')}
            >
              Dashboards
            </button>
          </nav>

          <div className="top-search">
            <SearchIcon className="icon-sm" />
            <input
              ref={quickSearchRef}
              value={quickSearchValue}
              onChange={(event) => onQuickSearchChange?.(event.target.value)}
              placeholder="Search issues, keys, and summaries"
            />
            <span className="top-search-kbd">/</span>
          </div>

          <select
            className="project-switcher"
            value={currentProjectId || ''}
            onChange={(event) => onProjectChange(event.target.value)}
          >
            <option value="">Select project</option>
            {projects.map((item) => (
              <option key={item._id} value={item._id}>
                {item.key} · {item.name}
              </option>
            ))}
          </select>
        </div>

        <div className="top-nav-right">
          <ThemeToggleButton />
          <button type="button" className="primary-btn create-btn" onClick={() => onTopNavAction?.('create')}>
            <PlusIcon className="icon-sm" />
            Create
          </button>
          <div className="user-pill">{user?.name || user?.email}</div>
          <button type="button" className="ghost-btn" onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <div className="sidebar-title">Project</div>
          <div className="sidebar-project-name">{project ? `${project.key} · ${project.name}` : 'No project selected'}</div>

          <nav className="sidebar-nav">
            <button
              className={`nav-item ${activeTab === 'board' ? 'active' : ''}`}
              onClick={() => onTabChange('board')}
            >
              <span className="nav-item-icon"><BoardIcon /></span>
              <span>Board</span>
            </button>
            <button
              className={`nav-item ${activeTab === 'backlog' ? 'active' : ''}`}
              onClick={() => onTabChange('backlog')}
            >
              <span className="nav-item-icon"><BacklogIcon /></span>
              <span>Backlog</span>
            </button>
            <button
              className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => onTabChange('settings')}
            >
              <span className="nav-item-icon"><SettingsIcon /></span>
              <span>Project Settings</span>
            </button>
            <button
              className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => onTabChange('dashboard')}
            >
              <span className="nav-item-icon"><DashboardIcon /></span>
              <span>Dashboard</span>
            </button>
          </nav>
        </aside>

        <main className="main-content">{children}</main>
      </div>
    </div>
  );
};

export default AppShell;
