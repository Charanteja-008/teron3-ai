import { FrameworkId, ProjectFile } from '../types';

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  framework: FrameworkId;
  tag: string;
  files: Omit<ProjectFile, 'updatedAt'>[];
}

export const STARTER_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'saas-landing',
    name: 'SaaS Landing Page',
    description: 'Clean, responsive product landing page with hero, feature grid, and pricing.',
    framework: 'react-vite-tailwind',
    tag: 'Website',
    files: [
      {
        path: 'index.html',
        language: 'html',
        content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Acme Cloud — Modern Infrastructure</title>
    <script src="https://cdn.tailwindcss.com"></script>
  </head>
  <body class="bg-slate-950 text-slate-100 antialiased">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`,
      },
      {
        path: 'src/App.tsx',
        language: 'typescript',
        content: `import React from 'react';

export function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="max-w-6xl mx-auto px-6 py-6 flex items-center justify-between border-b border-slate-800">
        <span className="text-lg font-semibold tracking-tight">AcmeCloud</span>
        <nav className="flex items-center gap-6 text-sm text-slate-300">
          <a href="#features" className="hover:text-white">Features</a>
          <a href="#pricing" className="hover:text-white">Pricing</a>
          <button className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium">
            Get Started
          </button>
        </nav>
      </header>
      <main className="max-w-4xl mx-auto px-6 py-24 text-center">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-6">
          Ship full-stack products in minutes
        </h1>
        <p className="text-lg text-slate-400 mb-10 max-w-2xl mx-auto">
          Automated deployments, isolated previews, and built-in observability for modern engineering teams.
        </p>
        <div className="flex items-center justify-center gap-4">
          <button className="px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 font-medium">
            Start Free Trial
          </button>
          <button className="px-6 py-3 rounded-lg border border-slate-700 hover:bg-slate-900 font-medium">
            View Docs
          </button>
        </div>
      </main>
    </div>
  );
}

export default App;`,
      },
      {
        path: 'package.json',
        language: 'json',
        content: `{
  "name": "saas-landing",
  "private": true,
  "version": "0.1.0",
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  }
}`,
      },
    ],
  },
  {
    id: 'admin-dashboard',
    name: 'Admin Dashboard',
    description: 'Operational dashboard with sidebar navigation, KPI cards, and activity table.',
    framework: 'react-vite-tailwind',
    tag: 'Web App',
    files: [
      {
        path: 'index.html',
        language: 'html',
        content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>OpsHub Dashboard</title>
    <script src="https://cdn.tailwindcss.com"></script>
  </head>
  <body class="bg-slate-950 text-slate-100">
    <div id="root"></div>
  </body>
</html>`,
      },
      {
        path: 'src/App.tsx',
        language: 'typescript',
        content: `import React, { useState } from 'react';

const METRICS = [
  { label: 'Active Users', value: '12,480', delta: '+14.2%' },
  { label: 'Monthly Revenue', value: '$48,920', delta: '+8.4%' },
  { label: 'API Uptime', value: '99.98%', delta: '+0.02%' },
];

export function App() {
  const [tab, setTab] = useState('Overview');
  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      <aside className="w-56 border-r border-slate-800 p-4 space-y-2">
        <div className="font-semibold text-base px-3 py-2">OpsHub</div>
        {['Overview', 'Customers', 'Billing', 'Settings'].map((item) => (
          <button
            key={item}
            onClick={() => setTab(item)}
            className={\`w-full text-left px-3 py-2 rounded-lg text-sm \${tab === item ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-900'}\`}
          >
            {item}
          </button>
        ))}
      </aside>
      <main className="flex-1 p-8">
        <h1 className="text-2xl font-semibold mb-6">{tab}</h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {METRICS.map((m) => (
            <div key={m.label} className="p-5 rounded-xl bg-slate-900 border border-slate-800">
              <div className="text-sm text-slate-400">{m.label}</div>
              <div className="text-2xl font-bold mt-1">{m.value}</div>
              <div className="text-xs text-emerald-400 mt-1">{m.delta}</div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default App;`,
      },
    ],
  },
  {
    id: 'blank-app',
    name: 'Blank React + Tailwind',
    description: 'Minimal starting point ready for custom AI generation.',
    framework: 'react-vite-tailwind',
    tag: 'Starter',
    files: [
      {
        path: 'index.html',
        language: 'html',
        content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>New Teron App</title>
    <script src="https://cdn.tailwindcss.com"></script>
  </head>
  <body class="bg-slate-950 text-slate-100">
    <div id="root"></div>
  </body>
</html>`,
      },
      {
        path: 'src/App.tsx',
        language: 'typescript',
        content: `import React from 'react';

export function App() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-6">
      <div className="text-center max-w-md">
        <h1 className="text-3xl font-bold mb-3">Ready to build</h1>
        <p className="text-slate-400">
          Describe what you want to create in the AI Assistant panel on the right.
        </p>
      </div>
    </div>
  );
}

export default App;`,
      },
    ],
  },
];
