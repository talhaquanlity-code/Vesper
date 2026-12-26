import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarDays,
  Mail,
  Copy,
  Check,
  ChevronRight,
  Clock,
  LayoutList,
  LayoutGrid,
  Search,
  X,
  BellOff,
  RotateCcw,
  MessageSquare,
  UserPlus,
  Lock
} from 'lucide-react';
import { useRadar } from '../store/radarContext.jsx';
import { useAuth } from '../store/authContext.jsx';
import { useCurrency } from '../store/currencyContext.jsx';
import { parseUTCDate } from '../engine/dateUtils.js';
import { generateICS } from '../engine/calendar.js';
import { spring, prefersReducedMotion } from '../lib/motion/tokens.js';
import { haptics } from '../utils/haptics.js';

const THRESHOLDS = [60, 30, 14, 7, 1];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const VESPER_SIGNATURE = 'Sent via Vesper | Renewal & Notice Ops';

const SUBJECT_TEMPLATES = [
  {
    id: 'action',
    label: 'Action Required',
    build: (c) => {
      const days = c.days_until_notice ?? 0;
      const timing = days < 0 ? `${Math.abs(days)}d past notice` : `${days}d left`;
      return `Action Required: Notice Deadline for ${c.vendor_name} (${timing})`;
    }
  },
  {
    id: 'urgent',
    label: 'Urgent',
    build: (c) => {
      const days = c.days_until_notice ?? 0;
      const timing = days < 0 ? `${Math.abs(days)}d overdue` : `${days}d remaining`;
      return `Urgent Escalation: ${c.vendor_name} renews soon (${timing})`;
    }
  },
  {
    id: 'negotiate',
    label: 'Negotiation',
    build: (c, format) => `Renewal & Negotiation Review: ${c.vendor_name} (${format(c.annualized_value || 0)}/yr)`
  },
  {
    id: 'cancel',
    label: 'Cancellation',
    build: (c) => `Cancellation Notice Request: ${c.vendor_name} (${formatShortDate(c.drop_dead_date)})`
  },
  {
    id: 'post_notice',
    label: 'Post-Notice',
    build: (c) => {
      const days = c.days_until_notice ?? 0;
      return `Post-Notice Exception Needed: ${c.vendor_name} (${Math.abs(days)}d past notice)`;
    }
  }
];

const EMAIL_TEMPLATES = [
  {
    id: 'friendly',
    label: 'Friendly Check-in',
    build: (c, format, includeName) => {
      const greeting = includeName && c.owner_name ? `Hi ${c.owner_name},` : 'Hi Team,';
      const days = c.days_until_notice ?? 0;
      const timing = days < 0
        ? `passed ${Math.abs(days)} days ago (${formatShortDate(c.drop_dead_date)})`
        : `coming up on ${formatShortDate(c.drop_dead_date)} (${days}d left)`;
      return `${greeting}\n\nQuick check-in on ${c.vendor_name} (${c.contract_name || c.category}), ${format(c.annualized_value || 0)}/yr.\n\nThe notice deadline is ${timing}. Please confirm if we should renew, renegotiate, or cancel before the cutoff.`;
    }
  },
  {
    id: 'urgent',
    label: 'Urgent Escalation',
    build: (c, format, includeName) => {
      const greeting = includeName && c.owner_name ? `Hi ${c.owner_name},` : 'Hi Team,';
      const days = c.days_until_notice ?? 0;
      const timing = days < 0
        ? `passed ${Math.abs(days)} calendar days ago`
        : `${days} calendar days away (${formatShortDate(c.drop_dead_date)})`;
      return `${greeting}\n\nUrgent action required for ${c.vendor_name} (${format(c.annualized_value || 0)}/yr at stake).\n\nNotice deadline: ${timing}.\nCancellation instructions: ${c.cancellation_instructions || 'Please consult the master agreement on record.'}\n\nPlease confirm your decision today to avoid an unwanted auto-renewal.`;
    }
  },
  {
    id: 'negotiate',
    label: 'Negotiation Brief',
    build: (c, format, includeName) => {
      const greeting = includeName && c.owner_name ? `Hi ${c.owner_name},` : 'Hi Team,';
      return `${greeting}\n\nBefore the ${formatShortDate(c.drop_dead_date)} notice deadline for ${c.vendor_name} (${format(c.annualized_value || 0)}/yr), let's initiate a seat & pricing review with the vendor.\n\nPlease share your current usage notes so we can target savings prior to renewal.`;
    }
  },
  {
    id: 'cancel',
    label: 'Cancellation Request',
    build: (c, format, includeName) => {
      const greeting = includeName && c.owner_name ? `Hi ${c.owner_name},` : 'Hi Team,';
      return `${greeting}\n\nPlease submit the non-renewal / cancellation notice for ${c.vendor_name} (${format(c.annualized_value || 0)}/yr) prior to ${formatShortDate(c.drop_dead_date)}.\n\nInstructions on file: ${c.cancellation_instructions || 'Send written notice to account manager.'}`;
    }
  },
  {
    id: 'post_notice',
    label: 'Post-Notice Exception',
    build: (c, format, includeName) => {
      const greeting = includeName && c.owner_name ? `Hi ${c.owner_name},` : 'Hi Team,';
      const days = Math.abs(c.days_until_notice ?? 0);
      return `${greeting}\n\nThe notice window for ${c.vendor_name} (${format(c.annualized_value || 0)}/yr) passed ${days} days ago on ${formatShortDate(c.drop_dead_date)}.\n\nPlease confirm the auto-renewal status or reach out to the vendor immediately to request a late exception.`;
    }
  }
];

const SLACK_CHANNELS = [
  '#renewals',
  '#finance-ops',
  '#procurement',
  '#exec-alerts',
  'Direct Message (@owner)'
];

const SLACK_TEMPLATES = [
  {
    id: 'quick',
    label: 'Quick Alert',
    build: (c, format, includeName) => {
      const days = c.days_until_notice ?? 0;
      const timing = days < 0 ? `${Math.abs(days)}d overdue` : `${days}d left`;
      const mention = includeName && c.owner_name ? `@${c.owner_name.toLowerCase().replace(/\s+/g, '.')}` : '@team';
      return `*Vesper Notice Alert*: *${c.vendor_name}* (${format(c.annualized_value || 0)}/yr) | Notice deadline: ${formatShortDate(c.drop_dead_date)} (${timing}). ${mention}`;
    }
  },
  {
    id: 'urgent',
    label: 'Urgent Escalation',
    build: (c, format, includeName) => {
      const days = c.days_until_notice ?? 0;
      const timing = days < 0 ? `${Math.abs(days)}d past notice` : `${days}d`;
      const mention = includeName && c.owner_name ? `@${c.owner_name.toLowerCase().replace(/\s+/g, '.')}` : '@team';
      return `*URGENT NOTICE*: *${c.vendor_name}* has *${format(c.annualized_value || 0)}/yr* at stake and hits notice cutoff in *${timing}* (${formatShortDate(c.drop_dead_date)}). ${mention} please confirm renew or cancel today.`;
    }
  },
  {
    id: 'checkin',
    label: 'Renewal Check-in',
    build: (c, _format, includeName) => {
      const mention = includeName && c.owner_name ? `@${c.owner_name.toLowerCase().replace(/\s+/g, '.')}` : '@team';
      return `*Renewal Check-in*: *${c.vendor_name}* (${c.contract_name || c.category}) is coming up on ${formatShortDate(c.drop_dead_date)}. ${mention} are we renewing, negotiating, or cancelling?`;
    }
  },
  {
    id: 'cancel',
    label: 'Cancellation Notice',
    build: (c, format, includeName) => {
      const mention = includeName && c.owner_name ? `@${c.owner_name.toLowerCase().replace(/\s+/g, '.')}` : '@team';
      return `*Cancellation Action*: Please submit non-renewal for *${c.vendor_name}* (${format(c.annualized_value || 0)}/yr) before ${formatShortDate(c.drop_dead_date)}. ${mention}`;
    }
  },
  {
    id: 'post_notice',
    label: 'Post-Notice Exception',
    build: (c, _format, includeName) => {
      const days = Math.abs(c.days_until_notice ?? 0);
      const mention = includeName && c.owner_name ? `@${c.owner_name.toLowerCase().replace(/\s+/g, '.')}` : '@team';
      return `*Post-Notice Escalation*: *${c.vendor_name}* passed its notice date on ${formatShortDate(c.drop_dead_date)} (${days}d ago). ${mention} please verify auto-renewal or request a late vendor exception.`;
    }
  }
];

