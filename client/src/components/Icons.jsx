const Svg = ({ children, className = '', viewBox = '0 0 24 24' }) => (
  <svg
    className={className}
    viewBox={viewBox}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    focusable="false"
  >
    {children}
  </svg>
);

export const JiraIcon = ({ className = 'icon-md' }) => (
  <Svg className={className} viewBox="0 0 24 24">
    <path d="M6.064 2.25a1.5 1.5 0 0 0-1.5 1.5v7.31a7.68 7.68 0 0 0 7.686 7.686h7.31a1.5 1.5 0 0 0 1.5-1.5V9.936a1.5 1.5 0 0 0-1.5-1.5h-6.54A6.956 6.956 0 0 1 6.064 1.48h0a.77.77 0 0 0 0 0v.77z" fill="#1868DB"/>
    <path d="M2.94 6.064a1.5 1.5 0 0 0-1.5 1.5v7.31a7.68 7.68 0 0 0 7.686 7.686h7.31a1.5 1.5 0 0 0 1.5-1.5v-7.31a1.5 1.5 0 0 0-1.5-1.5h-6.54A6.956 6.956 0 0 1 2.94 5.294v.77z" fill="#0C66E4"/>
  </Svg>
);

export const BoardIcon = ({ className = 'icon-sm' }) => (
  <Svg className={className}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
    <path d="M9 4.5v15M15 4.5v15" stroke="currentColor" strokeWidth="1.6" />
    <path d="M4.5 9.5h15M4.5 14.5h15" stroke="currentColor" strokeWidth="1.4" opacity="0.55" />
  </Svg>
);

export const BacklogIcon = ({ className = 'icon-sm' }) => (
  <Svg className={className}>
    <rect x="6.8" y="5" width="13" height="2.4" rx="1.2" fill="currentColor" />
    <rect x="6.8" y="10.8" width="13" height="2.4" rx="1.2" fill="currentColor" />
    <rect x="6.8" y="16.6" width="13" height="2.4" rx="1.2" fill="currentColor" />
    <circle cx="4.2" cy="6.2" r="1.2" fill="currentColor" />
    <circle cx="4.2" cy="12" r="1.2" fill="currentColor" />
    <circle cx="4.2" cy="17.8" r="1.2" fill="currentColor" />
  </Svg>
);

export const SettingsIcon = ({ className = 'icon-sm' }) => (
  <Svg className={className}>
    <path
      d="M11.98 3.5a1.7 1.7 0 0 1 1.66 1.34l.2.93a6.35 6.35 0 0 1 1.33.56l.86-.43a1.7 1.7 0 0 1 2.18.67l.4.69a1.7 1.7 0 0 1-.35 2.26l-.67.61a6.4 6.4 0 0 1 0 1.44l.67.61a1.7 1.7 0 0 1 .35 2.26l-.4.69a1.7 1.7 0 0 1-2.18.67l-.86-.43a6.35 6.35 0 0 1-1.33.56l-.2.93a1.7 1.7 0 0 1-1.66 1.34h-.8a1.7 1.7 0 0 1-1.66-1.34l-.2-.93a6.35 6.35 0 0 1-1.33-.56l-.86.43a1.7 1.7 0 0 1-2.18-.67l-.4-.69a1.7 1.7 0 0 1 .35-2.26l.67-.61a6.4 6.4 0 0 1 0-1.44l-.67-.61a1.7 1.7 0 0 1-.35-2.26l.4-.69a1.7 1.7 0 0 1 2.18-.67l.86.43c.42-.24.87-.43 1.33-.56l.2-.93A1.7 1.7 0 0 1 11.18 3.5h.8z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle cx="11.58" cy="12" r="2.5" fill="currentColor" />
  </Svg>
);

export const DashboardIcon = ({ className = 'icon-sm' }) => (
  <Svg className={className}>
    <rect x="4" y="4" width="16" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
    <path d="M8 15v-3M12 15V9M16 15v-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M7 18h10" stroke="currentColor" strokeWidth="1.4" opacity="0.6" />
  </Svg>
);

