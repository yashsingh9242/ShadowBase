import { useEffect, useState } from "react";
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
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, ...(externalSettings || {}) }));
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (externalSettings) setSettings({ ...DEFAULT_SETTINGS, ...externalSettings });
  }, [externalSettings]);

  const handleChange = (key, value) => {
    const next = { ...settings, [key]: value };
    setSettings(next);
    onSettingsChange?.(next);
    setMessage("");
  };

  const handleSave = () => {
    try {
      localStorage.setItem("shadowbase_settings", JSON.stringify(settings));
      onSettingsChange?.(settings);
      setMessage("Settings saved successfully!");
    } catch {
      setMessage("Unable to save settings. Browser storage may be full or unavailable.");
    }
  };

  const handleReset = () => {
    if (!window.confirm("Reset all workspace settings to their defaults?")) return;
    setSettings(DEFAULT_SETTINGS);
    onSettingsChange?.(DEFAULT_SETTINGS);
    try {
      localStorage.setItem("shadowbase_settings", JSON.stringify(DEFAULT_SETTINGS));
      setMessage("Settings restored to default!");
    } catch {
      setMessage("Defaults applied for this session, but could not be saved.");
    }
  };

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <div>
          <span className="settings-eyebrow">PREFERENCES</span>
          <h1>Settings</h1>
          <p>Personalize your ShadowBase workspace and editor experience.</p>
        </div>
        <div className="settings-heading-icon">⚙</div>
      </div>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div className="settings-icon purple">◈</div>
          <div><h2>General Settings</h2><p>Configure workspace identity and regional preferences.</p></div>
        </div>
        <div className="settings-field">
          <label htmlFor="workspaceName">Workspace Name</label>
          <input id="workspaceName" type="text" value={settings.workspaceName} maxLength={40}
            onChange={(e) => handleChange("workspaceName", e.target.value)} placeholder="Enter workspace name" />
          <small className="settings-help">{settings.workspaceName.length}/40 characters</small>
        </div>
        <div className="settings-field">
          <label htmlFor="timezone">Timezone</label>
          <select id="timezone" value={settings.timezone} onChange={(e) => handleChange("timezone", e.target.value)}>
            <option value="Asia/Kolkata">India Standard Time (IST)</option>
            <option value="UTC">Coordinated Universal Time (UTC)</option>
            <option value="America/New_York">Eastern Time</option>
            <option value="Europe/London">London Time</option>
          </select>
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div className="settings-icon blue">⌘</div>
          <div><h2>Editor Preferences</h2><p>Adjust the SQL editor to your workflow.</p></div>
        </div>
        <div className="settings-field">
          <label htmlFor="fontSize">Editor Font Size</label>
          <select id="fontSize" value={settings.fontSize} onChange={(e) => handleChange("fontSize", e.target.value)}>
            {["12", "13", "14", "15", "16", "18"].map((size) => <option key={size} value={size}>{size} px</option>)}
          </select>
        </div>
        <div className="settings-toggle-row">
          <div><h3>Auto Save Preference</h3><p>Persist saved SQL scripts and workspace activity in this browser.</p></div>
          <label className="settings-switch"><input type="checkbox" checked={settings.autoSave} onChange={(e) => handleChange("autoSave", e.target.checked)} /><span className="settings-slider"></span></label>
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div className="settings-icon pink">◐</div>
          <div><h2>Appearance</h2><p>Choose the visual theme for your workspace.</p></div>
        </div>
        <div className="settings-toggle-row">
          <div><h3>Dark Mode</h3><p>Use the dark interface designed for long SQL sessions.</p></div>
          <label className="settings-switch"><input type="checkbox" checked={settings.darkMode} onChange={(e) => handleChange("darkMode", e.target.checked)} /><span className="settings-slider"></span></label>
        </div>
        <div className="settings-theme-preview">
          <div className={`theme-preview-card ${settings.darkMode ? "preview-dark" : "preview-light"}`}>
            <span className="preview-dot"></span><span className="preview-dot"></span><span className="preview-dot"></span>
            <div className="preview-line"></div><div className="preview-line short"></div>
          </div>
          <span>{settings.darkMode ? "Dark theme selected" : "Light theme selected"}</span>
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div className="settings-icon orange">♧</div>
          <div><h2>Notifications</h2><p>Manage in-app notification preferences.</p></div>
        </div>
        <div className="settings-toggle-row">
          <div><h3>Enable Notifications</h3><p>Show helpful workspace feedback and status messages.</p></div>
          <label className="settings-switch"><input type="checkbox" checked={settings.notifications} onChange={(e) => handleChange("notifications", e.target.checked)} /><span className="settings-slider"></span></label>
        </div>
      </section>

      <div className="settings-actions">
        <button className="settings-reset-btn" onClick={handleReset} type="button">Reset to Default</button>
        <button className="settings-save-btn" onClick={handleSave} type="button">Save Changes</button>
      </div>
      {message && <div className={`settings-message ${message.includes("Unable") || message.includes("could not") ? "error" : "success"}`} role="status">{message}</div>}
    </div>
  );
}

export default Settings;