function formatShortDate(dateStr) {
  const d = parseUTCDate(dateStr);
  if (!d) return dateStr || '—';
  return `${d.getUTCDate()} ${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function Reminders() {
  const {
    enrichedContracts = [],
    selectedContractId,
    selectContract,
    today
  } = useRadar();

  const { currentUser, ROLES, orgMembers = [] } = useAuth();
  const isAdmin = currentUser?.role === ROLES.ADMIN;
  const isNameBlurred = (name) => {
    if (isAdmin) return false;
    if (!name || name === currentUser?.name || name === currentUser?.id) return false;
    return true;
  };

  const isReduced = prefersReducedMotion();
  const { format } = useCurrency();

  const [displayMode, setDisplayMode] = useState('boxes'); // 'rows' | 'boxes'
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'overdue' | 'week' | 'next30' | 'later' | 'sent'
  const [searchQuery, setSearchQuery] = useState('');
  const [draftChannel, setDraftChannel] = useState('slack'); // 'slack' | 'email'
  const [includeOwnerName, setIncludeOwnerName] = useState(true);

  // Wide Msg Builder Drawer state (Slack + Email)
  const [isCustomDrawerOpen, setIsCustomDrawerOpen] = useState(false);
  const [drawerContractId, setDrawerContractId] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [customEmail, setCustomEmail] = useState('');
  const [drawerSubjectPreset, setDrawerSubjectPreset] = useState('action');
  const [drawerBodyPreset, setDrawerBodyPreset] = useState('friendly');
  const [drawerSubject, setDrawerSubject] = useState('');
  const [drawerBody, setDrawerBody] = useState('');
  const [drawerSlackChannel, setDrawerSlackChannel] = useState('#renewals');
  const [customSlackChannel, setCustomSlackChannel] = useState('');
  const [drawerSlackPreset, setDrawerSlackPreset] = useState('quick');
  const [drawerSlackBody, setDrawerSlackBody] = useState('');
  const [drawerCopied, setDrawerCopied] = useState(false);

  const [sentIds, setSentIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('vesper_reminders_sent') || '[]');
    } catch {
      return [];
    }
  });

  const [snoozedIds, setSnoozedIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('vesper_reminders_snoozed') || '[]');
    } catch {
      return [];
    }
  });

  const toggleSent = (id) => {
    setSentIds(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      try { localStorage.setItem('vesper_reminders_sent', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    haptics.notificationSuccess();
  };

  const snoozeContract = (id) => {
    setSnoozedIds(prev => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try { localStorage.setItem('vesper_reminders_snoozed', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    haptics.impactLight();
  };

  const restoreAllSnoozed = () => {
    setSnoozedIds([]);
    try { localStorage.removeItem('vesper_reminders_snoozed'); } catch { /* ignore */ }
    haptics.impactLight();
  };

  // All active contracts (excluding snoozed)
  const activeContracts = useMemo(() => {
    return enrichedContracts
      .filter(c => c.status === 'Active' && !snoozedIds.includes(c.id))
      .sort((a, b) => a.days_until_notice - b.days_until_notice);
  }, [enrichedContracts, snoozedIds]);

  // Baseline counts across all active contracts
  const allGrouped = useMemo(() => {
    const overdue = [];
    const thisWeek = [];
    const next30 = [];
    const later = [];

    activeContracts.forEach(c => {
      const days = c.days_until_notice;
      if (days < 0) overdue.push(c);
      else if (days <= 7) thisWeek.push(c);
      else if (days <= 30) next30.push(c);
      else later.push(c);
    });

    return { overdue, thisWeek, next30, later };
  }, [activeContracts]);

  const sentCount = useMemo(() => {
    return activeContracts.filter(c => sentIds.includes(c.id)).length;
  }, [activeContracts, sentIds]);

  // Apply search + filterTab
  const filteredActiveContracts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeContracts.filter(c => {
      if (q) {
        const hay = `${c.vendor_name || ''} ${c.contract_name || ''} ${c.owner_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      const days = c.days_until_notice;
      if (filterTab === 'overdue') return days < 0;
      if (filterTab === 'week') return days >= 0 && days <= 7;
      if (filterTab === 'next30') return days > 7 && days <= 30;
      if (filterTab === 'later') return days > 30;
      if (filterTab === 'sent') return sentIds.includes(c.id);
      return true;
    });
  }, [activeContracts, searchQuery, filterTab, sentIds]);

  const groupedContracts = useMemo(() => {
    const overdue = [];
    const thisWeek = [];
    const next30 = [];
    const later = [];

    filteredActiveContracts.forEach(c => {
      const days = c.days_until_notice;
      if (days < 0) overdue.push(c);
      else if (days <= 7) thisWeek.push(c);
      else if (days <= 30) next30.push(c);
      else later.push(c);
    });

    return { overdue, thisWeek, next30, later };
  }, [filteredActiveContracts]);

  const activeContract = useMemo(() => {
    if (selectedContractId) {
      return filteredActiveContracts.find(c => c.id === selectedContractId)
        || activeContracts.find(c => c.id === selectedContractId)
        || filteredActiveContracts[0]
        || activeContracts[0]
        || null;
    }
    return filteredActiveContracts[0] || activeContracts[0] || null;
  }, [filteredActiveContracts, activeContracts, selectedContractId]);

  // Deduplicated team member emails for the Custom Email Composer dropdown
  const memberEmailOptions = useMemo(() => {
    const map = new Map();
    orgMembers.forEach(m => {
      if (m?.email) map.set(m.email.toLowerCase(), { name: m.name || m.email, email: m.email });
    });
    enrichedContracts.forEach(c => {
      if (c?.owner_email && !map.has(c.owner_email.toLowerCase())) {
        map.set(c.owner_email.toLowerCase(), { name: c.owner_name || c.owner_email, email: c.owner_email });
      }
    });
    return Array.from(map.values());
  }, [orgMembers, enrichedContracts]);

  // Minimal analytics for the right-column visual summary
  const summaryStats = useMemo(() => {
    const totalExposure = activeContracts.reduce((sum, c) => sum + (c.annualized_value || 0), 0);
    const buckets = [0, 0, 0, 0, 0]; // Overdue, <=7d, 8-14d, 15-30d, >30d
    let urgentCount = 0;
    activeContracts.forEach(c => {
      const d = c.days_until_notice ?? 0;
      if (d < 0) { buckets[0] += 1; urgentCount += 1; }
      else if (d <= 7) { buckets[1] += 1; urgentCount += 1; }
      else if (d <= 14) buckets[2] += 1;
      else if (d <= 30) buckets[3] += 1;
      else buckets[4] += 1;
    });
    const maxBucket = Math.max(1, ...buckets);
    const total = activeContracts.length;
    const notifiedPct = total > 0 ? Math.round((sentCount / total) * 100) : 0;
    return { totalExposure, buckets, maxBucket, urgentCount, total, notifiedPct };
  }, [activeContracts, sentCount]);

  const openCustomDrawer = (contractOverride = null) => {
    const target = contractOverride || activeContract || activeContracts[0] || enrichedContracts[0];
    if (!target) return;
    const subjId = target.days_until_notice < 0 ? 'post_notice' : 'action';
    const subjTpl = SUBJECT_TEMPLATES.find(t => t.id === subjId) || SUBJECT_TEMPLATES[0];
    const bodyTpl = EMAIL_TEMPLATES[0];
    const slackId = target.days_until_notice < 0 ? 'post_notice' : 'quick';
    const slackTpl = SLACK_TEMPLATES.find(t => t.id === slackId) || SLACK_TEMPLATES[0];

    setDrawerContractId(target.id);
    setDrawerSubjectPreset(subjId);
    setDrawerBodyPreset(bodyTpl.id);
    setDrawerSubject(subjTpl.build(target, format));
    setDrawerBody(bodyTpl.build(target, format, includeOwnerName));

    setDrawerSlackPreset(slackTpl.id);
    setDrawerSlackBody(slackTpl.build(target, format, includeOwnerName));

    const match = memberEmailOptions.find(m => m.email.toLowerCase() === (target.owner_email || '').toLowerCase());
    if (match) {
      setRecipientEmail(match.email);
      setCustomEmail('');
    } else if (target.owner_email) {
      setRecipientEmail('__custom__');
      setCustomEmail(target.owner_email);
    } else {
      setRecipientEmail(memberEmailOptions[0]?.email || '__custom__');
      setCustomEmail('');
    }

    setIsCustomDrawerOpen(true);
    haptics.impactLight();
  };

  const handleDrawerContractChange = (newId) => {
    setDrawerContractId(newId);
    const target = enrichedContracts.find(c => c.id === newId);
    if (!target) return;
    const subjTpl = SUBJECT_TEMPLATES.find(t => t.id === drawerSubjectPreset) || SUBJECT_TEMPLATES[0];
    const bodyTpl = EMAIL_TEMPLATES.find(t => t.id === drawerBodyPreset) || EMAIL_TEMPLATES[0];
    const slackTpl = SLACK_TEMPLATES.find(t => t.id === drawerSlackPreset) || SLACK_TEMPLATES[0];

    setDrawerSubject(subjTpl.build(target, format));
    setDrawerBody(bodyTpl.build(target, format, includeOwnerName));
    setDrawerSlackBody(slackTpl.build(target, format, includeOwnerName));

    const match = memberEmailOptions.find(m => m.email.toLowerCase() === (target.owner_email || '').toLowerCase());
    if (match) {
      setRecipientEmail(match.email);
    } else if (target.owner_email) {
      setRecipientEmail('__custom__');
      setCustomEmail(target.owner_email);
    }
  };

  const handleExportAllCalendar = () => {
    const icsContent = generateICS(enrichedContracts, { includeThresholds: true });
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vesper_cadence_${today}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    haptics.impactMedium();
  };

  // Compact 5-node milestone stepper inside a soft #F6F6F4 strip
  const renderStepper = (contract) => {
    const days = contract.days_until_notice;

    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          marginTop: 12,
          padding: '8px 12px',
          borderRadius: 12,
          backgroundColor: '#F6F6F4'
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 18,
            left: 22,
            right: 22,
            height: 2,
            backgroundColor: '#E4E4E0',
            zIndex: 0
          }}
        />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', position: 'relative', zIndex: 1 }}>
          {THRESHOLDS.map((t) => {
            const isPassed = days < t;
            const isCurrentMilestone = days >= t - 7 && days <= t + 7;

            return (
              <div key={t} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <div
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 140ms ease',
                    ...(isPassed
                      ? {
                          backgroundColor: '#111111',
                          color: '#C8F031'
                        }
                      : isCurrentMilestone
                      ? t <= 14
                        ? {
                            backgroundColor: '#E11D48',
                            color: '#FFFFFF',
                            boxShadow: '0 0 0 3px rgba(225, 29, 72, 0.18)'
                          }
                        : {
                            backgroundColor: '#C8F031',
                            color: '#111111',
                            boxShadow: '0 0 0 3px rgba(200, 240, 49, 0.32)'
                          }
                      : {
                          backgroundColor: '#FFFFFF',
                          color: '#8A8A8A',
                          border: '1px solid #D8D8D4'
                        })
                  }}
                >
                  {isPassed ? (
                    <Check size={11} strokeWidth={2.8} />
                  ) : isCurrentMilestone ? (
                    <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor' }} />
                  ) : (
                    <span style={{ width: 4, height: 4, borderRadius: '50%', backgroundColor: '#B5B5B0' }} />
                  )}
                </div>

                <span
                  className="tabular"
                  style={{
                    fontSize: 10.5,
                    fontWeight: isPassed || isCurrentMilestone ? 700 : 500,
                    color: isPassed
                      ? '#111111'
                      : isCurrentMilestone
                      ? t <= 14 ? '#E11D48' : '#111111'
                      : '#8A8A8A'
                  }}
                >
                  {t}d
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderDaysPill = (days) => {
    const isOverdue = days < 0;
    const isUrgent = days >= 0 && days <= 14;
    const label = isOverdue ? `${Math.abs(days)}d overdue` : days === 0 ? 'Today' : `${days}d left`;

    return (
      <span
        className="tabular"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '4px 10px',
          borderRadius: 999,
          fontSize: 11,
          fontWeight: 600,
          whiteSpace: 'nowrap',
          flexShrink: 0,
          backgroundColor: isOverdue ? '#FDECEF' : isUrgent ? '#FEF3C7' : '#F2F2EF',
          color: isOverdue ? '#E11D48' : isUrgent ? '#B45309' : '#6B6B68'
        }}
      >
        {label}
      </span>
    );
  };

  const renderRowCard = (contract) => {
    const isSelected = activeContract?.id === contract.id;
    const isSent = sentIds.includes(contract.id);

    return (
      <motion.div
        key={contract.id}
        onClick={() => {
          selectContract(contract.id);
          haptics.impactLight();
        }}
        whileHover={{ y: -1 }}
        transition={spring.snappy}
        style={{
          padding: '14px 16px',
          borderRadius: 20,
          backgroundColor: '#FFFFFF',
          border: isSelected ? '1.5px solid #111111' : '1px solid #E8E8E5',
          boxShadow: isSelected ? '0 4px 16px rgba(17, 17, 17, 0.08)' : '0 2px 10px rgba(17, 17, 17, 0.03)',
          cursor: 'pointer'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                backgroundColor: '#F4F4F2',
                border: '1px solid #E8E8E5',
                color: '#111111',
                fontWeight: 700,
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              {(contract.vendor_name || 'V')[0].toUpperCase()}
            </div>

            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontWeight: 700, fontSize: 14, color: '#111111', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {contract.vendor_name}
                </span>
                {isSent && (
                  <span style={{ padding: '1px 7px', borderRadius: 999, backgroundColor: '#ECFCCB', color: '#3F6212', fontSize: 10.5, fontWeight: 600, flexShrink: 0 }}>
                    Sent
                  </span>
                )}
              </div>
              <div style={{ fontSize: 12, color: '#8A8A8A', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                <span style={isNameBlurred(contract.owner_name) ? { filter: 'blur(5px)', userSelect: 'none' } : undefined}>
                  {contract.owner_name}
                </span>
                {' · '}Notice: {formatShortDate(contract.drop_dead_date)}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#111111' }} className="tabular">
                {format(contract.annualized_value || 0)}
                <span style={{ fontSize: 11, fontWeight: 400, color: '#8A8A8A' }}>/yr</span>
              </div>
              <div style={{ marginTop: 3 }}>
                {renderDaysPill(contract.days_until_notice)}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                title="Compose message"
                onClick={(e) => {
                  e.stopPropagation();
                  openCustomDrawer(contract);
                }}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  border: '1px solid #E6E6E3',
                  backgroundColor: isSent ? '#C8F031' : '#F6F6F4',
                  color: '#111111',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <Mail size={13} strokeWidth={2.2} />
              </button>
              <button
                type="button"
                title="Snooze 7 days"
                onClick={(e) => {
                  e.stopPropagation();
                  snoozeContract(contract.id);
                }}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  border: '1px solid #E6E6E3',
                  backgroundColor: '#F6F6F4',
                  color: '#6B6B68',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <BellOff size={12} />
              </button>
            </div>
          </div>
        </div>

        {renderStepper(contract)}
      </motion.div>
    );
  };

  const renderSection = (title, contracts, dotColor) => {
    if (!contracts.length) return null;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 4px' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: dotColor }} />
          <h3 style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#8A8A8A', margin: 0 }}>
            {title} ({contracts.length})
          </h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {contracts.map(renderRowCard)}
        </div>
      </div>
    );
  };

  const renderBoxesGrid = (contracts) => {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {contracts.map(contract => {
          const isSelected = activeContract?.id === contract.id;
          const isSent = sentIds.includes(contract.id);
          const days = contract.days_until_notice;

          return (
            <motion.div
              key={contract.id}
              onClick={() => {
                selectContract(contract.id);
                haptics.impactLight();
              }}
              whileHover={{ y: -1 }}
              transition={spring.snappy}
              style={{
                padding: 16,
                borderRadius: 20,
                backgroundColor: '#FFFFFF',
                border: isSelected ? '1.5px solid #111111' : '1px solid #E6E6E3',
                boxShadow: isSelected ? '0 6px 20px rgba(17, 17, 17, 0.08)' : '0 2px 10px rgba(17, 17, 17, 0.03)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 12,
                cursor: 'pointer'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: '50%',
                      backgroundColor: '#F4F4F2',
                      border: '1px solid #E8E8E5',
                      color: '#111111',
                      fontWeight: 700,
                      fontSize: 12.5,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    {(contract.vendor_name || 'V')[0].toUpperCase()}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: '#111111', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {contract.vendor_name}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#8A8A8A', marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {contract.contract_name || contract.category}
                    </div>
                  </div>
                </div>

                {renderDaysPill(days)}
              </div>

              <div style={{ padding: '12px 14px', borderRadius: 14, backgroundColor: '#F6F6F4', display: 'flex', flexDirection: 'column', gap: 9 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: 11.5, color: '#8A8A8A' }}>Owner</span>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#111111',
                      ...(isNameBlurred(contract.owner_name) ? { filter: 'blur(5px)', userSelect: 'none' } : {})
                    }}
                  >
                    {contract.owner_name}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: 11.5, color: '#8A8A8A' }}>Notice date</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#111111' }}>{formatShortDate(contract.drop_dead_date)}</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 5, paddingTop: 8, borderTop: '1px solid #EAEAE6' }}>
                  {THRESHOLDS.map((t, idx) => {
                    const passed = days < t;
                    const stepColors = ['#22C55E', '#84CC16', '#F59E0B', '#F97316', '#EF4444'];
                    const barColor = passed ? stepColors[idx] : '#E2E2DE';
                    return (
                      <div key={t} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                        <div
                          style={{
                            width: '100%',
                            height: 6,
                            borderRadius: 999,
                            backgroundColor: barColor,
                            transition: 'background-color 160ms ease'
                          }}
                        />
                        <span
                          className="tabular"
                          style={{
                            fontSize: 10,
                            fontWeight: passed ? 700 : 500,
                            color: passed ? '#111111' : '#8A8A8A'
                          }}
                        >
                          {t}d
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 2 }}>
                <div style={{ fontWeight: 700, fontSize: 14.5, color: '#111111' }} className="tabular">
                  {format(contract.annualized_value || 0)}
                  <span style={{ fontSize: 11, fontWeight: 400, color: '#8A8A8A' }}>/yr</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    title="Compose message"
                    onClick={(e) => {
                      e.stopPropagation();
                      openCustomDrawer(contract);
                    }}
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: '50%',
                      border: '1px solid #E6E6E3',
                      backgroundColor: isSent ? '#C8F031' : '#F6F6F4',
                      color: '#111111',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <Mail size={13} strokeWidth={2.2} />
                  </button>
                  <button
                    type="button"
                    title="Snooze 7 days"
                    onClick={(e) => {
                      e.stopPropagation();
                      snoozeContract(contract.id);
                    }}
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: '50%',
                      border: '1px solid #E6E6E3',
                      backgroundColor: '#F6F6F4',
                      color: '#6B6B68',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <BellOff size={12} />
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    );
  };

  const filterTabs = [
    { id: 'all', label: 'All', count: activeContracts.length },
    { id: 'overdue', label: 'Overdue', count: allGrouped.overdue.length },
    { id: 'week', label: 'This week', count: allGrouped.thisWeek.length },
    { id: 'next30', label: 'Next 30d', count: allGrouped.next30.length },
    { id: 'later', label: 'Later', count: allGrouped.later.length },
    { id: 'sent', label: 'Sent', count: sentCount }
  ];

  return (
    <motion.div
      initial={isReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
    >
      {/* Top Header Bar (Replaced Heading & Subtitle) */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', color: '#111111', margin: 0 }}>
            Notice Alerts
          </h2>
          <p style={{ fontSize: 13, fontWeight: 400, color: '#6B6B68', margin: '4px 0 0 0' }}>
            Track upcoming notice windows, send owner escalations, and keep renewals on schedule.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {snoozedIds.length > 0 && (
            <button
              type="button"
              onClick={restoreAllSnoozed}
              style={{
                height: 36,
                padding: '0 14px',
                borderRadius: 999,
                backgroundColor: '#FFFFFF',
                border: '1px solid #E6E6E3',
                color: '#111111',
                fontSize: 12,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                cursor: 'pointer'
              }}
            >
              <RotateCcw size={13} />
              <span>Snoozed ({snoozedIds.length}) · Restore</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportAllCalendar}
            style={{
              height: 36,
              padding: '0 16px',
              borderRadius: 999,
              backgroundColor: '#FFFFFF',
              border: '1px solid #E6E6E3',
              color: '#111111',
              fontSize: 12,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer'
            }}
          >
            <CalendarDays size={14} color="#6B6B68" />
            <span>Export iCal (.ics)</span>
          </button>
        </div>
      </div>

      {/* 4-Card KPI Summary Strip */}
      <div data-tour="reminders-kpis" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, paddingBottom: 2 }}>
        {[
          { id: 'overdue', label: 'Overdue', value: allGrouped.overdue.length, sub: 'Past notice window', color: allGrouped.overdue.length > 0 ? '#E11D48' : '#111111' },
          { id: 'week', label: 'Due this week', value: allGrouped.thisWeek.length, sub: '≤ 7 days remaining', color: '#111111' },
          { id: 'next30', label: 'Next 30 days', value: allGrouped.next30.length, sub: 'Upcoming alerts', color: '#111111' },
          { id: 'sent', label: 'Notified', value: sentCount, sub: 'Owners marked sent', color: '#111111' }
        ].map(kpi => {
          const active = filterTab === kpi.id;
          return (
            <button
              key={kpi.id}
              type="button"
              onClick={() => {
                setFilterTab(prev => (prev === kpi.id ? 'all' : kpi.id));
                haptics.impactLight();
              }}
              style={{
                textAlign: 'left',
                backgroundColor: '#FFFFFF',
                borderRadius: 20,
                padding: '14px 16px',
                border: active ? '1.5px solid #111111' : '1px solid #E8E8E5',
                boxShadow: '0 2px 10px rgba(17, 17, 17, 0.03)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 6
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 500, color: '#8A8A8A' }}>{kpi.label}</span>
              <span className="tabular" style={{ fontSize: 26, fontWeight: 800, lineHeight: 1, letterSpacing: '-0.02em', color: kpi.color }}>
                {kpi.value}
              </span>
              <span style={{ fontSize: 11.5, color: '#8A8A8A' }}>{kpi.sub}</span>
            </button>
          );
        })}
      </div>

      {/* 2-Column Responsive Bento Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Toolbar + Rows or Boxes */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Sticky Unified Toolbar: Filter Pills + Search + Rows/Boxes Toggle */}
          <div
            style={{
              position: 'sticky',
              top: -20,
              zIndex: 15,
              marginTop: -20,
              paddingTop: 20,
              paddingBottom: 24,
              marginBottom: -10,
              background: 'linear-gradient(to bottom, #F0F0ED 65%, rgba(240, 240, 237, 0.85) 82%, rgba(240, 240, 237, 0) 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10
            }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                flexWrap: 'wrap',
                backgroundColor: '#FFFFFF',
                padding: 5,
                borderRadius: 999,
                border: '1px solid #E2E2DF',
                boxShadow: '0 1px 3px rgba(17, 17, 17, 0.04)'
              }}
            >
              {filterTabs.map(tab => {
                const active = filterTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setFilterTab(tab.id);
                      haptics.impactLight();
                    }}
                    style={{
                      height: 34,
                      padding: '0 14px',
                      borderRadius: 999,
                      border: 'none',
                      backgroundColor: active ? '#C8F031' : 'transparent',
                      color: active ? '#111111' : '#555552',
                      fontSize: 12.5,
                      fontWeight: active ? 600 : 500,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      cursor: 'pointer'
                    }}
                  >
                    <span>{tab.label}</span>
                    <span className="tabular" style={{ fontSize: 11, opacity: active ? 0.85 : 0.65 }}>{tab.count}</span>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  height: 44,
                  width: 210,
                  padding: '0 14px',
                  borderRadius: 999,
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E6E6E3'
                }}
              >
                <Search size={13} color="#8A8A8A" />
                <input
                  type="text"
                  placeholder="Search alerts…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    outline: 'none',
                    fontSize: 12.5,
                    color: '#111111',
                    width: '100%'
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', color: '#8A8A8A', display: 'inline-flex' }}
                    aria-label="Clear search"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  padding: 5,
                  borderRadius: 999,
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E2DF',
                  boxShadow: '0 1px 3px rgba(17, 17, 17, 0.04)'
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setDisplayMode('rows');
                    haptics.impactLight();
                  }}
                  style={{
                    height: 34,
                    padding: '0 12px',
                    borderRadius: 999,
                    border: 'none',
                    backgroundColor: displayMode === 'rows' ? '#F2F2EF' : 'transparent',
                    color: displayMode === 'rows' ? '#111111' : '#6B6B68',
                    fontSize: 12.5,
                    fontWeight: displayMode === 'rows' ? 600 : 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    cursor: 'pointer'
                  }}
                >
                  <LayoutList size={13} />
                  <span>Rows</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDisplayMode('boxes');
                    haptics.impactLight();
                  }}
                  style={{
                    height: 34,
                    padding: '0 12px',
                    borderRadius: 999,
                    border: 'none',
                    backgroundColor: displayMode === 'boxes' ? '#F2F2EF' : 'transparent',
                    color: displayMode === 'boxes' ? '#111111' : '#6B6B68',
                    fontSize: 12.5,
                    fontWeight: displayMode === 'boxes' ? 600 : 500,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    cursor: 'pointer'
                  }}
                >
                  <LayoutGrid size={13} />
                  <span>Boxes</span>
                </button>
              </div>
            </div>
          </div>

          {filteredActiveContracts.length === 0 ? (
            <div
              style={{
                padding: 36,
                borderRadius: 24,
                backgroundColor: '#FFFFFF',
                border: '1px solid #E8E8E5',
                textAlign: 'center'
              }}
            >
              <Clock size={22} color="#8A8A8A" style={{ margin: '0 auto 10px auto' }} />
              <div style={{ fontSize: 14, fontWeight: 700, color: '#111111' }}>No matching alerts</div>
              <p style={{ fontSize: 12.5, color: '#8A8A8A', margin: '4px 0 14px 0' }}>
                Try clearing your search or switching back to all notice windows.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilterTab('all');
                  setSearchQuery('');
                }}
                style={{
                  height: 34,
                  padding: '0 14px',
                  borderRadius: 999,
                  border: '1px solid #E6E6E3',
                  backgroundColor: '#F4F4F2',
                  color: '#111111',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Reset filters
              </button>
            </div>
          ) : displayMode === 'boxes' ? (
            renderBoxesGrid(filteredActiveContracts)
          ) : filterTab === 'all' ? (
            <>
              {renderSection('Overdue · Past notice', groupedContracts.overdue, '#E11D48')}
              {renderSection('Due this week (≤ 7 days)', groupedContracts.thisWeek, '#D97706')}
              {renderSection('Next 30 days', groupedContracts.next30, '#111111')}
              {renderSection('Later (> 30 days)', groupedContracts.later, '#16A34A')}
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filteredActiveContracts.map(renderRowCard)}
            </div>
          )}
        </div>

        {/* Right Column: Compact Alert Overview + Bottom Msg Builder */}
        <div className="lg:col-span-5 sticky top-4">
          {activeContract ? (
            <div
              style={{
                borderRadius: 24,
                backgroundColor: '#FFFFFF',
                border: '1px solid #E8E8E5',
                padding: 20,
                minHeight: 390,
                boxShadow: '0 2px 12px rgba(17, 17, 17, 0.04)',
                display: 'flex',
                flexDirection: 'column',
                gap: 16
              }}
            >
              {/* Header (General title, no project/contract name) */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #EFEFED', paddingBottom: 10, gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: '#C8F031', display: 'inline-block' }} />
                  <h4 style={{ fontSize: 15, fontWeight: 700, color: '#111111', margin: 0 }}>
                    Alert Overview
                  </h4>
                </div>
                <span style={{ fontSize: 11.5, fontWeight: 600, color: '#8A8A8A' }}>
                  {summaryStats.total} active
                </span>
              </div>

              {/* Minimal Top Analytics: Exposure + 5-Bar Capsule Chart */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 500, color: '#8A8A8A' }}>Exposure in alerts</div>
                  <div className="tabular" style={{ fontSize: 34, fontWeight: 800, color: '#111111', lineHeight: 1.05, letterSpacing: '-0.03em', marginTop: 4 }}>
                    {format(summaryStats.totalExposure)}
                  </div>
                </div>

                {/* 5-bar capsule mini-chart */}
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 40, flexShrink: 0 }} title="Overdue | <=7d | 8-14d | 15-30d | >30d">
                  {summaryStats.buckets.map((count, idx) => {
                    const pct = count === 0 ? 12 : Math.max(22, Math.round((count / summaryStats.maxBucket) * 100));
                    const fill = idx === 0 ? '#E11D48' : idx <= 2 ? '#111111' : '#C8F031';
                    return (
                      <div
                        key={idx}
                        style={{
                          width: 8,
                          height: 38,
                          borderRadius: 999,
                          backgroundColor: '#EFEFED',
                          display: 'flex',
                          alignItems: 'flex-end',
                          overflow: 'hidden'
                        }}
                      >
                        <div
                          style={{
                            width: '100%',
                            height: `${pct}%`,
                            borderRadius: 999,
                            backgroundColor: count === 0 ? '#DCDCD8' : fill,
                            transition: 'height 220ms ease'
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Minimal Segmented Arc Gauge: Escalation Coverage */}
              <div style={{ flex: 1, padding: '14px 16px', borderRadius: 16, backgroundColor: '#F6F6F4', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#111111' }}>Escalation coverage</span>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 10.5, color: '#8A8A8A' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#C8F031' }} /> Sent
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#111111' }} /> Urgent
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#D4D4D0' }} /> Open
                    </span>
                  </div>
                </div>

                <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'flex-end', height: 96 }}>
                  <svg width="184" height="96" viewBox="0 0 200 106">
                    {Array.from({ length: 18 }).map((_, i) => {
                      const totalTicks = 18;
                      const sentTicks = summaryStats.total > 0 ? Math.round((sentCount / summaryStats.total) * totalTicks) : 0;
                      const urgentTicks = summaryStats.total > 0 ? Math.round((summaryStats.urgentCount / summaryStats.total) * totalTicks) : 0;
                      const color = i < sentTicks
                        ? '#C8F031'
                        : i < Math.min(totalTicks, sentTicks + urgentTicks)
                        ? '#111111'
                        : '#E2E2DE';
                      const angleDeg = -180 + (i / (totalTicks - 1)) * 180;
                      const rad = (angleDeg * Math.PI) / 180;
                      const rInner = 66;
                      const rOuter = 86;
                      const cx = 100;
                      const cy = 96;
                      const x1 = cx + rInner * Math.cos(rad);
                      const y1 = cy + rInner * Math.sin(rad);
                      const x2 = cx + rOuter * Math.cos(rad);
                      const y2 = cy + rOuter * Math.sin(rad);
                      return (
                        <line
                          key={i}
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke={color}
                          strokeWidth="7"
                          strokeLinecap="round"
                        />
                      );
                    })}
                  </svg>
                  <div style={{ position: 'absolute', bottom: 2, textAlign: 'center' }}>
                    <div className="tabular" style={{ fontSize: 22, fontWeight: 800, color: '#111111', lineHeight: 1 }}>
                      {summaryStats.notifiedPct}%
                    </div>
                    <div style={{ fontSize: 10.5, color: '#8A8A8A', marginTop: 1 }}>Notified</div>
                  </div>
                </div>
              </div>

              {/* Bottom-Edge CTA: Open Msg Builder */}
              <button
                type="button"
                onClick={() => openCustomDrawer()}
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: 14,
                  backgroundColor: '#111111',
                  border: '1px solid #111111',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  textAlign: 'left',
                  cursor: 'pointer'
                }}
              >
                <svg
                  width="120"
                  height="120"
                  viewBox="0 0 140 140"
                  style={{ position: 'absolute', right: -24, top: -24, pointerEvents: 'none' }}
                >
                  <circle cx="70" cy="70" r="34" fill="none" stroke="#1E1E1E" strokeWidth="1.5" />
                  <circle cx="70" cy="70" r="56" fill="none" stroke="#1E1E1E" strokeWidth="1.5" />
                </svg>

                <div style={{ position: 'relative', minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#FFFFFF', letterSpacing: '-0.01em' }}>
                    Open Msg Builder
                  </div>
                  <div style={{ fontSize: 11.5, color: 'rgba(255, 255, 255, 0.6)', marginTop: 2, lineHeight: 1.35 }}>
                    Slack & Email templates with live preview
                  </div>
                </div>

                <span
                  style={{
                    position: 'relative',
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    backgroundColor: '#C8F031',
                    color: '#111111',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <ChevronRight size={16} strokeWidth={2.4} />
                </span>
              </button>
            </div>
          ) : (
            <div
              style={{
                padding: 40,
                textAlign: 'center',
                fontSize: 13,
                fontWeight: 500,
                color: '#8A8A8A',
                borderRadius: 24,
                backgroundColor: '#FFFFFF',
                border: '1px solid #E8E8E5'
              }}
            >
              Select a contract to review its escalation draft.
            </div>
          )}
        </div>
      </div>
      {/* Wide Right-Hand Custom Email Composer Drawer */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {isCustomDrawerOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setIsCustomDrawerOpen(false)}
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 90,
                backgroundColor: 'rgba(17, 17, 17, 0.55)',
                backdropFilter: 'blur(6px)',
                display: 'flex',
                alignItems: 'stretch',
                justifyContent: 'space-between'
              }}
            >
              {/* Left Area on Dark Backdrop: Live Final Email Preview */}
              <div
                className="hidden lg:flex"
                onClick={(e) => e.stopPropagation()}
                style={{
                  flex: 1,
                  minWidth: 0,
                  padding: 32,
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflowY: 'auto'
                }}
              >
                <div
                  style={{
                    width: '100%',
                    maxWidth: 520,
                    backgroundColor: '#FFFFFF',
                    borderRadius: 24,
                    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.35)',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                >
                  <div
                    style={{
                      padding: '14px 20px',
                      backgroundColor: '#F6F6F4',
                      borderBottom: '1px solid #EAEAE6',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}
                  >
                    <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#6B6B68' }}>
                      {draftChannel === 'slack' ? 'Final Slack Preview' : 'Final Email Preview'}
                    </span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '4px 10px',
                        borderRadius: 999,
                        backgroundColor: '#C8F031',
                        color: '#111111',
                        fontSize: 11,
                        fontWeight: 600
                      }}
                    >
                      Ready to send
                    </span>
                  </div>

                  {draftChannel === 'slack' ? (
                    <>
                      <div style={{ padding: '14px 20px', borderBottom: '1px solid #EFEFED', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: '#111111', color: '#C8F031', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13 }}>
                            V
                          </div>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: '#111111' }}>
                              Vesper Bot <span style={{ fontSize: 10.5, fontWeight: 600, color: '#8A8A8A', marginLeft: 4 }}>APP</span>
                            </div>
                            <div style={{ fontSize: 11.5, color: '#8A8A8A' }}>
                              Posting to <strong style={{ color: '#111111' }}>{(drawerSlackChannel === '__custom__' ? customSlackChannel : drawerSlackChannel) || '#renewals'}</strong>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div
                          style={{
                            padding: '12px 14px',
                            borderLeft: '3px solid #C8F031',
                            backgroundColor: '#F6F6F4',
                            borderRadius: '0 12px 12px 0',
                            fontSize: 13,
                            lineHeight: 1.65,
                            color: '#1A1A1A',
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word'
                          }}
                        >
                          {drawerSlackBody.trim()}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#8A8A8A' }}>
                          {VESPER_SIGNATURE}
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ padding: '16px 20px', borderBottom: '1px solid #EFEFED', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, fontSize: 12.5 }}>
                          <span style={{ color: '#8A8A8A', fontWeight: 500, width: 52, flexShrink: 0 }}>To:</span>
                          <span style={{ color: '#111111', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {(recipientEmail === '__custom__' ? customEmail : recipientEmail) || 'No recipient selected'}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, fontSize: 12.5 }}>
                          <span style={{ color: '#8A8A8A', fontWeight: 500, width: 52, flexShrink: 0 }}>Subject:</span>
                          <span style={{ color: '#111111', fontWeight: 700 }}>
                            {drawerSubject || '(No subject)'}
                          </span>
                        </div>
                      </div>

                      <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <div
                          style={{
                            fontSize: 13,
                            lineHeight: 1.65,
                            color: '#1A1A1A',
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word'
                          }}
                        >
                          {drawerBody.trim()}
                        </div>

                        <div
                          style={{
                            paddingTop: 12,
                            borderTop: '1px solid #EFEFED',
                            fontSize: 12,
                            fontWeight: 500,
                            color: '#8A8A8A'
                          }}
                        >
                          {VESPER_SIGNATURE}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <motion.div
                initial={isReduced ? false : { x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 340, damping: 34 }}
                onClick={(e) => e.stopPropagation()}
                style={{
                  width: 'min(580px, 100vw)',
                  height: '100vh',
                  flexShrink: 0,
                  marginLeft: 'auto',
                  backgroundColor: '#FFFFFF',
                  boxShadow: '-12px 0 40px rgba(17, 17, 17, 0.18)',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  boxSizing: 'border-box'
                }}
              >
                {/* Drawer Header with [Slack | Email] Toggle */}
                <div style={{ padding: '18px 24px', borderBottom: '1px solid #EFEFED', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <h3 style={{ fontSize: 17, fontWeight: 800, color: '#111111', margin: 0 }}>
                        Msg Builder
                      </h3>
                      <p style={{ fontSize: 12, color: '#8A8A8A', margin: '3px 0 0 0' }}>
                        Build Slack alerts or custom emails with live preview.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsCustomDrawerOpen(false)}
                      aria-label="Close composer"
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: '50%',
                        border: '1px solid #E6E6E3',
                        backgroundColor: '#F6F6F4',
                        color: '#111111',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer'
                      }}
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {/* Moved [Slack | Email] Pill Toggle */}
                  <div
                    style={{
                      display: 'inline-flex',
                      alignSelf: 'flex-start',
                      alignItems: 'center',
                      gap: 2,
                      padding: 3,
                      borderRadius: 999,
                      backgroundColor: '#F3F3F0',
                      border: '1px solid #E6E6E3'
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setDraftChannel('slack')}
                      style={{
                        height: 30,
                        padding: '0 14px',
                        borderRadius: 999,
                        border: 'none',
                        backgroundColor: draftChannel === 'slack' ? '#FFFFFF' : 'transparent',
                        color: draftChannel === 'slack' ? '#111111' : '#6B6B68',
                        fontSize: 12,
                        fontWeight: draftChannel === 'slack' ? 600 : 500,
                        boxShadow: draftChannel === 'slack' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        cursor: 'pointer'
                      }}
                    >
                      <MessageSquare size={12} />
                      <span>Slack</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftChannel('email')}
                      style={{
                        height: 30,
                        padding: '0 14px',
                        borderRadius: 999,
                        border: 'none',
                        backgroundColor: draftChannel === 'email' ? '#FFFFFF' : 'transparent',
                        color: draftChannel === 'email' ? '#111111' : '#6B6B68',
                        fontSize: 12,
                        fontWeight: draftChannel === 'email' ? 600 : 500,
                        boxShadow: draftChannel === 'email' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        cursor: 'pointer'
                      }}
                    >
                      <Mail size={12} />
                      <span>Email</span>
                    </button>
                  </div>
                </div>

                {/* Drawer Body */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
                  {draftChannel === 'slack' ? (
                    <>
                      {/* Contract & Slack Channel Row */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <label style={{ fontSize: 11.5, fontWeight: 600, color: '#6B6B68' }}>Contract</label>
                          <select
                            value={drawerContractId}
                            onChange={(e) => handleDrawerContractChange(e.target.value)}
                            style={{
                              height: 40,
                              padding: '0 12px',
                              borderRadius: 12,
                              backgroundColor: '#F6F6F4',
                              border: '1px solid #E2E2DF',
                              fontSize: 12.5,
                              fontWeight: 600,
                              color: '#111111',
                              outline: 'none'
                            }}
                          >
                            {enrichedContracts.map(c => (
                              <option key={c.id} value={c.id}>
                                {c.vendor_name} - {formatShortDate(c.drop_dead_date)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <label style={{ fontSize: 11.5, fontWeight: 600, color: '#6B6B68' }}>Channel / Target</label>
                          <select
                            value={drawerSlackChannel}
                            onChange={(e) => setDrawerSlackChannel(e.target.value)}
                            style={{
                              height: 40,
                              padding: '0 12px',
                              borderRadius: 12,
                              backgroundColor: '#F6F6F4',
                              border: '1px solid #E2E2DF',
                              fontSize: 12.5,
                              fontWeight: 600,
                              color: '#111111',
                              outline: 'none'
                            }}
                          >
                            {SLACK_CHANNELS.map(ch => (
                              <option key={ch} value={ch}>{ch}</option>
                            ))}
                            <option value="__custom__">Custom channel...</option>
                          </select>
                        </div>
                      </div>

                      {drawerSlackChannel === '__custom__' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <label style={{ fontSize: 11.5, fontWeight: 600, color: '#6B6B68' }}>Custom Slack Channel</label>
                          <input
                            type="text"
                            placeholder="#legal-renewals"
                            value={customSlackChannel}
                            onChange={(e) => setCustomSlackChannel(e.target.value)}
                            style={{
                              height: 40,
                              padding: '0 14px',
                              borderRadius: 12,
                              backgroundColor: '#F6F6F4',
                              border: '1px solid #E2E2DF',
                              fontSize: 13,
                              color: '#111111',
                              outline: 'none'
                            }}
                          />
                        </div>
                      )}

                      {/* Slack Templates + @Owner Toggle */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                          <label style={{ fontSize: 11.5, fontWeight: 600, color: '#6B6B68' }}>Slack Template</label>
                          <button
                            type="button"
                            onClick={() => {
                              const next = !includeOwnerName;
                              setIncludeOwnerName(next);
                              const target = enrichedContracts.find(c => c.id === drawerContractId) || activeContract;
                              const slackTpl = SLACK_TEMPLATES.find(t => t.id === drawerSlackPreset) || SLACK_TEMPLATES[0];
                              if (target) setDrawerSlackBody(slackTpl.build(target, format, next));
                              haptics.impactLight();
                            }}
                            style={{
                              height: 26,
                              padding: '0 10px',
                              borderRadius: 999,
                              border: includeOwnerName ? '1px solid #B5DC22' : '1px solid #E2E2DF',
                              backgroundColor: includeOwnerName ? '#C8F031' : '#F6F6F4',
                              color: '#111111',
                              fontSize: 11,
                              fontWeight: 600,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              cursor: 'pointer'
                            }}
                          >
                            <UserPlus size={11} />
                            <span>Include @Owner</span>
                          </button>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          {SLACK_TEMPLATES.map(t => {
                            const active = drawerSlackPreset === t.id;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => {
                                  setDrawerSlackPreset(t.id);
                                  const target = enrichedContracts.find(c => c.id === drawerContractId) || activeContract;
                                  if (target) setDrawerSlackBody(t.build(target, format, includeOwnerName));
                                  haptics.impactLight();
                                }}
                                style={{
                                  height: 28,
                                  padding: '0 11px',
                                  borderRadius: 999,
                                  border: active ? '1px solid #B5DC22' : '1px solid #E2E2DF',
                                  backgroundColor: active ? '#C8F031' : '#F6F6F4',
                                  color: '#111111',
                                  fontSize: 11.5,
                                  fontWeight: active ? 600 : 500,
                                  cursor: 'pointer'
                                }}
                              >
                                {t.label}
                              </button>
                            );
                          })}
                        </div>

                        <textarea
                          rows={7}
                          value={drawerSlackBody}
                          onChange={(e) => setDrawerSlackBody(e.target.value)}
                          placeholder="Write your custom Slack alert..."
                          style={{
                            padding: 14,
                            borderRadius: 14,
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #D8D8D4',
                            fontSize: 13,
                            lineHeight: 1.55,
                            color: '#111111',
                            outline: 'none',
                            resize: 'vertical'
                          }}
                        />
                      </div>

                      {/* Non-Editable Vesper Signature */}
                      <div
                        style={{
                          padding: '10px 14px',
                          borderRadius: 12,
                          backgroundColor: '#F6F6F4',
                          border: '1px dashed #D8D8D4',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 3,
                          userSelect: 'none'
                        }}
                      >
                        <span style={{ fontSize: 10.5, fontWeight: 600, color: '#8A8A8A', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Lock size={10} /> Auto-appended signature (locked)
                        </span>
                        <span style={{ fontSize: 12, fontWeight: 500, color: '#555552' }}>
                          {VESPER_SIGNATURE}
                        </span>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* Contract & Recipient Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: '#6B6B68' }}>Contract</label>
                      <select
                        value={drawerContractId}
                        onChange={(e) => handleDrawerContractChange(e.target.value)}
                        style={{
                          height: 40,
                          padding: '0 12px',
                          borderRadius: 12,
                          backgroundColor: '#F6F6F4',
                          border: '1px solid #E2E2DF',
                          fontSize: 12.5,
                          fontWeight: 600,
                          color: '#111111',
                          outline: 'none'
                        }}
                      >
                        {enrichedContracts.map(c => (
                          <option key={c.id} value={c.id}>
                            {c.vendor_name} - {formatShortDate(c.drop_dead_date)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: '#6B6B68' }}>Recipient (To)</label>
                      <select
                        value={recipientEmail}
                        onChange={(e) => setRecipientEmail(e.target.value)}
                        style={{
                          height: 40,
                          padding: '0 12px',
                          borderRadius: 12,
                          backgroundColor: '#F6F6F4',
                          border: '1px solid #E2E2DF',
                          fontSize: 12.5,
                          fontWeight: 600,
                          color: '#111111',
                          outline: 'none'
                        }}
                      >
                        {memberEmailOptions.map(m => (
                          <option key={m.email} value={m.email}>
                            {m.name} ({m.email})
                          </option>
                        ))}
                        <option value="__custom__">Custom email…</option>
                      </select>
                    </div>
                  </div>

                  {recipientEmail === '__custom__' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: '#6B6B68' }}>Custom Email Address</label>
                      <input
                        type="email"
                        placeholder="name@company.com"
                        value={customEmail}
                        onChange={(e) => setCustomEmail(e.target.value)}
                        style={{
                          height: 40,
                          padding: '0 14px',
                          borderRadius: 12,
                          backgroundColor: '#F6F6F4',
                          border: '1px solid #E2E2DF',
                          fontSize: 13,
                          color: '#111111',
                          outline: 'none'
                        }}
                      />
                    </div>
                  )}

                  {/* Subject Line Templates + Input */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <label style={{ fontSize: 11.5, fontWeight: 600, color: '#6B6B68' }}>Subject Line</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      {SUBJECT_TEMPLATES.map(t => {
                        const active = drawerSubjectPreset === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setDrawerSubjectPreset(t.id);
                              const target = enrichedContracts.find(c => c.id === drawerContractId) || activeContract;
                              if (target) setDrawerSubject(t.build(target, format));
                              haptics.impactLight();
                            }}
                            style={{
                              height: 28,
                              padding: '0 11px',
                              borderRadius: 999,
                              border: active ? '1px solid #B5DC22' : '1px solid #E2E2DF',
                              backgroundColor: active ? '#C8F031' : '#F6F6F4',
                              color: '#111111',
                              fontSize: 11.5,
                              fontWeight: active ? 600 : 500,
                              cursor: 'pointer'
                            }}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="text"
                      value={drawerSubject}
                      onChange={(e) => setDrawerSubject(e.target.value)}
                      placeholder="Write a custom subject line…"
                      style={{
                        height: 42,
                        padding: '0 14px',
                        borderRadius: 12,
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #D8D8D4',
                        fontSize: 13,
                        fontWeight: 600,
                        color: '#111111',
                        outline: 'none'
                      }}
                    />
                  </div>

                  {/* Message Templates + Textarea */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: '#6B6B68' }}>Message</label>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !includeOwnerName;
                          setIncludeOwnerName(next);
                          const target = enrichedContracts.find(c => c.id === drawerContractId) || activeContract;
                          const bodyTpl = EMAIL_TEMPLATES.find(t => t.id === drawerBodyPreset) || EMAIL_TEMPLATES[0];
                          if (target) setDrawerBody(bodyTpl.build(target, format, next));
                          haptics.impactLight();
                        }}
                        style={{
                          height: 26,
                          padding: '0 10px',
                          borderRadius: 999,
                          border: includeOwnerName ? '1px solid #B5DC22' : '1px solid #E2E2DF',
                          backgroundColor: includeOwnerName ? '#C8F031' : '#F6F6F4',
                          color: '#111111',
                          fontSize: 11,
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          cursor: 'pointer'
                        }}
                      >
                        <UserPlus size={11} />
                        <span>Include Owner Name</span>
                      </button>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      {EMAIL_TEMPLATES.map(t => {
                        const active = drawerBodyPreset === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setDrawerBodyPreset(t.id);
                              const target = enrichedContracts.find(c => c.id === drawerContractId) || activeContract;
                              if (target) setDrawerBody(t.build(target, format, includeOwnerName));
                              haptics.impactLight();
                            }}
                            style={{
                              height: 28,
                              padding: '0 11px',
                              borderRadius: 999,
                              border: active ? '1px solid #B5DC22' : '1px solid #E2E2DF',
                              backgroundColor: active ? '#C8F031' : '#F6F6F4',
                              color: '#111111',
                              fontSize: 11.5,
                              fontWeight: active ? 600 : 500,
                              cursor: 'pointer'
                            }}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>

                    <textarea
                      rows={7}
                      value={drawerBody}
                      onChange={(e) => setDrawerBody(e.target.value)}
                      placeholder="Write your custom email message…"
                      style={{
                        padding: 14,
                        borderRadius: 14,
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #D8D8D4',
                        fontSize: 13,
                        lineHeight: 1.55,
                        color: '#111111',
                        outline: 'none',
                        resize: 'vertical'
                      }}
                    />
                  </div>

                  {/* Non-Editable Vesper Signature */}
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: 12,
                      backgroundColor: '#F6F6F4',
                      border: '1px dashed #D8D8D4',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 3,
                      userSelect: 'none'
                    }}
                  >
                    <span style={{ fontSize: 10.5, fontWeight: 600, color: '#8A8A8A', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Lock size={10} /> Auto-appended signature (locked)
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 500, color: '#555552' }}>
                      {VESPER_SIGNATURE}
                    </span>
                  </div>
                    </>
                  )}
                </div>

                {/* Drawer Footer */}
                <div style={{ padding: '14px 24px', borderTop: '1px solid #EFEFED', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                  {draftChannel === 'slack' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => drawerContractId && toggleSent(drawerContractId)}
                        style={{
                          height: 40,
                          padding: '0 16px',
                          borderRadius: 999,
                          backgroundColor: sentIds.includes(drawerContractId) ? '#ECFCCB' : '#F4F4F2',
                          border: '1px solid #E2E2DF',
                          color: '#111111',
                          fontSize: 12.5,
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        {sentIds.includes(drawerContractId) ? 'Sent ✓' : 'Mark Sent'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const fullSlack = `${drawerSlackBody.trim()}\n\n${VESPER_SIGNATURE}`;
                          navigator.clipboard.writeText(fullSlack);
                          setDrawerCopied(true);
                          haptics.notificationSuccess();
                          setTimeout(() => setDrawerCopied(false), 2000);
                        }}
                        style={{
                          height: 40,
                          padding: '0 20px',
                          borderRadius: 999,
                          border: 'none',
                          backgroundColor: '#C8F031',
                          color: '#111111',
                          fontSize: 13,
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 7,
                          cursor: 'pointer'
                        }}
                      >
                        {drawerCopied ? <Check size={14} /> : <Copy size={14} />}
                        <span>{drawerCopied ? 'Copied Slack' : 'Copy Slack message'}</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const cleanBody = drawerBody.trim();
                          const fullText = `To: ${(recipientEmail === '__custom__' ? customEmail : recipientEmail) || ''}\nSubject: ${drawerSubject.trim()}\n\n${cleanBody}\n\n${VESPER_SIGNATURE}`;
                          navigator.clipboard.writeText(fullText);
                          setDrawerCopied(true);
                          haptics.notificationSuccess();
                          setTimeout(() => setDrawerCopied(false), 2000);
                        }}
                        style={{
                          height: 40,
                          padding: '0 16px',
                          borderRadius: 999,
                          backgroundColor: '#F4F4F2',
                          border: '1px solid #E2E2DF',
                          color: '#111111',
                          fontSize: 12.5,
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          cursor: 'pointer'
                        }}
                      >
                        {drawerCopied ? <Check size={14} color="#16A34A" /> : <Copy size={14} />}
                        <span>{drawerCopied ? 'Copied full email' : 'Copy full email'}</span>
                      </button>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <a
                          href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipientEmail === '__custom__' ? customEmail : recipientEmail)}&su=${encodeURIComponent(drawerSubject.trim())}&body=${encodeURIComponent(`${drawerBody.trim()}\n\n${VESPER_SIGNATURE}`)}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            height: 40,
                            padding: '0 14px',
                            borderRadius: 999,
                            backgroundColor: '#F4F4F2',
                            border: '1px solid #E2E2DF',
                            color: '#111111',
                            fontSize: 12.5,
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            textDecoration: 'none'
                          }}
                        >
                          <span>Gmail</span>
                        </a>

                        <a
                          href={`mailto:${encodeURIComponent(recipientEmail === '__custom__' ? customEmail : recipientEmail)}?subject=${encodeURIComponent(drawerSubject.trim())}&body=${encodeURIComponent(`${drawerBody.trim()}\n\n${VESPER_SIGNATURE}`.replace(/\n/g, '\r\n'))}`}
                          style={{
                            height: 40,
                            padding: '0 20px',
                            borderRadius: 999,
                            backgroundColor: '#C8F031',
                            color: '#111111',
                            fontSize: 13,
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 7,
                            textDecoration: 'none'
                          }}
                        >
                          <Mail size={14} strokeWidth={2.2} />
                          <span>Send email</span>
                        </a>
                      </div>
                    </>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </motion.div>
  );
}
