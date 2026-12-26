import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Shield, Activity, X } from 'lucide-react';
import { useNotifications } from '../store/notificationContext.jsx';
import { useRadar } from '../store/radarContext.jsx';
import { prefersReducedMotion } from '../lib/motion/tokens.js';

export function NotificationToast() {
  const { toastQueue = [], dismissToast, markRead } = useNotifications();
  const { selectContract, setView } = useRadar();
  const isReduced = prefersReducedMotion();

  const handleAction = (toast) => {
    if (toast.notifId) markRead(toast.notifId);
    const { id, contractId, targetView } = toast;
    dismissToast(id);
    if (contractId) {
      selectContract(contractId);
    } else if (targetView) {
      setView(targetView);
    }
  };

  return (
    <div
      className="fixed right-4 md:right-5 bottom-[84px] md:bottom-5 z-[1200] w-[calc(100vw-32px)] max-w-[360px]"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        pointerEvents: 'none'
      }}
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toastQueue.map((toast) => {
          const CategoryIcon =
            toast.category === 'security'
              ? Shield
              : toast.category === 'activity'
              ? Activity
              : Bell;
          const isDeadline = toast.category === 'deadline';

          return (
            <motion.div
              key={toast.id}
              layout={!isReduced}
              initial={isReduced ? false : { opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={isReduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              role="status"
              style={{
                pointerEvents: 'auto',
                backgroundColor: 'rgba(17, 17, 17, 0.84)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                color: '#FFFFFF',
                borderRadius: 18,
                padding: '13px 15px',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: '0 16px 40px rgba(0, 0, 0, 0.26)',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: isDeadline ? '#C8F031' : 'rgba(255, 255, 255, 0.1)',
                  color: isDeadline ? '#111111' : '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <CategoryIcon size={15} strokeWidth={2.2} />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#FFFFFF', lineHeight: 1.25 }}>
                  {toast.title}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: 'rgba(255, 255, 255, 0.68)',
                    marginTop: 2,
                    lineHeight: 1.35,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {toast.body}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                {(toast.contractId || toast.targetView) && (
                  <button
                    type="button"
                    onClick={() => handleAction(toast)}
                    style={{
                      height: 28,
                      padding: '0 11px',
                      borderRadius: 999,
                      backgroundColor: '#C8F031',
                      color: '#111111',
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {toast.actionLabel || 'View'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                    color: 'rgba(255, 255, 255, 0.72)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                >
                  <X size={13} />
                </button>
              </div>

              {(toast.durationMs ?? 7000) > 0 && (
                <motion.div
                  initial={isReduced ? false : { scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: (toast.durationMs || 7000) / 1000, ease: 'linear' }}
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: 2,
                    transformOrigin: 'left',
                    backgroundColor: isDeadline ? '#C8F031' : 'rgba(255, 255, 255, 0.45)'
                  }}
                />
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
