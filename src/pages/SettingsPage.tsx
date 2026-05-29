import { BellRing, ShieldCheck } from 'lucide-react'
import { useState } from 'react'

import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'

export default function SettingsPage() {
  const [preferences, setPreferences] = useState({
    deadlineReminders: true,
    announcementEmails: false,
    weeklyDigest: true,
  })

  return (
    <div className="page">
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        description="Theme, notifications, and account preferences."
      />

      <div className="content-grid content-grid--two">
        <Card title="Notifications" description="Personal reminder preferences">
          <div className="form-stack">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={preferences.deadlineReminders}
                onChange={(event) =>
                  setPreferences((current) => ({
                    ...current,
                    deadlineReminders: event.target.checked,
                  }))
                }
              />
              <div>
                <strong>Assignment deadline reminders</strong>
                <span>Receive reminders before homework due dates</span>
              </div>
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={preferences.announcementEmails}
                onChange={(event) =>
                  setPreferences((current) => ({
                    ...current,
                    announcementEmails: event.target.checked,
                  }))
                }
              />
              <div>
                <strong>Email announcement copies</strong>
                <span>Send critical notices to the registered email address</span>
              </div>
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={preferences.weeklyDigest}
                onChange={(event) =>
                  setPreferences((current) => ({
                    ...current,
                    weeklyDigest: event.target.checked,
                  }))
                }
              />
              <div>
                <strong>Weekly school digest</strong>
                <span>Receive a weekly summary of marks and attendance updates</span>
              </div>
            </label>
          </div>
        </Card>

        <Card title="Security" description="Session and sign-in preferences">
          <div className="settings-list">
            <div className="summary-row">
              <span>Two-factor status</span>
              <strong>Enabled</strong>
            </div>
            <div className="summary-row">
              <span>Last password update</span>
              <strong>May 11, 2026</strong>
            </div>
            <div className="summary-row">
              <span>Session policy</span>
              <strong>School SSO</strong>
            </div>
          </div>
        </Card>

        <Card title="Portal status" description="Current environment configuration">
          <div className="settings-list">
            <div className="summary-row">
              <span>Data source</span>
              <strong>Mock service layer</strong>
            </div>
            <div className="summary-row">
              <span>Theme persistence</span>
              <strong>Sidebar toggle</strong>
            </div>
            <div className="summary-row">
              <span>Notifications</span>
              <strong>{preferences.deadlineReminders ? 'Enabled' : 'Muted'}</strong>
            </div>
          </div>
          <div className="settings-note">
            <ShieldCheck size={16} />
            <span>Prepared for API-backed account and preference syncing.</span>
          </div>
          <div className="settings-note">
            <BellRing size={16} />
            <span>Preference updates currently stay on the client for demo use.</span>
          </div>
        </Card>
      </div>
    </div>
  )
}
