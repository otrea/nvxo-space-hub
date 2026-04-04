import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { currentUser, UserStatus } from '@/data/mockData';
import AvatarCircle from '@/components/AvatarCircle';
import { ArrowLeft, X, Eye, EyeOff } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';

const statusOptions: { value: UserStatus; label: string; dot: string }[] = [
  { value: 'online', label: 'Online', dot: 'bg-status-online' },
  { value: 'busy', label: 'Busy', dot: 'bg-status-busy' },
  { value: 'dnd', label: 'Do Not Disturb', dot: 'bg-status-dnd' },
  { value: 'invisible', label: 'Invisible', dot: 'bg-status-offline' },
];

const PRESET_COLORS = [
  '#FF3D8F', '#9B59D0', '#FFD600', '#00D4FF',
  '#58F9B0', '#FF6B35', '#E74C3C', '#8E44AD',
  '#2ECC71', '#F39C12', '#1ABC9C', '#FFFFFF',
];

const fontSizes = ['Small', 'Medium', 'Large'] as const;
const densities = ['Compact', 'Comfortable'] as const;
const themeOptions = [
  { value: 'dark' as const, label: '🌙 Night' },
  { value: 'light' as const, label: '☀️ Day' },
  { value: 'system' as const, label: '📱 System' },
];

