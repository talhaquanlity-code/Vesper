import { mockOrg } from '../mocks/mockOrg.js';
import { mockUsers, ROLES } from '../mocks/mockUsers.js';
import { mockContracts } from '../mocks/mockContracts.js';
import { mockReminders } from '../mocks/mockReminders.js';
import { mockSavingsLog } from '../mocks/mockSavingsLog.js';

// In-memory persistent state across session calls (stored in localStorage if available)
const STORAGE_KEYS = {
  ORG: 'rr_mock_org',
  USERS: 'rr_mock_users',
  CONTRACTS: 'rr_mock_contracts',
  REMINDERS: 'rr_mock_reminders',
  SAVINGS: 'rr_mock_savings'
};

function loadStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    // ignore
  }
  return fallback;
}

function saveStored(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    // ignore
  }
}

let currentOrgState = loadStored(STORAGE_KEYS.ORG, mockOrg);
let currentUsersState = loadStored(STORAGE_KEYS.USERS, mockUsers);
let currentContractsState = loadStored(STORAGE_KEYS.CONTRACTS, mockContracts);
let currentRemindersState = loadStored(STORAGE_KEYS.REMINDERS, mockReminders);
let currentSavingsState = loadStored(STORAGE_KEYS.SAVINGS, mockSavingsLog);

const delay = (ms = 60) => new Promise(res => setTimeout(res, ms));

export const api = {
  // Org
  async getOrg() {
    await delay();
    return { ...currentOrgState };
  },

  async updateOrg(updates) {
    await delay();
    currentOrgState = { ...currentOrgState, ...updates };
    saveStored(STORAGE_KEYS.ORG, currentOrgState);
    return { ...currentOrgState };
  },

  async createOrg({ name, industry, logo }) {
    await delay();
    const newOrg = {
      id: `org_${Date.now()}`,
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
      logo: logo || null,
      industry: industry || 'Software',
      seats_used: 1,
      seats_total: 15,
      plan: 'Enterprise Radar',
      created_at: new Date().toISOString()
    };
    currentOrgState = newOrg;
    saveStored(STORAGE_KEYS.ORG, currentOrgState);
    return newOrg;
  },

  // Users & Auth
  async getCurrentUser() {
    await delay();
    return currentUsersState.find(u => u.is_current_user) || currentUsersState[0];
  },

  async setCurrentUserRole(newRole) {
    await delay();
    currentUsersState = currentUsersState.map(u => {
      if (u.is_current_user) {
        return { ...u, role: newRole };
      }
      return u;
    });
    saveStored(STORAGE_KEYS.USERS, currentUsersState);
    return currentUsersState.find(u => u.is_current_user);
  },

  async getOrgMembers() {
    await delay();
    return [...currentUsersState];
  },

  async inviteMember({ email, role, title }) {
    await delay();
    const namePart = email.split('@')[0];
    const formattedName = namePart
      .split(/[._-]/)
      .map(s => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' ');

    const newMember = {
      id: `user_${Date.now()}`,
      org_id: currentOrgState.id,
      name: formattedName || 'Team Member',
      email,
      role: role || ROLES.VIEWER,
      title: title || 'Team Member',
      avatar: null,
      initials: (formattedName || 'TM')
        .split(' ')
        .map(n => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      status: 'pending',
      joined_at: new Date().toISOString(),
      is_current_user: false
    };

    currentUsersState = [...currentUsersState, newMember];
    currentOrgState.seats_used = currentUsersState.length;
    saveStored(STORAGE_KEYS.USERS, currentUsersState);
    saveStored(STORAGE_KEYS.ORG, currentOrgState);
    return newMember;
  },

  async updateMemberRole(userId, newRole) {
    await delay();
    currentUsersState = currentUsersState.map(u => {
      if (u.id === userId) {
        return { ...u, role: newRole };
      }
      return u;
    });
    saveStored(STORAGE_KEYS.USERS, currentUsersState);
    return currentUsersState.find(u => u.id === userId);
  },

  async removeMember(userId) {
    await delay();
    currentUsersState = currentUsersState.filter(u => u.id !== userId);
    currentOrgState.seats_used = currentUsersState.length;
    saveStored(STORAGE_KEYS.USERS, currentUsersState);
    saveStored(STORAGE_KEYS.ORG, currentOrgState);
    return { success: true };
  },

  // Contracts
  async getContracts() {
    await delay();
    return [...currentContractsState];
  },

  async addContract(contract) {
    await delay();
    const newContract = {
      id: `contract_${Date.now()}`,
      org_id: currentOrgState.id,
      status: 'Active',
      ...contract
    };
    currentContractsState = [newContract, ...currentContractsState];
    saveStored(STORAGE_KEYS.CONTRACTS, currentContractsState);
    return newContract;
  },

  async updateContract(id, updates) {
    await delay();
    currentContractsState = currentContractsState.map(c => {
      if (c.id === id) return { ...c, ...updates };
      return c;
    });
    saveStored(STORAGE_KEYS.CONTRACTS, currentContractsState);
    return currentContractsState.find(c => c.id === id);
  },

  // Reminders & Savings
  async getReminders() {
    await delay();
    return [...currentRemindersState];
  },

  async getSavingsLog() {
    await delay();
    return [...currentSavingsState];
  },

  async resetToDefaults() {
    await delay();
    currentOrgState = { ...mockOrg };
    currentUsersState = [...mockUsers];
    currentContractsState = [...mockContracts];
    currentRemindersState = [...mockReminders];
    currentSavingsState = [...mockSavingsLog];
    localStorage.removeItem(STORAGE_KEYS.ORG);
    localStorage.removeItem(STORAGE_KEYS.USERS);
    localStorage.removeItem(STORAGE_KEYS.CONTRACTS);
    localStorage.removeItem(STORAGE_KEYS.REMINDERS);
    localStorage.removeItem(STORAGE_KEYS.SAVINGS);
    return { success: true };
  }
};
