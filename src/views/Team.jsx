import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserPlus, Search, Shield, Trash2, Mail, CheckCircle2, Clock, AlertCircle, X, Check } from 'lucide-react';
import { useAuth } from '../store/authContext.jsx';
import { formatPlanLimitError, CONTACT_MAILTO } from '../lib/planErrors.js';
import { useNotifications } from '../store/notificationContext.jsx';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

export function Team() {
  const {
    currentUser,
    currentOrg,
    orgMembers = [],
    workspaceInvites = [],
    inviteMember,
    revokeInvite,
    removeMember,
    updateMember,
    updateMemberRole,
    shouldBlurName,
    canViewOthersData,
    ROLES
  } = useAuth();
  const { pushNotification } = useNotifications();

  const [searchQuery, setSearchQuery] = useState('');
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState(ROLES.MEMBER);
  const [inviteTitle, setInviteTitle] = useState('');
  const [createdInviteLink, setCreatedInviteLink] = useState(null);
  const [inviteError, setInviteError] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isReduced = prefersReducedMotion();
  const isAdmin = currentUser?.role === ROLES.ADMIN;

  const filteredMembers = useMemo(() => {
    let list = isAdmin || canViewOthersData
      ? orgMembers
      : orgMembers.filter(m => m.id === currentUser?.id || m.email === currentUser?.email);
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
  }, [orgMembers, searchQuery, isAdmin, canViewOthersData, currentUser?.id, currentUser?.email]);

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setIsSubmitting(true);
    setInviteError(null);
    try {
      const invite = await inviteMember({
        email: inviteEmail.trim(),
        role: inviteRole,
        title: inviteTitle.trim() || 'Team Member'
      });
      const link = invite?.token ? `${window.location.origin}?invite=${invite.token}` : null;
      setCreatedInviteLink(link);
      pushNotification({
        category: 'activity',
        title: 'Invitation created',
        body: `Invited ${inviteEmail.trim()} as ${inviteTitle.trim() || 'Team Member'}.`,
        adminOnly: true,
        targetView: 'team',
        showToast: true
      });
      setInviteEmail('');
      setInviteTitle('');
      haptics.notificationSuccess();
    } catch (err) {
      setInviteError(formatPlanLimitError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyLink = (link, id) => {
    if (!link) return;
    navigator.clipboard?.writeText(link);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    haptics.impactLight();
  };

  const handleRoleChange = (memberId, newRole) => {
    if (!isAdmin) return;
    const member = orgMembers.find(m => m.id === memberId);
    updateMemberRole(memberId, newRole);
    pushNotification({
      category: 'activity',
      title: 'Member role updated',
      body: `${member?.name || 'Member'} is now ${newRole}.`,
      adminOnly: true,
      targetView: 'team',
      showToast: true
    });
    haptics.impactLight();
  };

  const handleRemove = (member) => {
    if (!isAdmin || member.is_current_user) return;
    setMemberToRemove(member);
    haptics.impactLight();
  };

  const confirmRemoveMember = () => {
    if (!memberToRemove) return;
    const removedName = memberToRemove.name;
    removeMember(memberToRemove.id);
    pushNotification({
      category: 'activity',
      title: 'Member removed',
      body: `${removedName} was removed from the workspace.`,
      adminOnly: true,
      targetView: 'team',
      showToast: true
    });
    setMemberToRemove(null);
    haptics.impactMedium();
  };

  return (
    <motion.div
      initial={isReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 1200, margin: '0 auto', width: '100%' }}
    >
      {/* Top Header */}
      <div data-tour="team-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
              {filteredMembers.length} members
            </span>
          </div>
          <p style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink-3)', margin: '4px 0 0 0' }}>
            Manage organization access, role permissions, and notice alert recipients for {currentOrg?.name || 'Acme Technologies'}.
          </p>
        </div>

        {isAdmin && (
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
        )}
      </div>

      {!isAdmin && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 12,
            backgroundColor: 'var(--surface-2)',
            border: '1px solid var(--card-border)',
            fontSize: 12,
            color: 'var(--ink-2)',
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          <Shield size={14} style={{ color: 'var(--ink-3)', flexShrink: 0 }} />
          <span>Standard member view — only names and titles are visible. Contact an Admin for full member profiles.</span>
        </div>
      )}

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
                <th style={{ padding: '12px 24px', fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', color: 'var(--ink-3)', textTransform: 'uppercase' }}>{isAdmin ? 'Title / Details' : 'Title'}</th>
                {isAdmin && <th style={{ padding: '12px 24px', fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', color: 'var(--ink-3)', textTransform: 'uppercase' }}>Role</th>}
                {isAdmin && <th style={{ padding: '12px 24px', fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', color: 'var(--ink-3)', textTransform: 'uppercase' }}>Status</th>}
                {isAdmin && <th style={{ padding: '12px 24px', fontSize: 11, fontWeight: 700, letterSpacing: '0.05em', color: 'var(--ink-3)', textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>}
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
                        {member.avatar ? (
                          <img src={member.avatar} alt={member.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                        ) : (
                          member.initials || member.name[0]
                        )}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={shouldBlurName(member.name) ? { filter: 'blur(5px)', userSelect: 'none' } : undefined}>
                            {member.name}
                          </span>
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
                        {isAdmin && (
                          <div style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--ink-3)', marginTop: 2 }}>
                            {member.email}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Title (+ Bio/Department for Admins) */}
                  <td style={{ padding: '14px 24px', fontSize: 13, fontWeight: 500, color: 'var(--ink-2)' }}>
                    <div>{member.title || 'Team Member'}</div>
                    {isAdmin && (member.department || member.location) && (
                      <div style={{ fontSize: 11, color: 'var(--ink-3)', marginTop: 2 }}>
                        {[member.department, member.location].filter(Boolean).join(' · ')}
                      </div>
                    )}
                    {isAdmin && member.bio && (
                      <div style={{ fontSize: 11.5, color: 'var(--ink-3)', marginTop: 3, maxWidth: 320, lineHeight: 1.35 }}>
                        {member.bio}
                      </div>
                    )}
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
                        <option value={ROLES.MEMBER}>Member</option>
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
                        {member.role === ROLES.ADMIN ? 'Admin' : 'Member'}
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
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: 'var(--action, #D97706)' }}>
                          <Clock size={13} />
                          <span>Invite pending</span>
                        </span>
                      </div>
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

      {/* Pending Invites (Admin Only) */}
      {isAdmin && workspaceInvites.length > 0 && (
        <div className="vesper-ledger-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--ink)' }}>
            Pending Invitations ({workspaceInvites.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {workspaceInvites.map((inv) => {
              const link = `${window.location.origin}?invite=${inv.token}`;
              return (
                <div
                  key={inv.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                    padding: '10px 14px',
                    borderRadius: 12,
                    backgroundColor: 'var(--surface-2)',
                    border: '1px solid var(--card-border)'
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>{inv.email}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-3)' }}>
                      {inv.job_title} · {inv.role === 'admin' ? 'Admin' : 'Member'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => copyLink(link, inv.id)}
                      className="btn-secondary"
                      style={{ height: 30, padding: '0 12px', borderRadius: 999, fontSize: 11.5, fontWeight: 600 }}
                    >
                      {copiedId === inv.id ? 'Copied!' : 'Copy Invite Link'}
                    </button>
                    <button
                      type="button"
                      onClick={() => revokeInvite(inv.id)}
                      className="btn-secondary"
                      style={{ height: 30, padding: '0 12px', borderRadius: 999, fontSize: 11.5, fontWeight: 600, color: 'var(--critical, #DC2626)' }}
                    >
                      Revoke
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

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
                      <option value={ROLES.MEMBER}>Member (Manage contracts &amp; reminders)</option>
                      <option value={ROLES.ADMIN}>Admin (Full workspace &amp; team control)</option>
                    </select>
                  </div>
                </div>

                {inviteError && (
                  <div style={{ padding: '10px 12px', borderRadius: 12, backgroundColor: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.2)', color: '#B91C1C', fontSize: 12.5, lineHeight: 1.45 }}>
                    {inviteError}{' '}
                    <a href={CONTACT_MAILTO} style={{ color: '#991B1B', fontWeight: 700, textDecoration: 'underline' }}>
                      Contact Us
                    </a>
                  </div>
                )}

                {createdInviteLink && (
                  <div style={{ padding: 12, borderRadius: 12, backgroundColor: 'var(--surface-2)', border: '1px solid var(--card-border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>Invite link ready</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="text"
                        readOnly
                        value={createdInviteLink}
                        style={{ flex: 1, height: 32, padding: '0 10px', borderRadius: 8, border: '1px solid var(--card-border)', fontSize: 11.5, backgroundColor: 'var(--surface-1)', color: 'var(--ink)' }}
                      />
                      <button
                        type="button"
                        onClick={() => copyLink(createdInviteLink, 'modal')}
                        className="btn-primary-lime"
                        style={{ height: 32, padding: '0 12px', borderRadius: 999, fontSize: 11.5, fontWeight: 700 }}
                      >
                        {copiedId === 'modal' ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="form-field-group">
                  <label className="field-label">Title / Department</label>
                  <div className="input-well" style={{ height: 42, padding: '0 14px', borderRadius: 12 }}>
                    <input
                      type="text"
                      placeholder="e.g. Operations Lead"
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
              {/* Remove Member Confirmation Modal */}
      <AnimatePresence>
        {memberToRemove && (
          <div
            className="palette-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setMemberToRemove(null)}
          >
            <motion.div
              onClick={(e) => e.stopPropagation()}
              initial={isReduced ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={isReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }}
              transition={spring.snappy}
              style={{
                width: '100%',
                maxWidth: 420,
                backgroundColor: '#FFFFFF',
                borderRadius: 24,
                padding: 24,
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.22)',
                display: 'flex',
                flexDirection: 'column',
                gap: 16
              }}
              role="dialog"
              aria-modal="true"
              aria-label="Remove team member"
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <h3 style={{ fontSize: 17, fontWeight: 700, color: '#111111', margin: 0 }}>
                  Remove team member
                </h3>
                <button
                  type="button"
                  onClick={() => setMemberToRemove(null)}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    backgroundColor: '#F4F4F2',
                    color: '#111111',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                  aria-label="Close modal"
                >
                  <X size={14} />
                </button>
              </div>

              <p style={{ fontSize: 13.5, color: '#555550', lineHeight: 1.5, margin: 0 }}>
                Remove <strong style={{ color: '#111111' }}>{memberToRemove.name}</strong> ({memberToRemove.email}) from the workspace? They will immediately lose access.
              </p>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, paddingTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setMemberToRemove(null)}
                  className="btn-secondary"
                  style={{ height: 38, padding: '0 16px', borderRadius: 999, fontSize: 13, fontWeight: 600 }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmRemoveMember}
                  style={{
                    height: 38,
                    padding: '0 18px',
                    borderRadius: 999,
                    backgroundColor: '#E11D48',
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Remove member
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Remove Member Confirmation Modal */}
      <AnimatePresence>
        {memberToRemove && (
          <div
            className="palette-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setMemberToRemove(null)}
          >
            <motion.div
              onClick={(e) => e.stopPropagation()}
              initial={isReduced ? false : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={isReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }}
              transition={spring.snappy}
              style={{
                width: '100%',
                maxWidth: 420,
                backgroundColor: '#FFFFFF',
                borderRadius: 24,
                padding: 24,
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.22)',
                display: 'flex',
                flexDirection: 'column',
                gap: 16
              }}
              role="dialog"
              aria-modal="true"
              aria-label="Remove team member"
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <h3 style={{ fontSize: 17, fontWeight: 700, color: '#111111', margin: 0 }}>
                  Remove team member
                </h3>
                <button
                  type="button"
                  onClick={() => setMemberToRemove(null)}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    backgroundColor: '#F4F4F2',
                    color: '#111111',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                  aria-label="Close modal"
                >
                  <X size={14} />
                </button>
              </div>

              <p style={{ fontSize: 13.5, color: '#555550', lineHeight: 1.5, margin: 0 }}>
                Remove <strong style={{ color: '#111111' }}>{memberToRemove.name}</strong> ({memberToRemove.email}) from the workspace? They will immediately lose access.
              </p>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, paddingTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setMemberToRemove(null)}
                  className="btn-secondary"
                  style={{ height: 38, padding: '0 16px', borderRadius: 999, fontSize: 13, fontWeight: 600 }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmRemoveMember}
                  style={{
                    height: 38,
                    padding: '0 18px',
                    borderRadius: 999,
                    backgroundColor: '#E11D48',
                    color: '#FFFFFF',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Remove member
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
