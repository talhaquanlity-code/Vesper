import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../data/api.js';
import { ROLES, mockUsers } from '../mocks/mockUsers.js';

const AuthContext = createContext(null);

const AUTH_STORAGE_KEY = 'rr_auth_session';

export function AuthProvider({ children }) {
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    try {
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.isLoggedIn ?? true;
      }
    } catch (e) {
      // ignore
    }
    return true; // Default logged in for developer convenience
  });

  const [onboardingStep, setOnboardingStep] = useState(() => {
    try {
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.onboardingStep || 'completed';
      }
    } catch (e) {
      // ignore
    }
    return 'completed';
  });

  const [currentUser, setCurrentUser] = useState(mockUsers[0]);
  const [currentOrg, setCurrentOrg] = useState(null);
  const [orgMembers, setOrgMembers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Sync state to local storage
  const persistSession = useCallback((loggedIn, step) => {
    try {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({ isLoggedIn: loggedIn, onboardingStep: step })
      );
    } catch (e) {
      // ignore
    }
  }, []);

  // Fetch initial data
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [user, org, members] = await Promise.all([
        api.getCurrentUser(),
        api.getOrg(),
        api.getOrgMembers()
      ]);
      setCurrentUser(user);
      setCurrentOrg(org);
      setOrgMembers(members);
    } catch (err) {
      console.error('Failed to load mock auth data:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Auth Flow
  const login = async ({ email = 'elena.rostova@meridian.internal', role = ROLES.ADMIN }) => {
    setIsLoading(true);
    // Find matching user or use default
    const existing = orgMembers.find(m => m.email.toLowerCase() === email.toLowerCase());
    let loggedUser = existing;
    if (!loggedUser) {
      loggedUser = {
        ...mockUsers[0],
        email,
        role,
        name: email.split('@')[0]
      };
    } else {
      loggedUser = { ...loggedUser, role };
    }
    setCurrentUser(loggedUser);
    setIsLoggedIn(true);
    setOnboardingStep('completed');
    persistSession(true, 'completed');
    setIsLoading(false);
  };

  const signup = async ({ email, name }) => {
    setIsLoading(true);
    const displayName = (name && name.trim()) || email.split('@')[0];
    const newUser = {
      id: `user_${Date.now()}`,
      org_id: 'org_new',
      name: displayName,
      email,
      role: ROLES.ADMIN,
      title: 'Founder / Admin',
      avatar: null,
      initials: displayName.slice(0, 2).toUpperCase(),
      status: 'active',
      is_current_user: true
    };
    setCurrentUser(newUser);
    setOnboardingStep('create_org');
    persistSession(false, 'create_org');
    setIsLoading(false);
  };

  const createOrg = async (orgPayload) => {
    setIsLoading(true);
    const newOrg = await api.createOrg(orgPayload);
    setCurrentOrg({ ...newOrg, ...orgPayload });
    setOnboardingStep('invite_team');
    persistSession(false, 'invite_team');
    setIsLoading(false);
  };

  const inviteTeam = async (invites = []) => {
    setIsLoading(true);
    for (const inv of invites) {
      if (inv.email && inv.email.trim()) {
        await api.inviteMember({ email: inv.email.trim(), role: inv.role });
      }
    }
    const members = await api.getOrgMembers();
    setOrgMembers(members);
    setIsLoggedIn(true);
    setOnboardingStep('completed');
    persistSession(true, 'completed');
    setIsLoading(false);
  };

  const skipInvite = () => {
    setIsLoggedIn(true);
    setOnboardingStep('completed');
    persistSession(true, 'completed');
  };

  const logout = () => {
    setIsLoggedIn(false);
    setOnboardingStep('login');
    persistSession(false, 'login');
  };

  // Role Switcher for Dev Preview
  const switchRole = async (newRole) => {
    const updated = await api.setCurrentUserRole(newRole);
    setCurrentUser(prev => ({ ...prev, role: newRole }));
    setOrgMembers(prev => prev.map(m => (m.is_current_user ? { ...m, role: newRole } : m)));
    return updated;
  };

  // Member Management
  const inviteMember = async (data) => {
    const newMember = await api.inviteMember(data);
    setOrgMembers(prev => [...prev, newMember]);
    if (currentOrg) {
      setCurrentOrg(prev => ({ ...prev, seats_used: prev.seats_used + 1 }));
    }
    return newMember;
  };

  const removeMember = async (userId) => {
    await api.removeMember(userId);
    setOrgMembers(prev => prev.filter(m => m.id !== userId));
    if (currentOrg) {
      setCurrentOrg(prev => ({ ...prev, seats_used: Math.max(1, prev.seats_used - 1) }));
    }
  };

  const updateMemberRole = async (userId, newRole) => {
    await api.updateMemberRole(userId, newRole);
    setOrgMembers(prev => prev.map(m => (m.id === userId ? { ...m, role: newRole } : m)));
  };

  const updateOrg = async (updates) => {
    const updated = await api.updateOrg(updates);
    setCurrentOrg(updated);
    return updated;
  };

  const value = {
    isLoggedIn,
    onboardingStep,
    currentUser,
    currentOrg,
    orgMembers,
    isLoading,
    login,
    signup,
    createOrg,
    inviteTeam,
    skipInvite,
    logout,
    switchRole,
    inviteMember,
    removeMember,
    updateMemberRole,
    updateOrg,
    ROLES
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
