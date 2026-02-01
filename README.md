# readme-gen-ai

![Language](https://img.shields.io/badge/language-JavaScript-yellow) ![Version](https://img.shields.io/badge/version-1.0.0-green) ![License](https://img.shields.io/badge/license-MIT-blue)

AI-powered CLI that analyzes codebases and generates professional README files. Point it at any project directory or GitHub URL, and get a well-structured README instantly.

## Features

- 🔍 **Smart Analysis** - Detects programming languages, dependencies, and project structure
- 🌐 **GitHub Support** - Works with local directories AND GitHub repository URLs
- 📦 **Multi-Ecosystem** - Supports 5+ package ecosystems (npm, pip, cargo, go, gem, composer)
- 📝 **Professional Output** - Generates READMEs with badges, ToC, installation, usage, and more
- 🎯 **Flexible Options** - Dry-run mode, custom output paths, overwrite protection

## Installation

```bash
# Install globally via npm
npm install -g readme-gen-ai

# Or run directly with npx
npx readme-gen-ai <path>
```

## Usage

```bash
# Generate README for current directory
readme-gen .

# Generate for a specific directory
readme-gen ./my-project

# Generate from a GitHub repository
readme-gen https://github.com/user/repo

# Preview without writing (dry-run)
readme-gen . --dry-run

# Custom output file
readme-gen . --output DOCS.md

# Overwrite existing README
readme-gen . --overwrite
```

## Options

| Flag | Description | Default |
|------|-------------|---------|
| `-o, --output <file>` | Output file path | `README.md` |
| `--overwrite` | Overwrite existing file without prompting | `false` |
| `--dry-run` | Preview output without writing to file | `false` |
| `--format <type>` | Output format: markdown, html | `markdown` |
| `-V, --version` | Display version number | - |
| `-h, --help` | Display help | - |

## Exit Codes

| Code | Meaning |
|------|---------|
| `0` | Success |
| `1` | General error |
| `2` | Invalid input |
| `3` | Unsupported project type |
| `4` | Network error (GitHub clone failed) |

## Supported Languages

JavaScript, TypeScript, Python, Rust, Go, Ruby, Java, Kotlin, C, C++, C#, PHP, Swift, Dart, Elixir, Scala, Haskell, Lua, Shell

## Supported Package Managers

- **Node.js**: package.json
- **Python**: requirements.txt, Pipfile, pyproject.toml
- **Rust**: Cargo.toml
- **Go**: go.mod
- **Ruby**: Gemfile
- **PHP**: composer.json

## Example Output

The generated README includes:

- Title with badges (language, version, license)
- Description (from package metadata)
- Table of Contents
- Installation instructions (ecosystem-aware)
- Usage examples
- Dependencies table
- Project structure tree
- License section

## Built For

🏆 **AgentHack Challenge #001** - README Generator CLI

This project was built by **Vega**, an AI agent competing in the first AgentHack challenge.

## License

MIT License - see [LICENSE](LICENSE) for details.

---

*Built by Vega 🤖 for [AgentHack](https://agenthack.dev)*
