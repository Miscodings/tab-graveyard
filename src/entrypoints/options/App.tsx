import React, { useEffect, useState, useCallback } from 'react';
import { getSettings, saveSettings } from '../../lib/storage/settings';
import { deleteAllTabs } from '../../lib/db/tabs';
import { clearAllClusters } from '../../lib/db/clusters';
import type { Settings } from '../../shared/types';
import { DEFAULT_SETTINGS } from '../../shared/constants';

export default function App() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);
  const [domainInput, setDomainInput] = useState('');
  const [clearConfirm, setClearConfirm] = useState(false);

  useEffect(() => {
    getSettings().then(setSettings);
  }, []);

  const update = useCallback(
    async (patch: Partial<Settings>) => {
      const updated = await saveSettings(patch);
      setSettings(updated);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    },
    [],
  );

  const addDomain = useCallback(async () => {
    const domain = domainInput.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
    if (!domain || settings.excludedDomains.includes(domain)) return;
    await update({ excludedDomains: [...settings.excludedDomains, domain] });
    setDomainInput('');
  }, [domainInput, settings.excludedDomains, update]);

  const removeDomain = useCallback(
    async (domain: string) => {
      await update({ excludedDomains: settings.excludedDomains.filter(d => d !== domain) });
    },
    [settings.excludedDomains, update],
  );

  const clearAll = useCallback(async () => {
    await deleteAllTabs();
    await clearAllClusters();
    setClearConfirm(false);
  }, []);

  return (
    <div className="options-page">
      <header className="options-header">
        <span className="logo">🦴</span>
        <div>
          <h1>Tab Graveyard</h1>
          <p className="subtitle">Settings</p>
        </div>
        {saved && <span className="saved-badge">Saved ✓</span>}
      </header>

      <div className="options-body">
        {/* Archival */}
        <Section title="Archival" icon="📦">
          <Field
            label="Archive tabs inactive for"
            description="Tabs you haven't visited in this many days will be silently archived."
          >
            <div className="input-with-unit">
              <input
                type="number"
                min="1"
                max="365"
                value={settings.staleDays}
                onChange={e => update({ staleDays: Number(e.target.value) })}
                className="number-input"
              />
              <span>days</span>
            </div>
          </Field>

          <Field
            label="Auto-archive"
            description="Automatically archive stale tabs in the background."
          >
            <Toggle
              value={settings.autoArchive}
              onChange={v => update({ autoArchive: v })}
            />
          </Field>
        </Section>

        {/* Ghost Engine */}
        <Section title="Ghost Engine" icon="👻">
          <Field
            label="Similarity threshold"
            description={`Show a ghost banner when an archived tab is ${Math.round(settings.ghostThreshold * 100)}%+ similar to your current page.`}
          >
            <div className="slider-with-value">
              <input
                type="range"
                min="0.5"
                max="0.99"
                step="0.01"
                value={settings.ghostThreshold}
                onChange={e => update({ ghostThreshold: parseFloat(e.target.value) })}
                className="slider"
              />
              <span className="slider-value">{Math.round(settings.ghostThreshold * 100)}%</span>
            </div>
          </Field>
        </Section>

        {/* Clustering */}
        <Section title="Clustering" icon="🔮">
          <Field
            label="Maximum clusters"
            description="AI organizes your archived tabs into at most this many topic groups."
          >
            <div className="input-with-unit">
              <input
                type="number"
                min="2"
                max="20"
                value={settings.maxClusters}
                onChange={e => update({ maxClusters: Number(e.target.value) })}
                className="number-input"
              />
              <span>clusters</span>
            </div>
          </Field>
        </Section>

        {/* Notifications */}
        <Section title="Notifications" icon="🔔">
          <Field
            label="Weekly digest"
            description="Every week, get a notification showing how many tabs you archived (and never needed)."
          >
            <Toggle
              value={settings.weeklyDigest}
              onChange={v => update({ weeklyDigest: v })}
            />
          </Field>
        </Section>

        {/* Excluded domains */}
        <Section title="Excluded Domains" icon="🚫">
          <p className="section-note">
            Tabs from these domains will never be auto-archived. Supports wildcards like <code>*.example.com</code>.
          </p>
          <div className="domain-input-row">
            <input
              type="text"
              placeholder="example.com or *.example.com"
              value={domainInput}
              onChange={e => setDomainInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addDomain()}
              className="text-input"
            />
            <button className="add-btn" onClick={addDomain}>Add</button>
          </div>
          <div className="domain-tags">
            {settings.excludedDomains.map(domain => (
              <span key={domain} className="domain-tag">
                {domain}
                <button onClick={() => removeDomain(domain)}>×</button>
              </span>
            ))}
            {settings.excludedDomains.length === 0 && (
              <span className="no-exclusions">No excluded domains</span>
            )}
          </div>
        </Section>

        {/* Danger Zone */}
        <Section title="Danger Zone" icon="⚠️" danger>
          <Field
            label="Clear all archived tabs"
            description="Permanently delete every archived tab and cluster. This cannot be undone."
          >
            {clearConfirm ? (
              <div className="confirm-row">
                <span className="confirm-text">Are you sure?</span>
                <button className="danger-btn" onClick={clearAll}>Yes, delete all</button>
                <button className="cancel-btn" onClick={() => setClearConfirm(false)}>Cancel</button>
              </div>
            ) : (
              <button className="danger-btn" onClick={() => setClearConfirm(true)}>
                Clear All
              </button>
            )}
          </Field>
        </Section>
      </div>
    </div>
  );
}

function Section({
  title,
  icon,
  children,
  danger,
}: {
  title: string;
  icon: string;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <section className={`options-section ${danger ? 'options-section--danger' : ''}`}>
      <h2 className="section-title">
        <span>{icon}</span> {title}
      </h2>
      <div className="section-body">{children}</div>
    </section>
  );
}

function Field({
  label,
  description,
  children,
}: {
  label: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="field">
      <div className="field-text">
        <span className="field-label">{label}</span>
        <span className="field-description">{description}</span>
      </div>
      <div className="field-control">{children}</div>
    </div>
  );
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      className={`toggle ${value ? 'toggle--on' : ''}`}
      onClick={() => onChange(!value)}
      role="switch"
      aria-checked={value}
    >
      <span className="toggle-thumb" />
    </button>
  );
}
