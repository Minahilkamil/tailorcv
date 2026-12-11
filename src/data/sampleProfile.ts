import type { Profile } from '../types/profile';
import { newId } from '../lib/id';

/** A fictional profile so a new user can explore the app before typing their own. */
export const createSampleProfile = (): Profile => ({
  version: 1,
  personal: {
    fullName: 'Alex Morgan',
    email: 'alex.morgan@example.com',
    phone: '',
    location: 'Portsmouth, UK',
    linkedin: 'linkedin.com/in/alex-morgan-sample',
    github: 'github.com/alex-morgan-sample',
  },
  summary: {
    tech: 'Computer Science student who builds full-stack web apps with React, Node.js and SQL. Keen to ship real features, learn fast and work well in a team.',
    support: 'Computer Science student with strong troubleshooting habits and clear written communication. Looking for an IT support role helping users solve problems.',
    general: 'Friendly and reliable university student with strong teamwork and communication skills, looking for part-time work alongside study.',
  },
  skills: ['React', 'Node.js', 'TypeScript', 'SQL', 'Git', 'HTML', 'CSS', 'Microsoft Office'],
  education: [{ id: newId(), institution: 'Sample University', degree: 'BSc Computer Science', period: '2025 – 2027' }],
  projects: [
    {
      id: newId(),
      name: 'Study Planner',
      stack: 'React, Node.js, SQL',
      bullets: [
        { id: newId(), text: 'Built a web app where students plan weekly study sessions.', tags: ['react', 'frontend'] },
        { id: newId(), text: 'Designed a SQL database for tasks, subjects and deadlines.', tags: ['sql', 'database'] },
      ],
    },
    {
      id: newId(),
      name: 'Campus Helpdesk Tracker',
      stack: 'JavaScript, HTML, CSS',
      bullets: [{ id: newId(), text: 'Created a ticket tracker that logs issues and their status.', tags: ['support', 'javascript'] }],
    },
    {
      id: newId(),
      name: 'Personal Portfolio',
      stack: 'HTML, CSS',
      bullets: [{ id: newId(), text: 'Built a responsive portfolio site that works on phones and laptops.', tags: ['html', 'css', 'frontend'] }],
    },
  ],
  certificates: ['Microsoft Office Specialist'],
});
