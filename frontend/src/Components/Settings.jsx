import { useState } from "react";
import {
  BellIcon,
  DatabaseIcon,
  SettingsIcon,
  SunIcon,
  TerminalIcon,
} from "./Icons";
import "./Settings.css";

const DEFAULT_SETTINGS = {
  workspaceName: "My Database",
  timezone: "Asia/Kolkata",
  fontSize: "14",
  autoSave: true,
  darkMode: true,
  notifications: true,
};

function Settings({ settings: externalSettings, onSettingsChange }) {
  const [localSettings, setLocalSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...(externalSettings || {}),
  }));
  const [message, setMessage] = useState("");

  const settings = externalSettings
    ? { ...DEFAULT_SETTINGS, ...externalSettings }
    : localSettings;

  const handleChange = (key, value) => {
    const next = { ...settings, [key]: value };
    setLocalSettings(next);
    onSettingsChange?.(next);
    setMessage("");
  };

  const handleSave = () => {
    try {
      localStorage.setItem("shadowbase_settings", JSON.stringify(settings));
      onSettingsChange?.(settings);
      setMessage("Settings saved successfully!");
    } catch {
      setMessage(
        "Unable to save settings. Browser storage may be full or unavailable."
      );
    }
  };

  const handleReset = () => {
    if (!window.confirm("Reset all workspace settings to their defaults?")) {
      return;
    }
    setLocalSettings(DEFAULT_SETTINGS);
    onSettingsChange?.(DEFAULT_SETTINGS);
    try {
      localStorage.setItem(
        "shadowbase_settings",
        JSON.stringify(DEFAULT_SETTINGS)
      );
      setMessage("Settings restored to default!");
    } catch {
      setMessage(
        "Defaults applied for this session, but could not be saved."
      );
    }
  };

  return (
    <div className="settings-page">
      <header className="settings-heading">
        <div>
          <div className="settings-breadcrumb">
            <span>Workspace</span>
            <span>/</span>
            <span>Settings</span>
          </div>
          <h1>Workspace Settings</h1>
          <p>Configure your ShadowBase identity, SQL editor defaults, and theme.</p>
        </div>

        <div className="settings-heading-icon">
          <SettingsIcon size={18} />
        </div>
      </header>

      <div className="settings-sections">
        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-icon">
              <DatabaseIcon size={16} />
            </div>
            <div>
              <h2>General</h2>
              <p>Configure workspace identity and regional preferences.</p>
            </div>
          </div>

          <div className="settings-grid">
            <div className="settings-field">
              <label htmlFor="workspaceName">Workspace Name</label>
              <input
                id="workspaceName"
                type="text"
                value={settings.workspaceName}
                maxLength={40}
                onChange={(e) => handleChange("workspaceName", e.target.value)}
                placeholder="Enter workspace name"
              />
              <small className="settings-help">
                {settings.workspaceName.length}/40 characters
              </small>
            </div>

            <div className="settings-field">
              <label htmlFor="timezone">Timezone</label>
              <select
                id="timezone"
                value={settings.timezone}
                onChange={(e) => handleChange("timezone", e.target.value)}
              >
                <option value="Asia/Kolkata">India Standard Time (IST)</option>
                <option value="UTC">Coordinated Universal Time (UTC)</option>
                <option value="America/New_York">Eastern Time</option>
                <option value="Europe/London">London Time</option>
              </select>
            </div>
          </div>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-icon">
              <TerminalIcon size={16} />
            </div>
            <div>
              <h2>SQL Editor</h2>
              <p>Adjust font sizing and local persistence behavior.</p>
            </div>
          </div>

          <div className="settings-field">
            <label htmlFor="fontSize">Editor Font Size</label>
            <select
              id="fontSize"
              value={settings.fontSize}
              onChange={(e) => handleChange("fontSize", e.target.value)}
            >
              {["12", "13", "14", "15", "16", "18"].map((size) => (
                <option key={size} value={size}>
                  {size} px
                </option>
              ))}
            </select>
          </div>

          <div className="settings-toggle-row">
            <div>
              <h3>Auto Save Scripts</h3>
              <p>Automatically persist saved SQL scripts in this browser.</p>
            </div>
            <label className="settings-switch">
              <input
                type="checkbox"
                checked={settings.autoSave}
                onChange={(e) => handleChange("autoSave", e.target.checked)}
              />
              <span className="settings-slider" />
            </label>
          </div>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-icon">
              <SunIcon size={16} />
            </div>
            <div>
              <h2>Appearance</h2>
              <p>Switch between dark carbon and light workspace themes.</p>
            </div>
          </div>

          <div className="settings-toggle-row">
            <div>
              <h3>Dark Mode</h3>
              <p>Low-glare dark palette tuned for extended SQL sessions.</p>
            </div>
            <label className="settings-switch">
              <input
                type="checkbox"
                checked={settings.darkMode}
                onChange={(e) => handleChange("darkMode", e.target.checked)}
              />
              <span className="settings-slider" />
            </label>
          </div>

          <div className="settings-theme-preview">
            <div
              className={`theme-preview-card ${
                settings.darkMode ? "preview-dark" : "preview-light"
              }`}
            >
              <div className="preview-bar">
                <span className="preview-dot" />
                <span className="preview-dot" />
                <span className="preview-dot" />
              </div>
              <div className="preview-line" />
              <div className="preview-line short" />
            </div>
            <span>
              {settings.darkMode
                ? "Dark theme active (also synced to SQL Editor)"
                : "Light theme active (also synced to SQL Editor)"}
            </span>
          </div>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-icon">
              <BellIcon size={16} />
            </div>
            <div>
              <h2>Notifications</h2>
              <p>Control workspace status alerts in the top bar.</p>
            </div>
          </div>

          <div className="settings-toggle-row">
            <div>
              <h3>Enable Notifications</h3>
              <p>Show helpful workspace feedback and status indicators.</p>
            </div>
            <label className="settings-switch">
              <input
                type="checkbox"
                checked={settings.notifications}
                onChange={(e) => handleChange("notifications", e.target.checked)}
              />
              <span className="settings-slider" />
            </label>
          </div>
        </section>
      </div>

      <div className="settings-actions">
        <button
          className="settings-reset-btn"
          onClick={handleReset}
          type="button"
        >
          Reset to Default
        </button>
        <button
          className="settings-save-btn"
          onClick={handleSave}
          type="button"
        >
          Save Changes
        </button>
      </div>

      {message && (
        <div
          className={`settings-message ${
            message.includes("Unable") || message.includes("could not")
              ? "error"
              : "success"
          }`}
          role="status"
        >
          {message}
        </div>
      )}
    </div>
  );
}

export default Settings;
