
import { useState } from "react";
import "./Settings.css";

const defaultSettings = {
  workspaceName: "My Database",
  timezone: "Asia/Kolkata",
  fontSize: "14",
  autoSave: true,
  darkMode: true,
  notifications: true,
};

function Settings({ onWorkspaceNameChange }) {
  const [settings, setSettings] = useState(() => {
    try {
      const savedSettings = localStorage.getItem(
        "shadowbase_settings"
      );

      return savedSettings
        ? { ...defaultSettings, ...JSON.parse(savedSettings) }
        : defaultSettings;
    } catch {
      return defaultSettings;
    }
  });

  const [message, setMessage] = useState("");

  const handleChange = (key, value) => {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setMessage("");
  };

  const handleSave = () => {
    try {
      localStorage.setItem(
        "shadowbase_settings",
        JSON.stringify(settings)
      );

      if (onWorkspaceNameChange) {
        onWorkspaceNameChange(settings.workspaceName);
      }

      setMessage("Settings saved successfully!");
    } catch {
      setMessage("Unable to save settings. Please try again.");
    }
  };

  const handleReset = () => {
    const confirmReset = window.confirm(
      "Are you sure you want to reset all settings?"
    );

    if (!confirmReset) return;

    setSettings(defaultSettings);

    localStorage.removeItem("shadowbase_settings");

    if (onWorkspaceNameChange) {
      onWorkspaceNameChange(defaultSettings.workspaceName);
    }

    setMessage("Settings restored to default!");
  };

  return (
    <div className="settings-page">

      {/* Page Heading */}
      <div className="settings-heading">
        <div>
          <span className="settings-eyebrow">
            PREFERENCES
          </span>

          <h1>Settings</h1>

          <p>
            Manage your workspace and application preferences.
          </p>
        </div>

        <div className="settings-heading-icon">
          ⚙
        </div>
      </div>

      {/* General Settings */}
      <section className="settings-card">
        <div className="settings-card-heading">
          <div className="settings-icon purple">◈</div>

          <div>
            <h2>General Settings</h2>
            <p>Configure your workspace information.</p>
          </div>
        </div>

        <div className="settings-field">
          <label htmlFor="workspaceName">
            Workspace Name
          </label>

          <input
            id="workspaceName"
            type="text"
            value={settings.workspaceName}
            onChange={(e) =>
              handleChange("workspaceName", e.target.value)
            }
            placeholder="Enter workspace name"
            maxLength={40}
          />
        </div>

        <div className="settings-field">
          <label htmlFor="timezone">Timezone</label>

          <select
            id="timezone"
            value={settings.timezone}
            onChange={(e) =>
              handleChange("timezone", e.target.value)
            }
          >
            <option value="Asia/Kolkata">
              India Standard Time (IST)
            </option>

            <option value="UTC">
              Coordinated Universal Time (UTC)
            </option>

            <option value="America/New_York">
              Eastern Time
            </option>

            <option value="Europe/London">
              London Time
            </option>
          </select>
        </div>
      </section>

      {/* Editor Preferences */}
      <section className="settings-card">
        <div className="settings-card-heading">
          <div className="settings-icon blue">⌘</div>

          <div>
            <h2>Editor Preferences</h2>
            <p>Customize your SQL editor experience.</p>
          </div>
        </div>

        <div className="settings-field">
          <label htmlFor="fontSize">
            Editor Font Size
          </label>

          <select
            id="fontSize"
            value={settings.fontSize}
            onChange={(e) =>
              handleChange("fontSize", e.target.value)
            }
          >
            <option value="12">12 px</option>
            <option value="13">13 px</option>
            <option value="14">14 px</option>
            <option value="15">15 px</option>
            <option value="16">16 px</option>
            <option value="18">18 px</option>
          </select>
        </div>

        <div className="settings-toggle-row">
          <div>
            <h3>Auto Save Preference</h3>
            <p>
              Save your editor preference automatically.
            </p>
          </div>

          <label className="settings-switch">
            <input
              type="checkbox"
              checked={settings.autoSave}
              onChange={(e) =>
                handleChange("autoSave", e.target.checked)
              }
            />

            <span className="settings-slider"></span>
          </label>
        </div>
      </section>

      {/* Appearance */}
      <section className="settings-card">
        <div className="settings-card-heading">
          <div className="settings-icon pink">◐</div>

          <div>
            <h2>Appearance</h2>
            <p>Manage your visual preferences.</p>
          </div>
        </div>

        <div className="settings-toggle-row">
          <div>
            <h3>Dark Mode</h3>
            <p>
              Keep the ShadowBase dark interface enabled.
            </p>
          </div>

          <label className="settings-switch">
            <input
              type="checkbox"
              checked={settings.darkMode}
              onChange={(e) =>
                handleChange("darkMode", e.target.checked)
              }
            />

            <span className="settings-slider"></span>
          </label>
        </div>
      </section>

      {/* Notifications */}
      <section className="settings-card">
        <div className="settings-card-heading">
          <div className="settings-icon orange">♧</div>

          <div>
            <h2>Notifications</h2>
            <p>
              Manage your application notification preference.
            </p>
          </div>
        </div>

        <div className="settings-toggle-row">
          <div>
            <h3>Enable Notifications</h3>
            <p>
              Enable application notification preferences.
            </p>
          </div>

          <label className="settings-switch">
            <input
              type="checkbox"
              checked={settings.notifications}
              onChange={(e) =>
                handleChange("notifications", e.target.checked)
              }
            />

            <span className="settings-slider"></span>
          </label>
        </div>
      </section>

      {/* Action Buttons */}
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

      {/* Status Message */}
      {message && (
        <div
          className={`settings-message ${
            message.includes("Unable") ? "error" : "success"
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