export default function SettingsPage() {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();

  // Account
  const [displayName, setDisplayName] = useState(currentUser.name);
  const [avatarColor, setAvatarColor] = useState(currentUser.avatarColor);
  const [customHex, setCustomHex] = useState(
    currentUser.avatarColor.startsWith('#') ? currentUser.avatarColor : '#FF3D8F'
  );

  // Status
  const [status, setStatus] = useState<UserStatus>(currentUser.status);
  const [statusMessage, setStatusMessage] = useState(currentUser.statusMessage);

  // Notifications
  const [notifDM, setNotifDM] = useState(true);
  const [notifMentions, setNotifMentions] = useState(true);
  const [notifCalls, setNotifCalls] = useState(true);
  const [notifMissed, setNotifMissed] = useState(true);
  const [notifPush, setNotifPush] = useState(true);

  // Appearance
  const [fontSize, setFontSize] = useState<typeof fontSizes[number]>('Medium');
  const [density, setDensity] = useState<typeof densities[number]>('Comfortable');

  // Password modal
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);

  const initials = displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const handleColorSelect = (color: string) => {
    setAvatarColor(color);
    currentUser.avatarColor = color;
  };

  const handleCustomHex = (hex: string) => {
    setCustomHex(hex);
    if (/^#[0-9A-Fa-f]{6}$/.test(hex)) {
      handleColorSelect(hex);
    }
  };

  const Toggle = ({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) => (
    <button onClick={() => onChange(!value)} className="shrink-0">
      <div className={`w-10 h-6 rounded-full transition-colors flex items-center px-0.5 ${value ? 'bg-secondary' : 'bg-muted'}`}>
        <div className={`w-5 h-5 rounded-full bg-foreground transition-transform ${value ? 'translate-x-4' : 'translate-x-0'}`} />
      </div>
    </button>
  );

  return (
    <div className="px-4 pb-8">
      {/* Header */}
      <div className="flex items-center gap-3 py-2 mb-4">
        <button onClick={() => navigate('/profile')} className="text-muted-foreground"><ArrowLeft size={20} /></button>
        <h2 className="text-lg font-bold text-foreground">Settings</h2>
      </div>

      <div className="space-y-6">
        {/* ACCOUNT SETTINGS */}
        <section className="bg-card rounded-xl p-4 space-y-4">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Account</h3>

          {/* Avatar preview + color picker */}
          <div className="flex items-start gap-4">
            <AvatarCircle initials={initials} colorClass={avatarColor} size="xl" showStatus={false} />
            <div className="flex-1 space-y-2">
              <div className="grid grid-cols-6 gap-2">
                {PRESET_COLORS.map(c => (
                  <button
                    key={c}
                    onClick={() => handleColorSelect(c)}
                    className={`w-8 h-8 rounded-full transition-all ${avatarColor === c ? 'ring-2 ring-secondary ring-offset-2 ring-offset-background' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={customHex}
                  onChange={e => handleCustomHex(e.target.value)}
                  className="w-8 h-8 rounded-lg border-0 cursor-pointer bg-transparent p-0"
                />
                <input
                  value={customHex}
                  onChange={e => handleCustomHex(e.target.value)}
                  placeholder="#FF3D8F"
                  maxLength={7}
                  className="flex-1 bg-muted rounded-lg px-3 py-1.5 text-xs text-foreground outline-none font-mono uppercase"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Display Name</label>
            <input
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              className="w-full bg-muted rounded-lg px-4 py-2.5 text-sm text-foreground outline-none"
            />
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Email</label>
            <input
              value={currentUser.email}
              readOnly
              className="w-full bg-muted rounded-lg px-4 py-2.5 text-sm text-muted-foreground outline-none cursor-not-allowed"
            />
          </div>

          <button
            onClick={() => setPasswordModalOpen(true)}
            className="w-full bg-muted rounded-lg px-4 py-2.5 text-sm text-foreground text-left"
          >
            Change Password
          </button>
        </section>

        {/* STATUS & PRESENCE */}
        <section className="bg-card rounded-xl p-4 space-y-4">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status & Presence</h3>
          <div className="grid grid-cols-2 gap-2">
            {statusOptions.map(opt => (
              <button
                key={opt.value}
                onClick={() => setStatus(opt.value)}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${status === opt.value ? 'bg-secondary/15 text-secondary ring-1 ring-secondary/30' : 'bg-muted text-muted-foreground'}`}
              >
                <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                {opt.label}
              </button>
            ))}
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-muted-foreground">Custom Status</label>
              <span className="text-[10px] text-muted-foreground">{statusMessage.length}/60</span>
            </div>
            <input
              value={statusMessage}
              onChange={e => e.target.value.length <= 60 && setStatusMessage(e.target.value)}
              placeholder="What are you working on?"
              className="w-full bg-muted rounded-lg px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none"
            />
          </div>
          {statusMessage && (
            <button onClick={() => setStatusMessage('')} className="text-xs text-destructive font-medium">
              Clear status
            </button>
          )}
        </section>

        {/* NOTIFICATIONS */}
        <section className="bg-card rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Notifications</h3>
          {[
            { label: 'New direct messages', value: notifDM, onChange: setNotifDM },
            { label: '@mentions in rooms', value: notifMentions, onChange: setNotifMentions },
            { label: 'Incoming calls', value: notifCalls, onChange: setNotifCalls },
            { label: 'Missed calls', value: notifMissed, onChange: setNotifMissed },
            { label: 'Push notifications (background)', value: notifPush, onChange: setNotifPush },
          ].map(item => (
            <div key={item.label} className="flex items-center justify-between">
              <span className="text-sm text-foreground">{item.label}</span>
              <Toggle value={item.value} onChange={item.onChange} />
            </div>
          ))}
        </section>

        {/* APPEARANCE */}
        <section className="bg-card rounded-xl p-4 space-y-4">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Appearance</h3>

          {/* Theme */}
          <div>
            <label className="text-xs text-muted-foreground mb-2 block">Theme</label>
            <div className="flex gap-2">
              {themeOptions.map(t => (
                <button
                  key={t.value}
                  onClick={() => setTheme(t.value)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${theme === t.value ? 'bg-secondary/15 text-secondary ring-1 ring-secondary/30' : 'bg-muted text-muted-foreground'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-2 block">Font Size</label>
            <div className="flex gap-2">
              {fontSizes.map(s => (
                <button
                  key={s}
                  onClick={() => setFontSize(s)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${fontSize === s ? 'bg-secondary/15 text-secondary ring-1 ring-secondary/30' : 'bg-muted text-muted-foreground'}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-2 block">Message Density</label>
            <div className="flex gap-2">
              {densities.map(d => (
                <button
                  key={d}
                  onClick={() => setDensity(d)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${density === d ? 'bg-secondary/15 text-secondary ring-1 ring-secondary/30' : 'bg-muted text-muted-foreground'}`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* APP INFO */}
        <section className="bg-card rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">App Info</h3>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">App Name</span>
            <span className="text-foreground">NVXO Spaces</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Version</span>
            <span className="text-foreground">1.0.0</span>
          </div>
          <button className="w-full bg-muted rounded-lg px-4 py-2.5 text-sm text-foreground font-medium mt-2">
            Install App
          </button>
        </section>

        {/* Sign out */}
        <button className="w-full py-3 text-sm font-medium text-destructive">
          Sign Out
        </button>
      </div>

      {/* Password Modal */}
      {passwordModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm"
          onClick={() => setPasswordModalOpen(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-[380px] bg-card rounded-2xl p-6 space-y-4 mx-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">Change Password</h3>
              <button onClick={() => setPasswordModalOpen(false)} className="text-muted-foreground"><X size={20} /></button>
            </div>

            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Current Password</label>
              <input
                type="password"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                className="w-full bg-muted rounded-lg px-4 py-2.5 text-sm text-foreground outline-none"
              />
            </div>

            <div>
              <label className="text-xs text-muted-foreground mb-1 block">New Password</label>
              <div className="relative">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className="w-full bg-muted rounded-lg px-4 py-2.5 text-sm text-foreground outline-none pr-10"
                />
                <button
                  onClick={() => setShowNewPw(!showNewPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                >
                  {showNewPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Confirm Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                className="w-full bg-muted rounded-lg px-4 py-2.5 text-sm text-foreground outline-none"
              />
            </div>

            <button
              disabled={!currentPassword || !newPassword || newPassword !== confirmPassword}
              className="w-full bg-primary text-primary-foreground py-3 rounded-lg font-medium disabled:opacity-40"
            >
              Update Password
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
