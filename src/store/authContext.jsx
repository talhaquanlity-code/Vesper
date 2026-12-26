import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase.js';
import { api } from '../data/api.js';
import { storage } from './storageAdapter.js';

const AuthContext = createContext(null);

const ACCESS_POLICY_KEY = 'vesper_access_policy_v1';
const PENDING_INVITE_TOKEN_KEY = 'vesper_pending_invite_token';

export const ROLES = {
  ADMIN: 'admin',
  MEMBER: 'member'
};

export const ALL_PAGE_IDS = ['radar', 'contracts', 'reminders', 'savings', 'import', 'team', 'settings'];

export function getDefaultPermissionsForRole(role) {
  if (role === ROLES.ADMIN) {
    return {
      allowedPages: [...ALL_PAGE_IDS],
      canViewOthersData: true,
      canViewNumbers: true
    };
  }
  return {
    allowedPages: ['radar', 'contracts', 'reminders', 'savings', 'import', 'team'],
    canViewOthersData: true,
    canViewNumbers: true
  };
}

function loadAccessPolicy() {
  try {
    const raw = localStorage.getItem(ACCESS_POLICY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        hideNumbersGlobal: Boolean(parsed.hideNumbersGlobal),
        memberPermissions:
          parsed.memberPermissions && typeof parsed.memberPermissions === 'object'
            ? parsed.memberPermissions
            : {}
      };
    }
  } catch {
    // ignore
  }
  return { hideNumbersGlobal: false, memberPermissions: {} };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState(() => storage.getActiveWorkspaceId());
  const [orgMembers, setOrgMembers] = useState([]);
  const [workspaceInvites, setWorkspaceInvites] = useState([]);
  const [pendingInvites, setPendingInvites] = useState([]);
  const [urlInvite, setUrlInvite] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(() => {
    try {
      return (
        window.location.pathname === '/reset-password' ||
        window.location.hash.includes('type=recovery')
      );
    } catch {
      return false;
    }
  });

  const [blurMemberNames, setBlurMemberNamesState] = useState(() => {
    try {
      return localStorage.getItem('vesper_blur_member_names') === 'true';
    } catch {
      return false;
    }
  });
  const [accessPolicy, setAccessPolicy] = useState(() => loadAccessPolicy());
  const [previewBackupUser, setPreviewBackupUser] = useState(null);

  // Capture ?invite=<token> from URL on initial load
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('invite');
      if (token) {
        sessionStorage.setItem(PENDING_INVITE_TOKEN_KEY, token);
      }
    } catch {
      // ignore
    }
  }, []);

  const loadWorkspaceDetails = useCallback(async (wsId, userId, role) => {
    if (!wsId || !userId) {
      setOrgMembers([]);
      setWorkspaceInvites([]);
      return;
    }
    try {
      const members = await api.getWorkspaceMembers(wsId, userId);
      setOrgMembers(members);
      if (role === ROLES.ADMIN) {
        const invites = await api.getWorkspaceInvites(wsId);
        setWorkspaceInvites(invites);
      } else {
        setWorkspaceInvites([]);
      }
    } catch (err) {
      console.error('Failed to load workspace details:', err);
    }
  }, []);

  const hydrateUserSession = useCallback(async (nextSession) => {
    if (!nextSession?.user) {
      setProfile(null);
      setWorkspaces([]);
      setOrgMembers([]);
      setWorkspaceInvites([]);
      setPendingInvites([]);
      setUrlInvite(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const userId = nextSession.user.id;
      const [prof, wsList, myInvites] = await Promise.all([
        api.getProfile(userId),
        api.listMyWorkspaces(userId),
        api.getMyPendingInvites().catch(() => [])
      ]);

      setProfile(prof);
      setWorkspaces(wsList);
      setPendingInvites(myInvites || []);

      // Check URL invite token if present
      let tokenFromStorage = null;
      try {
        tokenFromStorage = sessionStorage.getItem(PENDING_INVITE_TOKEN_KEY);
      } catch {
        // ignore
      }
      if (tokenFromStorage) {
        const inv = await api.getInviteByToken(tokenFromStorage).catch(() => null);
        setUrlInvite(inv || null);
      } else {
        setUrlInvite(null);
      }

      const storedWsId = storage.getActiveWorkspaceId();
      const matchedWs = wsList.find(w => w.id === storedWsId) || wsList[0] || null;
      const nextWsId = matchedWs?.id || null;
      setActiveWorkspaceId(nextWsId);
      storage.setActiveWorkspaceId(nextWsId);

      if (matchedWs) {
        await loadWorkspaceDetails(matchedWs.id, userId, matchedWs.role);
      } else {
        setOrgMembers([]);
        setWorkspaceInvites([]);
      }
    } catch (err) {
      console.error('Failed to hydrate Supabase session:', err);
    } finally {
      setIsLoading(false);
    }
  }, [loadWorkspaceDetails]);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      hydrateUserSession(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      setSession(nextSession);
      hydrateUserSession(nextSession);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [hydrateUserSession]);

  const currentOrg = useMemo(() => {
    const ws = workspaces.find(w => w.id === activeWorkspaceId) || workspaces[0] || null;
    if (!ws) return null;
    return {
      ...ws,
      seats_used: orgMembers.length || 1,
      seats_total: 25,
      plan: ws.role === ROLES.ADMIN ? 'Admin Workspace' : 'Team Workspace'
    };
  }, [workspaces, activeWorkspaceId, orgMembers.length]);

  const baseCurrentUser = useMemo(() => {
    if (!session?.user) return null;
    const fullName =
      profile?.full_name ||
      session.user.user_metadata?.full_name ||
      session.user.email?.split('@')[0] ||
      'User';
    const initials =
      fullName
        .split(/\s+/)
        .map(p => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'U';
    const role = currentOrg?.role || ROLES.ADMIN;
    const jobTitle = currentOrg?.job_title || 'Founder';
    return {
      id: session.user.id,
      email: profile?.email || session.user.email,
      name: fullName,
      full_name: fullName,
      avatar: profile?.avatar_url || null,
      initials,
      role,
      job_title: jobTitle,
      title: jobTitle,
      preferences: profile?.preferences || {
        customCursorEnabled: true,
        defaultWindowDays: 90,
        reminderThresholds: [60, 30, 14, 7, 1]
      },
      is_current_user: true
    };
  }, [session?.user, profile, currentOrg]);

  const currentUser = previewBackupUser ? orgMembers.find(m => m.id === previewBackupUser.previewTargetId) || baseCurrentUser : baseCurrentUser;

  // Auth Actions
  const signInWithPassword = async ({ email, password }) => {
    setAuthError(null);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthError(error.message);
      throw error;
    }
    return data;
  };

  const signUp = async ({ email, password, fullName }) => {
    setAuthError(null);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName || email.split('@')[0]
        }
      }
    });
    if (error) {
      setAuthError(error.message);
      throw error;
    }
    return data;
  };

  const signInWithGoogle = async () => {
    setAuthError(null);
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    });
    if (error) {
      setAuthError(error.message);
      throw error;
    }
    return data;
  };

  const sendPasswordReset = async (email) => {
    setAuthError(null);
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`
    });
    if (error) {
      setAuthError(error.message);
      throw error;
    }
    return data;
  };

  const updatePassword = async (newPassword) => {
    setAuthError(null);
    const { data, error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setAuthError(error.message);
      throw error;
    }
    setIsPasswordRecovery(false);
    try {
      if (window.location.pathname === '/reset-password' || window.location.hash.includes('type=recovery')) {
        window.history.replaceState({}, '', '/');
      }
    } catch {
      // ignore
    }
    return data;
  };

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false);
    try {
      if (window.location.pathname === '/reset-password') {
        window.history.replaceState({}, '', '/');
      }
    } catch {
      // ignore
    }
  }, []);

  const logout = async () => {
    setPreviewBackupUser(null);
    await supabase.auth.signOut();
    storage.setActiveWorkspaceId(null);
  };

  // Workspace Actions
  const switchWorkspace = useCallback(async (workspaceId) => {
    const target = workspaces.find(w => w.id === workspaceId);
    if (!target || !session?.user) return;
    setActiveWorkspaceId(workspaceId);
    storage.setActiveWorkspaceId(workspaceId);
    await loadWorkspaceDetails(workspaceId, session.user.id, target.role);
  }, [workspaces, session?.user, loadWorkspaceDetails]);

  const createWorkspace = useCallback(async ({ name, currency = 'USD', creatorTitle = 'Founder' }) => {
    if (!session?.user) return null;
    const ws = await api.createWorkspace({ name, currency, creatorTitle });
    const wsList = await api.listMyWorkspaces(session.user.id);
    setWorkspaces(wsList);
    setActiveWorkspaceId(ws.id);
    storage.setActiveWorkspaceId(ws.id);
    await loadWorkspaceDetails(ws.id, session.user.id, ROLES.ADMIN);
    return ws;
  }, [session?.user, loadWorkspaceDetails]);

  const updateOrg = useCallback(async (updates) => {
    if (!activeWorkspaceId) return null;
    const patch = {};
    if (updates.name !== undefined) patch.name = updates.name;
    if (updates.currency !== undefined) patch.currency = updates.currency;
    const updated = await api.updateWorkspace(activeWorkspaceId, patch);
    setWorkspaces(prev => prev.map(w => (w.id === activeWorkspaceId ? { ...w, ...updated } : w)));
    return updated;
  }, [activeWorkspaceId]);

  const deleteWorkspace = useCallback(async (workspaceId) => {
    if (!session?.user) return;
    await api.deleteWorkspace(workspaceId);
    const wsList = await api.listMyWorkspaces(session.user.id);
    setWorkspaces(wsList);
    const nextWs = wsList[0] || null;
    setActiveWorkspaceId(nextWs?.id || null);
    storage.setActiveWorkspaceId(nextWs?.id || null);
    if (nextWs) {
      await loadWorkspaceDetails(nextWs.id, session.user.id, nextWs.role);
    } else {
      setOrgMembers([]);
      setWorkspaceInvites([]);
    }
  }, [session?.user, loadWorkspaceDetails]);

  // Member & Invite Actions
  const inviteMember = useCallback(async ({ email, role = ROLES.MEMBER, title = 'Team Member' }) => {
    if (!activeWorkspaceId || !session?.user) return null;
    const invite = await api.createWorkspaceInvite({
      workspaceId: activeWorkspaceId,
      email,
      role: role === ROLES.ADMIN ? ROLES.ADMIN : ROLES.MEMBER,
      jobTitle: title,
      invitedBy: session.user.id
    });
    setWorkspaceInvites(prev => [invite, ...prev]);
    return invite;
  }, [activeWorkspaceId, session?.user]);

  const revokeInvite = useCallback(async (inviteId) => {
    await api.revokeWorkspaceInvite(inviteId);
    setWorkspaceInvites(prev => prev.filter(i => i.id !== inviteId));
  }, []);

  const acceptInvite = useCallback(async (token) => {
    if (!session?.user) return null;
    const res = await api.acceptWorkspaceInvite(token);
    try {
      sessionStorage.removeItem(PENDING_INVITE_TOKEN_KEY);
      if (window.location.search.includes('invite=')) {
        window.history.replaceState({}, '', window.location.pathname + window.location.hash);
      }
    } catch {
      // ignore
    }
    setUrlInvite(null);
    const [wsList, myInvites] = await Promise.all([
      api.listMyWorkspaces(session.user.id),
      api.getMyPendingInvites().catch(() => [])
    ]);
    setWorkspaces(wsList);
    setPendingInvites(myInvites);
    if (res?.workspace_id) {
      setActiveWorkspaceId(res.workspace_id);
      storage.setActiveWorkspaceId(res.workspace_id);
      await loadWorkspaceDetails(res.workspace_id, session.user.id, res.role);
    }
    return res;
  }, [session?.user, loadWorkspaceDetails]);

  const declineInvite = useCallback(async (token) => {
    await api.declineWorkspaceInvite(token);
    try {
      sessionStorage.removeItem(PENDING_INVITE_TOKEN_KEY);
      if (window.location.search.includes('invite=')) {
        window.history.replaceState({}, '', window.location.pathname + window.location.hash);
      }
    } catch {
      // ignore
    }
    setUrlInvite(null);
    const myInvites = await api.getMyPendingInvites().catch(() => []);
    setPendingInvites(myInvites);
  }, []);

  const updateMember = useCallback(async (userId, updates) => {
    if (!activeWorkspaceId) return;
    await api.updateWorkspaceMember(activeWorkspaceId, userId, updates);
    setOrgMembers(prev =>
      prev.map(m =>
        m.id === userId
          ? {
              ...m,
              ...updates,
              title: updates.job_title !== undefined ? updates.job_title : m.title
            }
          : m
      )
    );
    if (userId === session?.user?.id) {
      setWorkspaces(prev =>
        prev.map(w => (w.id === activeWorkspaceId ? { ...w, ...updates } : w))
      );
    }
  }, [activeWorkspaceId, session?.user?.id]);

  const updateMemberRole = useCallback(async (userId, newRole) => {
    return updateMember(userId, { role: newRole });
  }, [updateMember]);

  const removeMember = useCallback(async (userId) => {
    if (!activeWorkspaceId) return;
    await api.removeWorkspaceMember(activeWorkspaceId, userId);
    setOrgMembers(prev => prev.filter(m => m.id !== userId));
  }, [activeWorkspaceId]);

  const updateCurrentUser = useCallback(async (updates) => {
    if (!session?.user) return;
    const profilePatch = {};
    if (updates.name !== undefined || updates.full_name !== undefined) {
      profilePatch.full_name = updates.full_name ?? updates.name;
    }
    if (updates.avatar !== undefined) {
      profilePatch.avatar_url = updates.avatar;
    }
    if (Object.keys(profilePatch).length > 0) {
      const updated = await api.updateProfile(session.user.id, profilePatch);
      setProfile(updated);
    }
    if (updates.title !== undefined && activeWorkspaceId) {
      await updateMember(session.user.id, { job_title: updates.title });
    }
  }, [session?.user, activeWorkspaceId, updateMember]);

  const updatePreferences = useCallback(async (patch) => {
    if (!session?.user) return null;
    const currentPrefs = profile?.preferences || {
      customCursorEnabled: true,
      defaultWindowDays: 90,
      reminderThresholds: [60, 30, 14, 7, 1]
    };
    const nextPrefs = { ...currentPrefs, ...patch };
    setProfile(prev => (prev ? { ...prev, preferences: nextPrefs } : prev));
    return api.updatePreferences(session.user.id, nextPrefs);
  }, [session?.user, profile?.preferences]);

  // Access Policy Helpers
  const persistAccessPolicy = useCallback((nextPolicy) => {
    try {
      localStorage.setItem(ACCESS_POLICY_KEY, JSON.stringify(nextPolicy));
    } catch {
      // ignore
    }
  }, []);

  const setHideNumbersGlobal = useCallback((val) => {
    const nextVal = Boolean(val);
    setAccessPolicy(prev => {
      const next = { ...prev, hideNumbersGlobal: nextVal };
      persistAccessPolicy(next);
      return next;
    });
  }, [persistAccessPolicy]);

  const getMemberPermissions = useCallback((memberOrId) => {
    const member = typeof memberOrId === 'string'
      ? orgMembers.find(m => m.id === memberOrId)
      : memberOrId;
    const id = typeof memberOrId === 'string' ? memberOrId : member?.id;
    const role = member?.role || ROLES.MEMBER;
    const defaults = getDefaultPermissionsForRole(role);
    if (role === ROLES.ADMIN) return defaults;
    const custom = id ? accessPolicy.memberPermissions?.[id] : null;
    if (!custom) return defaults;
    return {
      allowedPages: Array.isArray(custom.allowedPages) ? custom.allowedPages : defaults.allowedPages,
      canViewOthersData: typeof custom.canViewOthersData === 'boolean' ? custom.canViewOthersData : defaults.canViewOthersData,
      canViewNumbers: typeof custom.canViewNumbers === 'boolean' ? custom.canViewNumbers : defaults.canViewNumbers
    };
  }, [accessPolicy.memberPermissions, orgMembers]);

  const updateMemberPermissions = useCallback((memberId, patch) => {
    if (!memberId) return;
    setAccessPolicy(prev => {
      const member = orgMembers.find(m => m.id === memberId);
      const base = prev.memberPermissions?.[memberId] || getDefaultPermissionsForRole(member?.role || ROLES.MEMBER);
      const next = {
        ...prev,
        memberPermissions: {
          ...prev.memberPermissions,
          [memberId]: { ...base, ...patch }
        }
      };
      persistAccessPolicy(next);
      return next;
    });
  }, [orgMembers, persistAccessPolicy]);

  const previewAsMember = useCallback((member) => {
    if (!member || baseCurrentUser?.role !== ROLES.ADMIN) return;
    setPreviewBackupUser({ ...baseCurrentUser, previewTargetId: member.id });
  }, [baseCurrentUser]);

  const exitMemberPreview = useCallback(() => {
    setPreviewBackupUser(null);
  }, []);

  const setBlurMemberNames = useCallback((val) => {
    const next = Boolean(val);
    setBlurMemberNamesState(next);
    try {
      localStorage.setItem('vesper_blur_member_names', String(next));
    } catch {
      // ignore
    }
  }, []);

  const shouldBlurName = useCallback((nameOrId) => {
    if (!blurMemberNames) return false;
    if (currentUser?.role === ROLES.ADMIN) return false;
    if (!nameOrId) return false;
    if (nameOrId === currentUser?.id || nameOrId === currentUser?.name || nameOrId === currentUser?.email) {
      return false;
    }
    return true;
  }, [blurMemberNames, currentUser]);

  const isAdmin = currentUser?.role === ROLES.ADMIN;
  const currentPermissions = getMemberPermissions(currentUser);

  const canAccessPage = useCallback((pageId) => {
    if (pageId === 'profile' || pageId === 'tours') return true;
    if (isAdmin) return true;
    return currentPermissions.allowedPages.includes(pageId);
  }, [isAdmin, currentPermissions.allowedPages]);

  const canViewOthersData = isAdmin || currentPermissions.canViewOthersData;
  const isNumbersLockedByAdmin = !isAdmin && (accessPolicy.hideNumbersGlobal || !currentPermissions.canViewNumbers);
  const canViewNumbers = isAdmin ? !accessPolicy.hideNumbersGlobal : !isNumbersLockedByAdmin;

  const value = {
    session,
    isLoggedIn: Boolean(session?.user),
    isLoading,
    authError,
    currentUser,
    isAdmin,
    workspaces,
    currentOrg,
    activeWorkspaceId,
    switchWorkspace,
    createWorkspace,
    updateOrg,
    deleteWorkspace,
    orgMembers,
    workspaceInvites,
    pendingInvites,
    urlInvite,
    inviteMember,
    revokeInvite,
    acceptInvite,
    declineInvite,
    updateMember,
    removeMember,
    updateMemberRole,
    updateCurrentUser,
    preferences: currentUser?.preferences || { customCursorEnabled: true, defaultWindowDays: 90, reminderThresholds: [60, 30, 14, 7, 1] },
    updatePreferences,
    signInWithPassword,
    signUp,
    signInWithGoogle,
    sendPasswordReset,
    updatePassword,
    clearPasswordRecovery,
    isPasswordRecovery,
    logout,
    blurMemberNames,
    setBlurMemberNames,
    shouldBlurName,
    accessPolicy,
    setHideNumbersGlobal,
    getMemberPermissions,
    updateMemberPermissions,
    currentPermissions,
    canAccessPage,
    canViewOthersData,
    canViewNumbers,
    isNumbersLockedByAdmin,
    previewBackupUser,
    previewAsMember,
    exitMemberPreview,
    ROLES,
    ALL_PAGE_IDS
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
