import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserPlus, Search, Shield, Trash2, Mail, CheckCircle2, Clock, AlertCircle, X, Check } from 'lucide-react';
import { useAuth } from '../store/authContext.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

export function Team() {
  const {
    currentUser,
    currentOrg,
    orgMembers = [],
    inviteMember,
    removeMember,
    updateMemberRole,
    ROLES
  } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState(ROLES.MANAGER);
  const [inviteTitle, setInviteTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isReduced = prefersReducedMotion();
  const isAdmin = currentUser?.role === ROLES.ADMIN;

  const filteredMembers = useMemo(() => {
    let list = orgMembers;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        m => m.name.toLowerCase().includes(q) ||
             m.email.toLowerCase().includes(q) ||
             m.role.toLowerCase().includes(q) ||
             (m.title && m.title.toLowerCase().includes(q))
      );
    }
    return list;
  }, [orgMembers, searchQuery]);

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setIsSubmitting(true);
    await inviteMember({
      email: inviteEmail.trim(),
      role: inviteRole,
      title: inviteTitle.trim() || 'Team Member'
    });
    setInviteEmail('');
    setInviteTitle('');
    setIsSubmitting(false);
    setIsInviteModalOpen(false);
    haptics.notificationSuccess();
  };

  const handleRoleChange = (memberId, newRole) => {
    if (!isAdmin) return;
    updateMemberRole(memberId, newRole);
    haptics.impactLight();
  };

  const handleRemove = (member) => {
    if (!isAdmin) return;
    if (member.is_current_user) {
      alert("You cannot remove your own active account.");
      return;
    }
    if (window.confirm(`Are you sure you want to remove ${member.name} (${member.email}) from the workspace?`)) {
      removeMember(member.id);
      haptics.impactMedium();
    }
  };

  // Defense-in-depth: If non-admin somehow accesses Team directly
  if (!isAdmin) {
    return (
      <motion.div
        initial={isReduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        className="vesper-calendar-card"
        style={{
          maxWidth: 600,
          margin: '40px auto',
          padding: 32,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: '50%',
            backgroundColor: 'rgba(217, 119, 6, 0.12)',
            color: 'var(--action, #D97706)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Shield size={24} />
        </div>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>
            Administrator Access Required
          </h2>
          <p style={{ fontSize: 13, color: 'var(--ink-3)', marginTop: 8, lineHeight: 1.5 }}>
            The Team directory and role permission controls are restricted to organization administrators.
            Your current role is <strong style={{ color: 'var(--ink)' }}>{currentUser?.role || 'Viewer'}</strong>.
          </p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={isReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 1200, margin: '0 auto', width: '100%' }}
    >
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <h2 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--ink)', margin: 0 }}>
              Team Members
            </h2>
            <span
              className="tabular"
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 10px',
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--surface-2)',
                color: 'var(--ink-2)',
                border: '1px solid var(--card-border)'
              }}
            >
              {orgMembers.length} members
            </span>
          </div>
          <p style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink-3)', margin: '4px 0 0 0' }}>
            Manage organization access, role permissions, and notice alert recipients for {currentOrg?.name || 'Acme Technologies'}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsInviteModalOpen(true)}
          className="btn-primary-lime"
          style={{
            height: 38,
            padding: '0 20px',
            borderRadius: 'var(--radius-pill)',
            fontSize: 13,
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          <UserPlus size={15} strokeWidth={2.2} />
          <span>Invite member</span>
        </button>
      </div>

      {/* Main Members Card */}
      <div className="vesper-ledger-card" style={{ padding: 0, overflow: 'hidden' }}>
        {/* Toolbar */}
        <div
          style={{
            padding: '16px 24px',
            borderBottom: '1px solid var(--card-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16,
            backgroundColor: 'var(--surface-2)'
          }}
        >
          <div style={{ width: 300, maxWidth: '100%' }}>
            <div
              className="input-well"
              style={{
                height: 38,
                padding: '0 12px',
                borderRadius: 12,
                backgroundColor: 'var(--surface-1)'
              }}
            >
              <Search size={14} style={{ color: 'var(--ink-3)', marginRight: 8, flexShrink: 0 }} />
              <input
                type="text"
                placeholder="Filter by name, email, role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  height: '100%',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: 13,
                  fontWeight: 500,
                  color: 'var(--ink)'
                }}
              />
            </div>
          </div>

          <div style={{ fontSize: 12, color: 'var(--ink-3)', fontWeight: 500 }} className="tabular">
            Seats allocated: <strong style={{ color: 'var(--ink)', fontWeight: 700 }}>{orgMembers.length}</strong> / {currentOrg?.seats_total || 15}
          </div>
        </div>

        {/* Members Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr
                style={{
                  borderBottom: '1px solid var(--card-border)',
                  backgroundColor: 'var(--surface-1)'
                }}
              >
                <th style={{ padding: '12px 24px', fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', color: 'var(--ink-3)', textTransform: 'uppercase' }}>Member</th>
                <th style={{ padding: '12px 24px', fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', color: 'var(--ink-3)', textTransform: 'uppercase' }}>Title / Department</th>
                <th style={{ padding: '12px 24px', fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', color: 'var(--ink-3)', textTransform: 'uppercase' }}>Role</th>
                <th style={{ padding: '12px 24px', fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', color: 'var(--ink-3)', textTransform: 'uppercase' }}>Status</th>
                <th style={{ padding: '12px 24px', fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', color: 'var(--ink-3)', textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((member) => (
                <tr
                  key={member.id}
                  style={{
                    borderBottom: '1px solid var(--card-border)',
                    transition: 'background-color 140ms ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--surface-2)'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  {/* Name & Email */}
                  <td style={{ padding: '14px 24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          backgroundColor: member.is_current_user ? 'var(--lime)' : 'var(--surface-2)',
                          color: member.is_current_user ? '#0A0A0B' : 'var(--ink)',
                          border: '1px solid var(--card-border)',
                          fontWeight: 800,
                          fontSize: 13,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        {member.initials || member.name[0]}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span>{member.name}</span>
                          {member.is_current_user && (
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 800,
                                padding: '1px 6px',
                                borderRadius: 6,
                                backgroundColor: 'var(--surface-2)',
                                color: 'var(--ink-2)',
                                border: '1px solid var(--card-border)'
                              }}
                            >
                              You
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--ink-3)', marginTop: 2 }}>
                          {member.email}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Title */}
                  <td style={{ padding: '14px 24px', fontSize: 13, fontWeight: 500, color: 'var(--ink-2)' }}>
                    {member.title || 'Team Member'}
                  </td>

                  {/* Role Dropdown / Badge */}
                  <td style={{ padding: '14px 24px' }}>
                    {isAdmin && !member.is_current_user ? (
                      <select
                        value={member.role}
                        onChange={(e) => handleRoleChange(member.id, e.target.value)}
                        style={{
                          height: 32,
                          padding: '0 10px',
                          borderRadius: 8,
                          border: '1px solid var(--card-border)',
                          backgroundColor: 'var(--surface-1)',
                          fontSize: 12,
                          fontWeight: 600,
                          color: 'var(--ink)',
                          cursor: 'pointer',
                          outline: 'none'
                        }}
                      >
                        <option value={ROLES.ADMIN}>Admin</option>
                        <option value={ROLES.MANAGER}>Manager</option>
                        <option value={ROLES.FINANCE}>Finance</option>
                        <option value={ROLES.HR}>HR</option>
                        <option value={ROLES.VIEWER}>Viewer</option>
                      </select>
                    ) : (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '3px 10px',
                          borderRadius: 'var(--radius-pill)',
                          backgroundColor: 'var(--surface-2)',
                          color: 'var(--ink)',
                          border: '1px solid var(--card-border)'
                        }}
                      >
                        {member.role}
                      </span>
                    )}
                  </td>

                  {/* Status */}
                  <td style={{ padding: '14px 24px' }}>
                    {member.status === 'active' ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: 'var(--safe, #16A34A)' }}>
                        <CheckCircle2 size={13} />
                        <span>Active</span>
                      </span>
                    ) : (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: 'var(--action, #D97706)' }}>
                        <Clock size={13} />
                        <span>Invite pending</span>
                      </span>
                    )}
                  </td>

                  {/* Actions */}
                  <td style={{ padding: '14px 24px', textAlign: 'right' }}>
                    {!member.is_current_user ? (
                      <button
                        type="button"
                        onClick={() => handleRemove(member)}
                        className="btn-secondary"
                        style={{
                          height: 32,
                          width: 32,
                          padding: 0,
                          borderRadius: 8,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'var(--critical, #DC2626)'
                        }}
                        title={`Remove ${member.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    ) : (
                      <span style={{ fontSize: 11, color: 'var(--ink-4)' }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredMembers.length === 0 && (
            <div style={{ padding: 48, textAlign: 'center', fontSize: 13, color: 'var(--ink-3)' }}>
              No team members match "{searchQuery}".
            </div>
          )}
        </div>
      </div>

      {/* Invite Modal */}
      <AnimatePresence>
        {isInviteModalOpen && (
          <div
            className="vesper-drawer-backdrop"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 120 }}
            onClick={() => setIsInviteModalOpen(false)}
          >
            <motion.div
              initial={isReduced ? false : { opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={spring.snappy}
              onClick={(e) => e.stopPropagation()}
              className="vesper-calendar-card"
              style={{
                width: 480,
                maxWidth: '92vw',
                padding: 28,
                boxShadow: 'var(--shadow-modal)',
                display: 'flex',
                flexDirection: 'column',
                gap: 20
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <span className="field-label" style={{ fontSize: 10, marginBottom: 2 }}>TEAM ACCESS</span>
                  <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--ink)', margin: 0 }}>Invite Team Member</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsInviteModalOpen(false)}
                  className="drawer-close-btn"
                >
                  <X size={15} />
                </button>
              </div>

              <form onSubmit={handleSendInvite} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="form-field-group">
                  <label className="field-label">Email Address *</label>
                  <div className="input-well" style={{ height: 42, padding: '0 14px', borderRadius: 12 }}>
                    <input
                      type="email"
                      required
                      placeholder="colleague@meridian.internal"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      style={{ width: '100%', height: '100%', background: 'transparent', border: 'none', outline: 'none', fontSize: 13, color: 'var(--ink)' }}
                    />
                  </div>
                </div>

                <div className="form-field-group">
                  <label className="field-label">Role</label>
                  <div className="input-well" style={{ height: 42, padding: '0 14px', borderRadius: 12 }}>
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value)}
                      style={{ width: '100%', height: '100%', background: 'transparent', border: 'none', outline: 'none', fontSize: 13, color: 'var(--ink)', cursor: 'pointer' }}
                    >
                      <option value={ROLES.MANAGER}>Manager (Manage contracts & renewals)</option>
                      <option value={ROLES.FINANCE}>Finance (View spend & savings data)</option>
                      <option value={ROLES.HR}>HR (View assigned vendors)</option>
                      <option value={ROLES.VIEWER}>Viewer (Read-only access)</option>
                      <option value={ROLES.ADMIN}>Admin (Full workspace control)</option>
                    </select>
                  </div>
                </div>

                <div className="form-field-group">
                  <label className="field-label">Title / Department</label>
                  <div className="input-well" style={{ height: 42, padding: '0 14px', borderRadius: 12 }}>
                    <input
                      type="text"
                      placeholder="e.g. Procurement Lead"
                      value={inviteTitle}
                      onChange={(e) => setInviteTitle(e.target.value)}
                      style={{ width: '100%', height: '100%', background: 'transparent', border: 'none', outline: 'none', fontSize: 13, color: 'var(--ink)' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, paddingTop: 12, borderTop: '1px solid var(--card-border)' }}>
                  <button
                    type="button"
                    onClick={() => setIsInviteModalOpen(false)}
                    className="btn-secondary"
                    style={{ height: 38, padding: '0 16px', borderRadius: 'var(--radius-pill)', fontSize: 13, fontWeight: 600 }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-primary-lime"
                    style={{ height: 38, padding: '0 20px', borderRadius: 'var(--radius-pill)', fontSize: 13, fontWeight: 700 }}
                  >
                    <span>Send invitation</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