export const SearchIcon = ({ className = 'icon-sm' }) => (
  <Svg className={className}>
    <circle cx="10.8" cy="10.8" r="5.7" stroke="currentColor" strokeWidth="1.8" />
    <path d="M15.2 15.2L19.5 19.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </Svg>
);

export const FilterIcon = ({ className = 'icon-sm' }) => (
  <Svg className={className}>
    <path d="M4.5 6h15l-6.1 6.8v4.8l-2.8-1.7v-3.1L4.5 6z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </Svg>
);

export const PlusIcon = ({ className = 'icon-sm' }) => (
  <Svg className={className}>
    <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

export const MoonIcon = ({ className = 'icon-sm' }) => (
  <Svg className={className}>
    <path
      d="M14.2 4.3a7.8 7.8 0 1 0 5.5 11 7 7 0 1 1-5.5-11z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const SunIcon = ({ className = 'icon-sm' }) => (
  <Svg className={className}>
    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
    <path
      d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M5.9 5.9l1.6 1.6M16.5 16.5l1.6 1.6M18.1 5.9l-1.6 1.6M7.5 16.5l-1.6 1.6"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </Svg>
);

export const CommentIcon = ({ className = 'icon-sm' }) => (
  <Svg className={className}>
    <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4.2A2.5 2.5 0 0 1 4 13.5v-7z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </Svg>
);

export const CalendarIcon = ({ className = 'icon-sm' }) => (
  <Svg className={className}>
    <rect x="4" y="5.5" width="16" height="14" rx="2.2" stroke="currentColor" strokeWidth="1.6" />
    <path d="M8 4v3M16 4v3M4 9h16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="8.5" cy="12.5" r="1" fill="currentColor" />
    <circle cx="12" cy="12.5" r="1" fill="currentColor" />
    <circle cx="15.5" cy="12.5" r="1" fill="currentColor" />
  </Svg>
);

export const ClockIcon = ({ className = 'icon-sm' }) => (
  <Svg className={className}>
    <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.7" />
    <path d="M12 7.8v4.8l3.1 1.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const issueTypeConfig = {
  Story: {
    color: '#216E4E',
    shape: 'story'
  },
  Task: {
    color: '#0C66E4',
    shape: 'task'
  },
  Bug: {
    color: '#AE2A19',
    shape: 'bug'
  },
  Epic: {
    color: '#7E4DBF',
    shape: 'epic'
  },
  'Sub-task': {
    color: '#5E6C84',
    shape: 'subtask'
  }
};

export const IssueTypeIcon = ({ type, className = 'icon-xs' }) => {
  const config = issueTypeConfig[type] || issueTypeConfig.Task;

  if (config.shape === 'story') {
    return (
      <Svg className={className}>
        <rect x="4" y="4" width="16" height="16" rx="3" fill={config.color} />
        <path d="M8 12h8" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </Svg>
    );
  }

  if (config.shape === 'bug') {
    return (
      <Svg className={className}>
        <circle cx="12" cy="13" r="4" fill={config.color} />
        <path d="M9 9L7 7M15 9l2-2M8 13H5m11 0h3M9 17l-2 2m8-2 2 2M12 9V6" stroke={config.color} strokeWidth="1.6" strokeLinecap="round" />
      </Svg>
    );
  }

  if (config.shape === 'epic') {
    return (
      <Svg className={className}>
        <path d="M12 4l7 8-7 8-7-8 7-8z" fill={config.color} />
      </Svg>
    );
  }

  if (config.shape === 'subtask') {
    return (
      <Svg className={className}>
        <rect x="5" y="5" width="14" height="14" rx="3" fill={config.color} />
        <path d="M8.5 9.5h7M8.5 12h7M8.5 14.5h4" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
      </Svg>
    );
  }

  return (
    <Svg className={className}>
      <rect x="4" y="4" width="16" height="16" rx="3" fill={config.color} />
      <path d="M8.5 8.5h7v7h-7z" stroke="#fff" strokeWidth="1.5" />
    </Svg>
  );
};
