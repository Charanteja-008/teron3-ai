import { ArchitecturalContext, FrameworkId, ProjectFile } from '../types';

export function extractArchitecturalContext(
  framework: FrameworkId,
  files: ProjectFile[],
  previous?: ArchitecturalContext
): ArchitecturalContext {
  const pkgFile = files.find((f) => f.path === 'package.json');
  let dependencies: string[] = previous?.dependencies ?? [];

  if (pkgFile) {
    try {
      const pkg = JSON.parse(pkgFile.content) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      dependencies = [
        ...Object.keys(pkg.dependencies ?? {}),
        ...Object.keys(pkg.devDependencies ?? {}),
      ];
    } catch {
      // keep previous dependencies if package.json is mid-edit
    }
  }

  const conventions = new Set<string>(previous?.conventions ?? []);
  if (files.some((f) => f.path.endsWith('.tsx'))) {
    conventions.add('TypeScript + React functional components');
  }
  if (files.some((f) => f.content.includes('tailwindcss') || f.content.includes('className='))) {
    conventions.add('Tailwind CSS utility styling');
  }

  return {
    framework,
    dependencies,
    conventions: Array.from(conventions),
    decisions: previous?.decisions ?? [],
    updatedAt: new Date().toISOString(),
  };
}

export function appendArchitecturalDecision(
  context: ArchitecturalContext | undefined,
  framework: FrameworkId,
  files: ProjectFile[],
  decision: string
): ArchitecturalContext {
  const base = extractArchitecturalContext(framework, files, context);
  const trimmed = decision.trim();
  if (!trimmed || base.decisions.includes(trimmed)) return base;
  return {
    ...base,
    decisions: [...base.decisions.slice(-14), trimmed],
    updatedAt: new Date().toISOString(),
  };
}
