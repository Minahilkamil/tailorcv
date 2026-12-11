import type { Profile } from '../types/profile';
import { newId } from '../lib/id';

// Starter data. Replace every "[edit: ...]" with your real details in the app.
export const seedProfile: Profile = {
  version: 1,
  personal: {
    fullName: 'Minahil Kamil',
    email: '',
    phone: '',
    location: 'Lahore, Pakistan',
    linkedin: '',
    github: 'github.com/Minahilkamil',
  },
  summary: {
    tech: 'BS Software Engineering student at FAST-NUCES Lahore, progressing to a BSc Computer Science top-up at the University of Portsmouth. I build full-stack web and mobile apps with React, Node.js, TypeScript and Supabase.',
    support:
      'Software Engineering student with hands-on troubleshooting, database and Microsoft Office skills, looking for an IT support role where I can keep learning and help users solve problems.',
    general:
      'Reliable and friendly university student moving to the UK for a BSc Computer Science top-up. Strong communication, teamwork and Microsoft Office skills; looking for part-time work alongside study.',
  },
  skills: ['React', 'Node.js', 'TypeScript', 'JavaScript', 'MongoDB', 'SQL', 'Git', 'Supabase', 'React Native', 'HTML', 'CSS', 'Microsoft Office'],
  education: [
    { id: newId(), institution: 'University of Portsmouth', degree: 'BSc Computer Science (top-up)', period: 'Jan 2027 – present' },
    { id: newId(), institution: 'FAST-NUCES, Lahore', degree: 'BS Software Engineering (6 semesters completed)', period: '[edit: years]' },
  ],
  projects: [
    {
      id: newId(),
      name: 'Daily Dua Companion',
      stack: 'React Native, TypeScript, Supabase',
      bullets: [
        { id: newId(), text: 'Built a cross-platform mobile app with React Native and TypeScript.', tags: ['react native', 'typescript', 'mobile'] },
        { id: newId(), text: 'Used Supabase as the backend; AI calls run inside an Edge Function so API keys never reach the client.', tags: ['supabase', 'backend', 'security'] },
        { id: newId(), text: 'Designed a verified-content system so the AI answers only from checked sources, reducing hallucinations.', tags: ['ai'] },
      ],
    },
    {
      id: newId(),
      name: 'PowerGrid',
      stack: '[edit: stack]',
      bullets: [{ id: newId(), text: '[edit: what PowerGrid does and your part in it]', tags: ['sql', 'backend'] }],
    },
    {
      id: newId(),
      name: 'Horizon University Website',
      stack: 'HTML, CSS, JavaScript',
      bullets: [{ id: newId(), text: 'Built a responsive multi-page university website from scratch.', tags: ['html', 'css', 'frontend'] }],
    },
    {
      id: newId(),
      name: 'Expense Tracker (Innovaxel assessment)',
      stack: '[edit: stack]',
      bullets: [{ id: newId(), text: 'Built an expense tracker for a Frontend Developer internship assessment.', tags: ['frontend', 'javascript'] }],
    },
    {
      id: newId(),
      name: 'Airline Management System',
      stack: '[edit: stack]',
      bullets: [{ id: newId(), text: '[edit: what it covers, e.g. bookings, flights, database design]', tags: ['sql', 'database'] }],
    },
  ],
  certificates: ['Microsoft Office', 'Full-Stack Web Developer', 'Graphic Designing'],
};
