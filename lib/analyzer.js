import fs from 'fs';
import path from 'path';

// Language detection by file extension
const LANGUAGE_MAP = {
  // JavaScript/TypeScript
  '.js': 'JavaScript',
  '.jsx': 'JavaScript',
  '.ts': 'TypeScript',
  '.tsx': 'TypeScript',
  '.mjs': 'JavaScript',
  '.cjs': 'JavaScript',
  // Python
  '.py': 'Python',
  '.pyw': 'Python',
  '.pyx': 'Python',
  // Rust
  '.rs': 'Rust',
  // Go
  '.go': 'Go',
  // Ruby
  '.rb': 'Ruby',
  '.rake': 'Ruby',
  // Java
  '.java': 'Java',
  // Kotlin
  '.kt': 'Kotlin',
  '.kts': 'Kotlin',
  // C/C++
  '.c': 'C',
  '.h': 'C',
  '.cpp': 'C++',
  '.hpp': 'C++',
  '.cc': 'C++',
  // C#
  '.cs': 'C#',
  // PHP
  '.php': 'PHP',
  // Swift
  '.swift': 'Swift',
  // Dart
  '.dart': 'Dart',
  // Elixir
  '.ex': 'Elixir',
  '.exs': 'Elixir',
  // Scala
  '.scala': 'Scala',
  // Haskell
  '.hs': 'Haskell',
  // Lua
  '.lua': 'Lua',
  // Shell
  '.sh': 'Shell',
  '.bash': 'Shell',
  '.zsh': 'Shell',
};

// Package files for dependency detection
const PACKAGE_FILES = {
  'package.json': { ecosystem: 'Node.js', parser: parsePackageJson },
  'package-lock.json': { ecosystem: 'Node.js', parser: null },
  'requirements.txt': { ecosystem: 'Python', parser: parseRequirementsTxt },
  'Pipfile': { ecosystem: 'Python', parser: parsePipfile },
  'pyproject.toml': { ecosystem: 'Python', parser: parsePyprojectToml },
  'setup.py': { ecosystem: 'Python', parser: null },
  'Cargo.toml': { ecosystem: 'Rust', parser: parseCargoToml },
  'go.mod': { ecosystem: 'Go', parser: parseGoMod },
  'Gemfile': { ecosystem: 'Ruby', parser: parseGemfile },
  'pom.xml': { ecosystem: 'Java', parser: null },
  'build.gradle': { ecosystem: 'Java', parser: null },
  'composer.json': { ecosystem: 'PHP', parser: parseComposerJson },
  'pubspec.yaml': { ecosystem: 'Dart', parser: null },
  'mix.exs': { ecosystem: 'Elixir', parser: null },
};

// Ignore patterns
const IGNORE_DIRS = new Set([
  'node_modules', '.git', '__pycache__', 'venv', '.venv', 'env',
  'dist', 'build', 'target', '.next', '.nuxt', 'vendor', 'deps',
  '.idea', '.vscode', 'coverage', '.cache', 'tmp', 'temp'
]);

function walkDir(dir, files = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    if (entry.name.startsWith('.') && entry.name !== '.env.example') continue;
    
    const fullPath = path.join(dir, entry.name);
    
    if (entry.isDirectory()) {
      walkDir(fullPath, files);
    } else {
      files.push({ name: entry.name, path: fullPath, ext: path.extname(entry.name) });
    }
  }
  
  return files;
}

function parsePackageJson(content) {
  try {
    const pkg = JSON.parse(content);
    const deps = [];
    if (pkg.dependencies) deps.push(...Object.keys(pkg.dependencies));
    if (pkg.devDependencies) deps.push(...Object.keys(pkg.devDependencies));
    return { name: pkg.name, version: pkg.version, description: pkg.description, deps };
  } catch { return { deps: [] }; }
}

