
import { getRelativeDateKey } from '../utils/dateUtils';

export const initialTeamMembers = [
  {
    id: 'usr-1',
    name: 'Rohan Verma',
    email: 'rohan.v@teamsync.io',
    role: 'Project Manager',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    initials: 'RV',
    department: 'Product',
    activeTasks: 8,
    maxCapacity: 15,
    status: 'online'
  },
  {
    id: 'usr-2',
    name: 'David Kim',
    email: 'david.k@teamsync.io',
    role: 'Lead Developer',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    initials: 'DK',
    department: 'Engineering',
    activeTasks: 18,
    maxCapacity: 20,
    status: 'busy'
  },
  {
    id: 'usr-3',
    name: 'Elena Rostova',
    email: 'elena.r@teamsync.io',
    role: 'UX Designer',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    initials: 'ER',
    department: 'Design',
    activeTasks: 12,
    maxCapacity: 15,
    status: 'online'
  },
  {
    id: 'usr-4',
    name: 'Maria Santos',
    email: 'maria.s@teamsync.io',
    role: 'QA Tester',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    initials: 'MS',
    department: 'Quality Assurance',
    activeTasks: 5,
    maxCapacity: 12,
    status: 'offline'
  },
  {
    id: 'usr-5',
    name: 'Mike Turner',
    email: 'mike.t@teamsync.io',
    role: 'Marketing Lead',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    initials: 'MT',
    department: 'Marketing',
    activeTasks: 6,
    maxCapacity: 10,
    status: 'online'
  },
  {
    id: 'usr-6',
    name: 'Alex Rivera',
    email: 'alex.r@teamsync.io',
    role: 'Security Engineer',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
    initials: 'AR',
    department: 'Security',
    activeTasks: 9,
    maxCapacity: 14,
    status: 'online'
  }
];

export const initialProjects = [
  {
    id: 'proj-1',
    name: 'Travel Booking Platform',
    category: 'Product Engineering',
    description: 'Complete redesign of the consumer-facing booking flow to improve mobile conversion rates and checkout speed.',
    status: 'Active',
    priority: 'High',
    progress: 68,
    completedTasks: 24,
    totalTasks: 36,
    manager: 'Rohan Verma',
    managerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    dueDate: getRelativeDateKey(12),
    members: ['usr-1', 'usr-2', 'usr-3'],
    color: '#3B82F6',
    icon: '✈️'
  },
  {
    id: 'proj-2',
    name: 'AI Content Generator',
    category: 'AI & Data',
    description: 'Integrating foundational AI models to allow enterprise users to auto-generate marketing copy and localized assets.',
    status: 'Active',
    priority: 'Medium',
    progress: 32,
    completedTasks: 12,
    totalTasks: 85,
    manager: 'David Kim',
    managerAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    dueDate: getRelativeDateKey(25),
    members: ['usr-2', 'usr-3', 'usr-6'],
    color: '#8B5CF6',
    icon: '🤖'
  },
  {
    id: 'proj-3',
    name: 'Mobile Banking App',
    category: 'FinTech',
    description: 'v2.0 launch of the iOS and Android banking applications featuring new biometric security, instant payouts, and cards.',
    status: 'In Review',
    priority: 'High',
    progress: 95,
    completedTasks: 142,
    totalTasks: 150,
    manager: 'Rohan Verma',
    managerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    dueDate: getRelativeDateKey(4),
    members: ['usr-1', 'usr-2', 'usr-4'],
    color: '#10B981',
    icon: '💳'
  },
  {
    id: 'proj-4',
    name: 'E-Commerce Website',
    category: 'Web Platform',
    description: 'Next-gen headless storefront with sub-second catalog search, multi-currency checkout, and warehouse sync.',
    status: 'Active',
    priority: 'Medium',
    progress: 75,
    completedTasks: 45,
    totalTasks: 60,
    manager: 'Rohan Verma',
    managerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    dueDate: getRelativeDateKey(16),
    members: ['usr-1', 'usr-3', 'usr-5'],
    color: '#6366F1',
    icon: '🛒'
  },
  {
    id: 'proj-5',
    name: 'Q4 Marketing Campaign',
    category: 'Growth & Marketing',
    description: 'Multi-channel acquisition strategy targeting mid-market B2B tech leads across webinars, ads, and interactive demos.',
    status: 'Planning',
    priority: 'High',
    progress: 40,
    completedTasks: 16,
    totalTasks: 40,
    manager: 'Mike Turner',
    managerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    dueDate: getRelativeDateKey(9),
    members: ['usr-5', 'usr-3'],
    color: '#F59E0B',
    icon: '📣'
  },
  {
    id: 'proj-6',
    name: 'Security Audit & Compliance',
    category: 'Infrastructure',
    description: 'SOC2 Type II and GDPR renewal certification including penetration testing and encrypted secrets pipeline.',
    status: 'Review',
    priority: 'High',
    progress: 90,
    completedTasks: 27,
    totalTasks: 30,
    manager: 'Alex Rivera',
    managerAvatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
    dueDate: getRelativeDateKey(6),
    members: ['usr-6', 'usr-2'],
    color: '#10B981',
    icon: '🛡️'
  }
];

