import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, ArrowRight, Check, Users } from 'lucide-react';
import { useAuth } from '../../store/authContext.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Select } from '../../components/ui/Select.jsx';
import { spring, prefersReducedMotion } from '../../lib/motion/tokens.js';
import { haptics } from '../../utils/haptics.js';

export function InviteTeamView() {
  const { inviteTeam, skipInvite, isLoading, currentOrg, ROLES } = useAuth();
  const isReduced = prefersReducedMotion();

  const [invites, setInvites] = useState([
    { email: 'finance@company.com', role: ROLES.FINANCE },
    { email: 'ops@company.com', role: ROLES.MANAGER }
  ]);

  const handleAddRow = () => {
    haptics.impactLight();
    setInvites(prev => [...prev, { email: '', role: ROLES.VIEWER }]);
  };

  const handleRemoveRow = (index) => {
    haptics.impactLight();
    setInvites(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpdate = (index, field, value) => {
    setInvites(prev => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    haptics.notificationSuccess();
    const validInvites = invites.filter(i => i.email && i.email.trim());
    inviteTeam(validInvites);
  };

  return (
    <div
      style={{
        height: '100dvh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        backgroundColor: 'var(--canvas, #F8F9FA)',
        color: 'var(--ink, #0A0A0B)',
        padding: '24px 16px',
        position: 'relative',
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
        userSelect: 'none'
      }}
    >
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          background: 'radial-gradient(ellipse 70% 45% at 50% -10%, rgba(201, 243, 29, 0.16), transparent 70%)'
        }}
      />

      <motion.div
        initial={isReduced ? false : { opacity: 0, y: 12, filter: 'blur(6px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={spring.smooth}
        style={{
          width: '100%',
          maxWidth: 500,
          margin: 'auto 0',
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: 16
        }}
      >
        {/* Step Indicator */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                width: 22,
                height: 22,
                borderRadius: '50%',
                backgroundColor: 'var(--lime, #C9F31D)',
                color: '#0A0A0B',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Check size={12} strokeWidth={3} />
            </span>
            <span style={{ fontSize: 12, color: 'var(--ink-3)' }}>Company setup</span>
          </div>

          <div style={{ width: 20, height: 1, backgroundColor: 'var(--card-border)' }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                width: 22,
                height: 22,
                borderRadius: '50%',
                backgroundColor: '#0A0A0B',
                color: 'var(--lime, #C9F31D)',
                fontSize: 11,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              2
            </span>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>Invite team</span>
          </div>
        </div>

        {/* Light Card */}
        <div
          style={{
            backgroundColor: 'var(--surface-1, #FFFFFF)',
            border: '1px solid var(--card-border, #E5E7EB)',
            borderRadius: 22,
            padding: 24,
            boxShadow: '0 12px 34px -8px rgba(10, 10, 11, 0.08), 0 2px 6px rgba(10, 10, 11, 0.03)',
            display: 'flex',
            flexDirection: 'column',
            gap: 18
          }}
        >
          <div>
            <span style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#65A30D', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Users size={12} /> Team collaboration
            </span>
            <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--ink)', margin: '2px 0 0 0', letterSpacing: '-0.02em' }}>
              Invite your team to {currentOrg?.name || 'your workspace'}
            </h1>
            <p style={{ fontSize: 12.5, color: 'var(--ink-3)', margin: '4px 0 0 0' }}>
              Assign contract owners and finance approvers so no deadline is missed.
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {invites.map((invite, index) => (
                <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ flex: 1 }}>
                    <Input
                      type="email"
                      placeholder="teammate@company.com"
                      value={invite.email}
                      onChange={(e) => handleUpdate(index, 'email', e.target.value)}
                    />
                  </div>

                  <div style={{ width: 132 }}>
                    <Select
                      value={invite.role}
                      onChange={(e) => handleUpdate(index, 'role', e.target.value)}
                      options={[
                        { value: ROLES.ADMIN, label: 'Admin' },
                        { value: ROLES.MANAGER, label: 'Manager' },
                        { value: ROLES.FINANCE, label: 'Finance' },
                        { value: ROLES.HR, label: 'HR' },
                        { value: ROLES.VIEWER, label: 'Viewer' }
                      ]}
                    />
                  </div>

                  {invites.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(index)}
                      aria-label="Remove invite"
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 10,
                        background: 'none',
                        border: 'none',
                        color: 'var(--ink-3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        flexShrink: 0
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleAddRow}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12.5,
                fontWeight: 700,
                color: '#3F6212',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                width: 'fit-content',
                padding: '4px 0'
              }}
            >
              <Plus size={14} />
              <span>Add another person</span>
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 12, borderTop: '1px solid var(--card-border)' }}>
              <motion.button
                type="submit"
                disabled={isLoading}
                whileTap={isReduced ? {} : { scale: 0.98 }}
                className="btn-primary-lime"
                style={{
                  width: '100%',
                  height: 42,
                  borderRadius: 999,
                  backgroundColor: 'var(--lime, #C9F31D)',
                  color: '#0A0A0B',
                  fontSize: 13.5,
                  fontWeight: 800,
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(201, 243, 29, 0.35)'
                }}
              >
                <span>{isLoading ? 'Launching...' : 'Send invites & launch radar'}</span>
                <ArrowRight size={15} strokeWidth={2.4} />
              </motion.button>

              <button
                type="button"
                onClick={() => {
                  haptics.impactLight();
                  skipInvite();
                }}
                style={{
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: 'var(--ink-3)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'center',
                  padding: '4px 0'
                }}
              >
                Skip for now — take me to my dashboard
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