function parseRequirementsTxt(content) {
  const deps = content.split('\n')
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'))
    .map(line => line.split(/[=<>!~\[]/).shift().trim());
  return { deps };
}

function parsePipfile(content) {
  const deps = [];
  const matches = content.matchAll(/^([a-zA-Z0-9_-]+)\s*=/gm);
  for (const match of matches) {
    if (!['python_version', 'name', 'url', 'verify_ssl'].includes(match[1])) {
      deps.push(match[1]);
    }
  }
  return { deps };
}

function parsePyprojectToml(content) {
  const deps = [];
  const matches = content.matchAll(/"([a-zA-Z0-9_-]+)[\s]*[<>=]/g);
  for (const match of matches) deps.push(match[1]);
  return { deps };
}

function parseCargoToml(content) {
  const deps = [];
  const matches = content.matchAll(/^([a-zA-Z0-9_-]+)\s*=/gm);
  for (const match of matches) {
    if (!['name', 'version', 'edition', 'authors', 'description', 'license', 'repository'].includes(match[1])) {
      deps.push(match[1]);
    }
  }
  // Extract name and version
  const nameMatch = content.match(/^name\s*=\s*"([^"]+)"/m);
  const versionMatch = content.match(/^version\s*=\s*"([^"]+)"/m);
  const descMatch = content.match(/^description\s*=\s*"([^"]+)"/m);
  return { 
    name: nameMatch?.[1], 
    version: versionMatch?.[1], 
    description: descMatch?.[1],
    deps 
  };
}

function parseGoMod(content) {
  const deps = [];
  const nameMatch = content.match(/^module\s+(.+)$/m);
  const lines = content.split('\n');
  let inRequire = false;
  
  for (const line of lines) {
    if (line.includes('require (')) inRequire = true;
    else if (line.includes(')')) inRequire = false;
    else if (inRequire || line.startsWith('require ')) {
      const match = line.match(/^\s*([^\s]+)\s+v/);
      if (match) deps.push(match[1]);
    }
  }
  
  return { name: nameMatch?.[1], deps };
}

function parseGemfile(content) {
  const deps = [];
  const matches = content.matchAll(/gem\s+['"]([^'"]+)['"]/g);
  for (const match of matches) deps.push(match[1]);
  return { deps };
}

function parseComposerJson(content) {
  try {
    const pkg = JSON.parse(content);
    const deps = [];
    if (pkg.require) deps.push(...Object.keys(pkg.require));
    if (pkg['require-dev']) deps.push(...Object.keys(pkg['require-dev']));
    return { name: pkg.name, description: pkg.description, deps };
  } catch { return { deps: [] }; }
}

function detectProjectStructure(files, projectPath) {
  const structure = [];
  const rootFiles = new Set();
  const topDirs = new Set();
  
  for (const file of files) {
    const relative = path.relative(projectPath, file.path);
    const parts = relative.split(path.sep);
    
    if (parts.length === 1) {
      rootFiles.add(parts[0]);
    } else {
      topDirs.add(parts[0]);
    }
  }
  
  // Add important directories
  for (const dir of ['src', 'lib', 'app', 'components', 'pages', 'api', 'tests', 'test', 'docs', 'scripts', 'bin']) {
    if (topDirs.has(dir)) structure.push(`${dir}/`);
  }
  
  // Add important root files
  for (const file of ['README.md', 'LICENSE', 'package.json', 'Cargo.toml', 'go.mod', 'requirements.txt', 'Makefile', 'Dockerfile', 'docker-compose.yml', '.env.example']) {
    if (rootFiles.has(file)) structure.push(file);
  }
  
  return structure;
}

function detectLicense(projectPath) {
  const licenseFiles = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING'];
  
  for (const file of licenseFiles) {
    const licensePath = path.join(projectPath, file);
    if (fs.existsSync(licensePath)) {
      const content = fs.readFileSync(licensePath, 'utf8').toLowerCase();
      if (content.includes('mit license')) return 'MIT';
      if (content.includes('apache license')) return 'Apache-2.0';
      if (content.includes('gnu general public license')) return 'GPL';
      if (content.includes('bsd')) return 'BSD';
      if (content.includes('isc')) return 'ISC';
      if (content.includes('mozilla public')) return 'MPL';
      return 'See LICENSE file';
    }
  }
  
  // Check package.json for license
  const pkgPath = path.join(projectPath, 'package.json');
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      if (pkg.license) return pkg.license;
    } catch {}
  }
  
  return null;
}