export const initialTasks = [
  {
    id: 'tsk-101',
    title: 'Finalize API Documentation',
    description: 'Complete the OpenAPI / Swagger docs for the new v2 endpoints before the developer beta release.',
    projectId: 'proj-1',
    projectName: 'Travel Booking Platform',
    status: 'TO DO',
    priority: 'HIGH',
    assigneeId: 'usr-2',
    assigneeName: 'David Kim',
    assigneeAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    dueDate: getRelativeDateKey(0),
    commentsCount: 2,
    attachmentsCount: 1,
    subtasks: [
      { id: 'st-1', text: 'Document authentication endpoints', done: true },
      { id: 'st-2', text: 'Add response schema examples', done: false },
      { id: 'st-3', text: 'Generate SDK client types', done: false }
    ],
    comments: [
      { id: 'c-1', author: 'Rohan Verma', time: '2 hours ago', text: 'Please ensure rate limits are clearly specified in header tables.' },
      { id: 'c-2', author: 'David Kim', time: '1 hour ago', text: 'Added the 429 Retry-After header documentation!' }
    ],
    activityHistory: [
      { id: 'act-101-1', action: 'created', detail: 'Task created and assigned to David Kim', actor: 'Rohan Verma', timestamp: new Date(Date.now() - 86400000 * 2).toISOString() },
      { id: 'act-101-2', action: 'updated', detail: 'Priority set to HIGH', actor: 'Rohan Verma', timestamp: new Date(Date.now() - 3600000 * 4).toISOString() }
    ]
  },
  {
    id: 'tsk-102',
    title: 'Draft Release Notes for v2.0',
    description: 'Compile list of all bug fixes, performance improvements, and major new features for the public changelog.',
    projectId: 'proj-1',
    projectName: 'Travel Booking Platform',
    status: 'TO DO',
    priority: 'MED',
    assigneeId: 'usr-3',
    assigneeName: 'Elena Rostova',
    assigneeAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    dueDate: getRelativeDateKey(3),
    commentsCount: 0,
    attachmentsCount: 0,
    subtasks: [
      { id: 'st-4', text: 'Gather PR summaries from GitHub', done: true },
      { id: 'st-5', text: 'Format markdown changelog', done: false }
    ],
    comments: [],
    activityHistory: [
      { id: 'act-102-1', action: 'created', detail: 'Task created and assigned to Elena Rostova', actor: 'Rohan Verma', timestamp: new Date(Date.now() - 86400000).toISOString() }
    ]
  },
  {
    id: 'tsk-103',
    title: 'Implement OAuth2 & SSO Flow',
    description: 'Integrate Google, GitHub, and SAML SSO options for seamless user registration and corporate login.',
    projectId: 'proj-1',
    projectName: 'Travel Booking Platform',
    status: 'IN PROGRESS',
    priority: 'HIGH',
    assigneeId: 'usr-2',
    assigneeName: 'David Kim',
    assigneeAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    dueDate: getRelativeDateKey(-2),
    commentsCount: 4,
    attachmentsCount: 1,
    subtasks: [
      { id: 'st-6', text: 'Setup Google Cloud credentials', done: true },
      { id: 'st-7', text: 'Build JWT validation middleware', done: true },
      { id: 'st-8', text: 'Add CSRF state verification', done: false }
    ],
    comments: [
      { id: 'c-3', author: 'Alex Rivera', time: 'Yesterday', text: 'Remember to enforce PKCE on mobile auth callbacks.' }
    ],
    activityHistory: [
      { id: 'act-103-1', action: 'created', detail: 'Task created for Travel Booking Platform', actor: 'Rohan Verma', timestamp: new Date(Date.now() - 86400000 * 5).toISOString() },
      { id: 'act-103-2', action: 'updated', detail: 'Status moved to IN PROGRESS', actor: 'David Kim', timestamp: new Date(Date.now() - 86400000 * 2).toISOString() }
    ]
  },
  {
    id: 'tsk-104',
    title: 'Update Landing Page Hero Copy',
    description: 'Review new hero section copy and feature descriptions provided by product marketing team.',
    projectId: 'proj-5',
    projectName: 'Q4 Marketing Campaign',
    status: 'REVIEW',
    priority: 'LOW',
    assigneeId: 'usr-5',
    assigneeName: 'Mike Turner',
    assigneeAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    dueDate: getRelativeDateKey(1),
    commentsCount: 5,
    attachmentsCount: 2,
    subtasks: [
      { id: 'st-9', text: 'Copywriting pass with legal approval', done: true },
      { id: 'st-10', text: 'A/B testing setup in PostHog', done: true }
    ],
    comments: [],
    activityHistory: [
      { id: 'act-104-1', action: 'created', detail: 'Task created for Q4 Marketing Campaign', actor: 'Mike Turner', timestamp: new Date(Date.now() - 86400000 * 3).toISOString() },
      { id: 'act-104-2', action: 'updated', detail: 'Status moved to REVIEW', actor: 'Mike Turner', timestamp: new Date(Date.now() - 3600000 * 6).toISOString() }
    ]
  },
  {
    id: 'tsk-105',
    title: 'Refactor Payment Webhook Handlers',
    description: 'Optimize Stripe & PayPal idempotency checks to avoid duplicate booking confirmations under high load.',
    projectId: 'proj-1',
    projectName: 'Travel Booking Platform',
    status: 'DONE',
    priority: 'HIGH',
    assigneeId: 'usr-2',
    assigneeName: 'David Kim',
    assigneeAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    dueDate: getRelativeDateKey(-5),
    commentsCount: 3,
    attachmentsCount: 0,
    subtasks: [
      { id: 'st-11', text: 'Write Redis idempotency lock', done: true },
      { id: 'st-12', text: 'Load test 5,000 req/sec', done: true }
    ],
    comments: [
      { id: 'c-4', author: 'Rohan Verma', time: '3 days ago', text: 'Passed load testing with 0 duplicate charges. Great job!' }
    ],
    activityHistory: [
      { id: 'act-105-1', action: 'created', detail: 'Task created and assigned to David Kim', actor: 'Rohan Verma', timestamp: new Date(Date.now() - 86400000 * 7).toISOString() },
      { id: 'act-105-2', action: 'completed', detail: 'Task marked as DONE', actor: 'David Kim', timestamp: new Date(Date.now() - 86400000 * 3).toISOString() }
    ]
  },
  {
    id: 'tsk-106',
    title: 'Setup Automated CI/CD Test Pipeline',
    description: 'Configure GitHub Actions matrix to run unit, integration, and E2E Cypress tests on every pull request.',
    projectId: 'proj-6',
    projectName: 'Security Audit & Compliance',
    status: 'DONE',
    priority: 'MED',
    assigneeId: 'usr-6',
    assigneeName: 'Alex Rivera',
    assigneeAvatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
    dueDate: getRelativeDateKey(-4),
    commentsCount: 1,
    attachmentsCount: 1,
    subtasks: [
      { id: 'st-13', text: 'Cache node_modules and turbo build', done: true }
    ],
    comments: [],
    activityHistory: [
      { id: 'act-106-1', action: 'created', detail: 'Task created for Security Audit & Compliance', actor: 'Alex Rivera', timestamp: new Date(Date.now() - 86400000 * 6).toISOString() },
      { id: 'act-106-2', action: 'completed', detail: 'Task marked as DONE', actor: 'Alex Rivera', timestamp: new Date(Date.now() - 86400000 * 2).toISOString() }
    ]
  },
  {
    id: 'tsk-107',
    title: 'Mobile Responsive Navigation Audit',
    description: 'Ensure bottom navigation bar and gesture slide-outs work flawlessly on both iOS Safari and Android Chrome.',
    projectId: 'proj-3',
    projectName: 'Mobile Banking App',
    status: 'IN PROGRESS',
    priority: 'MED',
    assigneeId: 'usr-3',
    assigneeName: 'Elena Rostova',
    assigneeAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    dueDate: getRelativeDateKey(-1),
    commentsCount: 2,
    attachmentsCount: 0,
    subtasks: [
      { id: 'st-14', text: 'Test safe area insets on iPhone 16 Pro', done: true },
      { id: 'st-15', text: 'Verify dark mode contrast ratios', done: false }
    ],
    comments: [],
    activityHistory: [
      { id: 'act-107-1', action: 'created', detail: 'Task created and assigned to Elena Rostova', actor: 'Rohan Verma', timestamp: new Date(Date.now() - 86400000 * 4).toISOString() },
      { id: 'act-107-2', action: 'updated', detail: 'Status moved to IN PROGRESS', actor: 'Elena Rostova', timestamp: new Date(Date.now() - 86400000).toISOString() }
    ]
  },
  {
    id: 'tsk-108',
    title: 'Prompt Injection Defense Layer',
    description: 'Implement semantic guardrails to sanitize user input prior to sending prompts to LLM inference servers.',
    projectId: 'proj-2',
    projectName: 'AI Content Generator',
    status: 'TO DO',
    priority: 'HIGH',
    assigneeId: 'usr-6',
    assigneeName: 'Alex Rivera',
    assigneeAvatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
    dueDate: getRelativeDateKey(5),
    commentsCount: 1,
    attachmentsCount: 0,
    subtasks: [],
    comments: [],
    activityHistory: [
      { id: 'act-108-1', action: 'created', detail: 'Task created for AI Content Generator', actor: 'David Kim', timestamp: new Date(Date.now() - 3600000 * 12).toISOString() }
    ]
  }
];

