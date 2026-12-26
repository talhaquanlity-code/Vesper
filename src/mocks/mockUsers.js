export const ROLES = {
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  FINANCE: 'Finance',
  HR: 'HR',
  VIEWER: 'Viewer',
  CUSTOM: 'Custom'
};

export const mockUsers = [
  {
    id: 'user_elena_01',
    org_id: 'org_acme_01',
    name: 'Elena Rostova',
    email: 'elena.rostova@acme.internal',
    role: ROLES.ADMIN,
    title: 'VP Operations & Finance',
    department: 'Finance & Operations',
    location: 'San Francisco, CA',
    bio: 'Leads vendor negotiations, SaaS governance, and annual procurement budgeting.',
    avatar: null,
    initials: 'ER',
    status: 'active',
    joined_at: '2025-01-15T09:00:00Z',
    is_current_user: true
  },
  {
    id: 'user_marcus_02',
    org_id: 'org_acme_01',
    name: 'Marcus Vance',
    email: 'marcus.vance@acme.internal',
    role: ROLES.FINANCE,
    title: 'Finance Director',
    department: 'Corporate Finance',
    location: 'New York, NY',
    bio: 'Oversees quarterly spend forecasting and renewal approvals.',
    avatar: null,
    initials: 'MV',
    status: 'active',
    joined_at: '2025-02-01T10:30:00Z',
    is_current_user: false
  },
  {
    id: 'user_priya_03',
    org_id: 'org_acme_01',
    name: 'Priya Patel',
    email: 'priya.patel@acme.internal',
    role: ROLES.MANAGER,
    title: 'Procurement Lead',
    department: 'Procurement',
    location: 'Austin, TX',
    bio: 'Manages vendor onboarding, MSA redlines, and notice deadlines.',
    avatar: null,
    initials: 'PP',
    status: 'active',
    joined_at: '2025-02-10T14:15:00Z',
    is_current_user: false
  },
  {
    id: 'user_david_04',
    org_id: 'org_acme_01',
    name: 'David Kim',
    email: 'david.kim@acme.internal',
    role: ROLES.MANAGER,
    title: 'Engineering Director',
    avatar: null,
    initials: 'DK',
    status: 'active',
    joined_at: '2025-03-01T11:00:00Z',
    is_current_user: false
  },
  {
    id: 'user_sarah_05',
    org_id: 'org_acme_01',
    name: 'Sarah Jenkins',
    email: 'sarah.jenkins@acme.internal',
    role: ROLES.HR,
    title: 'People Operations Lead',
    avatar: null,
    initials: 'SJ',
    status: 'active',
    joined_at: '2025-03-12T09:45:00Z',
    is_current_user: false
  },
  {
    id: 'user_alex_06',
    org_id: 'org_acme_01',
    name: 'Alex Chen',
    email: 'alex.chen@acme.internal',
    role: ROLES.VIEWER,
    title: 'Financial Analyst (Contractor)',
    avatar: null,
    initials: 'AC',
    status: 'pending',
    joined_at: '2025-04-02T16:20:00Z',
    is_current_user: false
  }
];