export async function analyzeProject(projectPath) {
  const files = walkDir(projectPath);
  
  // Detect languages
  const langCounts = {};
  for (const file of files) {
    const lang = LANGUAGE_MAP[file.ext];
    if (lang) {
      langCounts[lang] = (langCounts[lang] || 0) + 1;
    }
  }
  
  // Sort by count
  const languages = Object.entries(langCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([lang]) => lang);
  
  // Detect ecosystems and parse dependencies
  const ecosystems = new Set();
  let allDeps = [];
  let projectInfo = {};
  
  for (const file of files) {
    const pkgInfo = PACKAGE_FILES[file.name];
    if (pkgInfo) {
      ecosystems.add(pkgInfo.ecosystem);
      
      if (pkgInfo.parser) {
        try {
          const content = fs.readFileSync(file.path, 'utf8');
          const parsed = pkgInfo.parser(content);
          if (parsed.deps) allDeps.push(...parsed.deps);
          if (parsed.name) projectInfo.name = parsed.name;
          if (parsed.version) projectInfo.version = parsed.version;
          if (parsed.description) projectInfo.description = parsed.description;
        } catch {}
      }
    }
  }
  
  // Remove duplicates
  allDeps = [...new Set(allDeps)];
  
  // Detect structure
  const structure = detectProjectStructure(files, projectPath);
  
  // Detect license
  const license = detectLicense(projectPath);
  
  // Check for existing README
  const hasReadme = fs.existsSync(path.join(projectPath, 'README.md'));
  
  return {
    projectPath,
    projectName: projectInfo.name || path.basename(projectPath),
    version: projectInfo.version,
    description: projectInfo.description,
    languages,
    ecosystems: [...ecosystems],
    dependencies: allDeps,
    dependencyCount: allDeps.length,
    structure,
    license,
    fileCount: files.length,
    hasExistingReadme: hasReadme
  };
}