export const initialNotifications = [
  {
    id: 'notif-1',
    title: 'Task Assigned',
    message: 'Rohan Verma assigned you to "Implement OAuth2 & SSO Flow"',
    time: '12m ago',
    read: false,
    type: 'assignment',
    project: 'Cloud Security'
  },
  {
    id: 'notif-2',
    title: 'Sprint Review Scheduled',
    message: 'Product Launch Q3 Sprint Review is scheduled for Tomorrow at 10:00 AM',
    time: '45m ago',
    read: false,
    type: 'calendar',
    project: 'SaaS Platform'
  },
  {
    id: 'notif-3',
    title: 'Deadline Approaching',
    message: '"Database Migration to PostgreSQL 16" is due in less than 24 hours',
    time: '2h ago',
    read: false,
    type: 'calendar',
    project: 'Backend Modernization'
  },
  {
    id: 'notif-4',
    title: 'Project Milestone Reached',
    message: 'Mobile Banking App reached 95% completion rate!',
    time: '4h ago',
    read: true,
    type: 'milestone',
    project: 'Fintech App'
  },
  {
    id: 'notif-5',
    title: 'New Discussion Comment',
    message: 'David Kim commented on "Finalize High-Throughput API Specs"',
    time: '6h ago',
    read: true,
    type: 'comment',
    project: 'API Gateway'
  },
  {
    id: 'notif-6',
    title: 'Code Review Approved',
    message: 'Sarah Chen approved pull request #142 "Autoscaling Node Pool"',
    time: 'Yesterday',
    read: true,
    type: 'assignment',
    project: 'DevOps Pipeline'
  },
  {
    id: 'notif-7',
    title: 'Milestone Completed',
    message: 'Phase 1: Multi-tenant Security Architecture approved by CISO',
    time: '2 days ago',
    read: true,
    type: 'milestone',
    project: 'Security Audit'
  }
];

export const initialCurrentUser = {
  id: 'usr-1',
  name: 'Rohan Verma',
  email: 'rohan.v@teamsync.io',
  role: 'Project Manager',
  systemRole: 'Admin',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
};
