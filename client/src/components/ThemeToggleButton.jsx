import { MoonIcon, SunIcon } from './Icons';
import { useTheme } from '../context/ThemeContext';

const ThemeToggleButton = ({ className = 'ghost-btn theme-toggle-btn' }) => {
  const { isDark, toggleTheme } = useTheme();
  const nextLabel = isDark ? 'light' : 'dark';

  return (
    <button
      type="button"
      className={className}
      onClick={toggleTheme}
      aria-label={`Switch to ${nextLabel} mode`}
      title={`Switch to ${nextLabel} mode`}
    >
      {isDark ? <SunIcon className="icon-sm" /> : <MoonIcon className="icon-sm" />}
      <span>{isDark ? 'Light' : 'Dark'}</span>
    </button>
  );
};

export default ThemeToggleButton;
