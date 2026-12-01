import { ProjectFile, ValidationIssue } from '../types';

export function validateProjectFiles(files: ProjectFile[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const filePaths = new Set(files.map((f) => f.path));

  for (const file of files) {
    if (file.path.endsWith('.json')) {
      try {
        JSON.parse(file.content);
      } catch (err) {
        issues.push({
          id: `json-${file.path}`,
          source: 'static',
          severity: 'error',
          filePath: file.path,
          message: `Invalid JSON in ${file.path}: ${
            err instanceof Error ? err.message : 'Syntax error'
          }`,
          createdAt: new Date().toISOString(),
        });
      }
    }

    if (file.path.endsWith('.ts') || file.path.endsWith('.tsx') || file.path.endsWith('.js') || file.path.endsWith('.jsx')) {
      // Check relative imports against project files
      const importRegex = /from\s+['"](\.\.?\/[^'"]+)['"]/g;
      let match: RegExpExecArray | null;
      while ((match = importRegex.exec(file.content)) !== null) {
        const rawImport = match[1];
        const baseDir = file.path.includes('/')
          ? file.path.slice(0, file.path.lastIndexOf('/'))
          : '';
        const parts = (baseDir ? `${baseDir}/${rawImport}` : rawImport).split('/');
        const resolvedParts: string[] = [];
        for (const p of parts) {
          if (p === '.' || p === '') continue;
          if (p === '..') resolvedParts.pop();
          else resolvedParts.push(p);
        }
        const resolved = resolvedParts.join('/');
        const candidates = [
          resolved,
          `${resolved}.ts`,
          `${resolved}.tsx`,
          `${resolved}.js`,
          `${resolved}.jsx`,
          `${resolved}/index.ts`,
          `${resolved}/index.tsx`,
        ];
        if (!candidates.some((c) => filePaths.has(c))) {
          issues.push({
            id: `import-${file.path}-${rawImport}`,
            source: 'static',
            severity: 'error',
            filePath: file.path,
            message: `Unresolved relative import "${rawImport}" in ${file.path}`,
            createdAt: new Date().toISOString(),
          });
        }
      }

      // Check unbalanced braces as a quick static sanity check
      const openBraces = (file.content.match(/\{/g) ?? []).length;
      const closeBraces = (file.content.match(/\}/g) ?? []).length;
      if (openBraces !== closeBraces) {
        issues.push({
          id: `braces-${file.path}`,
          source: 'static',
          severity: 'warning',
          filePath: file.path,
          message: `Possible unbalanced curly braces in ${file.path} (${openBraces} '{' vs ${closeBraces} '}')`,
          createdAt: new Date().toISOString(),
        });
      }
    }
  }

  return issues;
}
