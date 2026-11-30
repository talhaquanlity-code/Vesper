import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { sounds } from './sounds.js';

const isNative = typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.());

export const haptics = {
  impactLight: async () => {
    sounds.tap();
    try {
      if (isNative) {
        await Haptics.impact({ style: ImpactStyle.Light });
      } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(10);
      }
    } catch {}
  },

  impactMedium: async () => {
    sounds.pop();
    try {
      if (isNative) {
        await Haptics.impact({ style: ImpactStyle.Medium });
      } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(25);
      }
    } catch {}
  },

  notificationSuccess: async () => {
    sounds.success();
    try {
      if (isNative) {
        await Haptics.notification({ type: NotificationType.Success });
      } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([15, 50, 20]);
      }
    } catch {}
  },

  notificationWarning: async () => {
    sounds.warning();
    try {
      if (isNative) {
        await Haptics.notification({ type: NotificationType.Warning });
      } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([20, 40, 20]);
      }
    } catch {}
  },

  selectionChanged: async () => {
    sounds.tick();
    try {
      if (isNative) {
        await Haptics.selectionChanged();
      } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(8);
      }
    } catch {}
  }
};
