export interface DictEntry {
  name: string;
  aliases: string[];
  soft?: boolean;
  /** Phrases removed from the text before matching (e.g. "react native" must not count as "React"). */
  mask?: string[];
}

const e = (name: string, aliases?: string[], opts: Partial<DictEntry> = {}): DictEntry => ({
  name,
  aliases: aliases ?? [name.toLowerCase()],
  ...opts,
});

/**
 * Known skills the analyzer can recognise. This is deliberately a plain list you
 * can extend. Feature 5 (AI) will also catch skills that are not listed here.
 */
export const DICTIONARY: DictEntry[] = [
  // Languages
  e('JavaScript', ['javascript', 'ecmascript']),
  e('TypeScript'),
  e('Python'),
  e('Java'),
  e('C#', ['c#', 'c sharp']),
  e('C++', ['c++']),
  e('.NET', ['.net', 'dotnet', 'asp.net']),
  e('PHP'),
  e('Ruby'),
  e('Go', ['golang']),
  e('Swift'),
  e('Kotlin'),
  // Databases
  e('SQL', ['sql', 't-sql', 'pl/sql']),
  e('MySQL'),
  e('PostgreSQL', ['postgresql', 'postgres']),
  e('MongoDB', ['mongodb', 'mongo']),
  e('NoSQL'),
  e('Database', ['database', 'databases']),
  e('Firebase'),
  e('Supabase'),
  // Frontend / backend
  e('React', ['react', 'react.js', 'reactjs'], { mask: ['react native'] }),
  e('React Native', ['react native']),
  e('Next.js', ['next.js', 'nextjs']),
  e('Angular'),
  e('Vue', ['vue', 'vue.js', 'vuejs']),
  e('Node.js', ['node.js', 'nodejs', 'node']),
  e('Express', ['express.js', 'expressjs']),
  e('REST APIs', ['rest', 'restful', 'rest api', 'rest apis']),
  e('GraphQL'),
  e('HTML', ['html', 'html5']),
  e('CSS', ['css', 'css3']),
  e('Tailwind', ['tailwind', 'tailwindcss']),
  e('Responsive Design', ['responsive design', 'responsive web']),
  e('Mobile Development', ['mobile development', 'mobile app', 'mobile apps', 'mobile application']),
  e('OOP', ['oop', 'object-oriented', 'object oriented']),
  e('Data Structures', ['data structures', 'algorithms']),
  // Tools / cloud
  e('Git'),
  e('GitHub'),
  e('Docker'),
  e('Kubernetes', ['kubernetes', 'k8s']),
  e('AWS', ['aws', 'amazon web services']),
  e('Azure'),
  e('Google Cloud', ['google cloud', 'gcp']),
  e('Linux'),
  e('CI/CD', ['ci/cd', 'cicd', 'continuous integration', 'continuous delivery']),
  e('DevOps'),
  e('Agile', ['agile', 'scrum', 'kanban']),
  e('Jira'),
  e('Figma'),
  // Testing
  e('Testing', ['testing', 'unit testing', 'test automation', 'test cases']),
  e('QA', ['qa', 'quality assurance']),
  e('Selenium'),
  e('Cypress'),
  e('Jest'),
  // Data / AI
  e('Machine Learning', ['machine learning']),
  e('AI', ['ai', 'artificial intelligence', 'llm', 'llms']),
  e('Data Analysis', ['data analysis', 'data analytics']),
  e('Power BI', ['power bi', 'powerbi']),
  e('Tableau'),
  // Office / IT support
  e('Microsoft Office', ['microsoft office', 'ms office', 'office 365', 'microsoft 365']),
  e('Excel', ['excel', 'microsoft excel']),
  e('Troubleshooting', ['troubleshooting', 'troubleshoot', 'fault finding']),
  e('Networking', ['networking', 'tcp/ip', 'lan', 'wifi']),
  e('Active Directory', ['active directory']),
  e('Windows', ['windows 10', 'windows 11', 'windows server']),
  e('Hardware', ['hardware']),
  e('ITIL'),
  e('Ticketing', ['ticketing', 'ticketing system', 'service now', 'servicenow']),
  // Soft / general
  e('Customer Service', ['customer service', 'customer support', 'customer care', 'customer facing', 'customer-facing'], { soft: true }),
  e('Communication', ['communication', 'communication skills', 'communicate'], { soft: true }),
  e('Teamwork', ['teamwork', 'team player', 'team working', 'work as part of a team'], { soft: true }),
  e('Time Management', ['time management', 'organisational skills', 'organizational skills'], { soft: true }),
  e('Problem Solving', ['problem solving', 'problem-solving'], { soft: true }),
  e('Attention to Detail', ['attention to detail'], { soft: true }),
  e('Cash Handling', ['cash handling', 'till', 'epos', 'cash register'], { soft: true }),
];