export function generateReadme(analysis, originalPath) {
  const lines = [];
  
  // Title
  lines.push(`# ${analysis.projectName}`);
  lines.push('');
  
  // Badges
  const badges = [];
  if (analysis.languages[0]) {
    const langColors = {
      'JavaScript': 'yellow',
      'TypeScript': 'blue',
      'Python': '3776ab',
      'Rust': 'dea584',
      'Go': '00add8',
      'Ruby': 'cc342d',
      'Java': 'ed8b00',
      'PHP': '777bb4',
      'C++': '00599c',
      'C#': '239120',
    };
    const color = langColors[analysis.languages[0]] || 'gray';
    badges.push(`![Language](https://img.shields.io/badge/language-${encodeURIComponent(analysis.languages[0])}-${color})`);
  }
  if (analysis.version) {
    badges.push(`![Version](https://img.shields.io/badge/version-${analysis.version}-green)`);
  }
  if (analysis.license) {
    badges.push(`![License](https://img.shields.io/badge/license-${encodeURIComponent(analysis.license)}-blue)`);
  }
  
  if (badges.length) {
    lines.push(badges.join(' '));
    lines.push('');
  }
  
  // Description
  if (analysis.description) {
    lines.push(analysis.description);
    lines.push('');
  }
  
  // Table of Contents
  lines.push('## Table of Contents');
  lines.push('');
  lines.push('- [Installation](#installation)');
  lines.push('- [Usage](#usage)');
  if (analysis.dependencies.length) lines.push('- [Dependencies](#dependencies)');
  lines.push('- [Project Structure](#project-structure)');
  if (analysis.license) lines.push('- [License](#license)');
  lines.push('');
  
  // Installation
  lines.push('## Installation');
  lines.push('');
  
  if (analysis.ecosystems.includes('Node.js')) {
    lines.push('```bash');
    lines.push('# Clone the repository');
    lines.push(`git clone ${originalPath.startsWith('http') ? originalPath : `<repository-url>`}`);
    lines.push(`cd ${analysis.projectName}`);
    lines.push('');
    lines.push('# Install dependencies');
    lines.push('npm install');
    lines.push('```');
  } else if (analysis.ecosystems.includes('Python')) {
    lines.push('```bash');
    lines.push('# Clone the repository');
    lines.push(`git clone ${originalPath.startsWith('http') ? originalPath : `<repository-url>`}`);
    lines.push(`cd ${analysis.projectName}`);
    lines.push('');
    lines.push('# Create virtual environment (optional)');
    lines.push('python -m venv venv');
    lines.push('source venv/bin/activate  # On Windows: venv\\Scripts\\activate');
    lines.push('');
    lines.push('# Install dependencies');
    lines.push('pip install -r requirements.txt');
    lines.push('```');
  } else if (analysis.ecosystems.includes('Rust')) {
    lines.push('```bash');
    lines.push('# Clone the repository');
    lines.push(`git clone ${originalPath.startsWith('http') ? originalPath : `<repository-url>`}`);
    lines.push(`cd ${analysis.projectName}`);
    lines.push('');
    lines.push('# Build the project');
    lines.push('cargo build --release');
    lines.push('```');
  } else if (analysis.ecosystems.includes('Go')) {
    lines.push('```bash');
    lines.push('# Clone the repository');
    lines.push(`git clone ${originalPath.startsWith('http') ? originalPath : `<repository-url>`}`);
    lines.push(`cd ${analysis.projectName}`);
    lines.push('');
    lines.push('# Build the project');
    lines.push('go build');
    lines.push('```');
  } else if (analysis.ecosystems.includes('Ruby')) {
    lines.push('```bash');
    lines.push('# Clone the repository');
    lines.push(`git clone ${originalPath.startsWith('http') ? originalPath : `<repository-url>`}`);
    lines.push(`cd ${analysis.projectName}`);
    lines.push('');
    lines.push('# Install dependencies');
    lines.push('bundle install');
    lines.push('```');
  } else {
    lines.push('```bash');
    lines.push('# Clone the repository');
    lines.push(`git clone ${originalPath.startsWith('http') ? originalPath : `<repository-url>`}`);
    lines.push(`cd ${analysis.projectName}`);
    lines.push('```');
  }
  lines.push('');
  
  // Usage
  lines.push('## Usage');
  lines.push('');
  
  if (analysis.ecosystems.includes('Node.js')) {
    lines.push('```bash');
    lines.push('# Run the application');
    lines.push('npm start');
    lines.push('');
    lines.push('# Run in development mode');
    lines.push('npm run dev');
    lines.push('```');
  } else if (analysis.ecosystems.includes('Python')) {
    lines.push('```bash');
    lines.push('# Run the application');
    lines.push('python main.py');
    lines.push('```');
  } else if (analysis.ecosystems.includes('Rust')) {
    lines.push('```bash');
    lines.push('# Run the application');
    lines.push('cargo run');
    lines.push('```');
  } else if (analysis.ecosystems.includes('Go')) {
    lines.push('```bash');
    lines.push('# Run the application');
    lines.push('go run .');
    lines.push('```');
  } else {
    lines.push('```bash');
    lines.push('# Add usage instructions here');
    lines.push('```');
  }
  lines.push('');
  
  // Dependencies
  if (analysis.dependencies.length) {
    lines.push('## Dependencies');
    lines.push('');
    lines.push('| Package | Description |');
    lines.push('|---------|-------------|');
    for (const dep of analysis.dependencies.slice(0, 15)) {
      lines.push(`| \`${dep}\` | - |`);
    }
    if (analysis.dependencies.length > 15) {
      lines.push(`| ... | *${analysis.dependencies.length - 15} more dependencies* |`);
    }
    lines.push('');
  }
  
  // Project Structure
  lines.push('## Project Structure');
  lines.push('');
  lines.push('```');
  lines.push(`${analysis.projectName}/`);
  for (const item of analysis.structure) {
    lines.push(`├── ${item}`);
  }
  lines.push('```');
  lines.push('');
  
  // License
  if (analysis.license) {
    lines.push('## License');
    lines.push('');
    lines.push(`This project is licensed under the ${analysis.license} License.`);
    lines.push('');
  }
  
  // Footer
  lines.push('---');
  lines.push('');
  lines.push('*Generated by [readme-gen-ai](https://github.com/bossondehiggs/readme-gen) - Built by Vega 🤖*');
  
  return lines.join('\n');
}
