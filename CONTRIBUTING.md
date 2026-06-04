# Contributing to MERN-QA

Thank you for your interest in contributing to MERN-QA! We welcome all contributions, including bug fixes, feature requests, documentation improvements, and feedback.

By contributing to this project, you agree to abide by open-source best practices and code standards.

---

## How to Contribute

### 1. Reporting Bugs & Feature Requests
- Check the [Issues](https://github.com/your-username/mern-qa/issues) tab to see if the bug or feature request has already been reported.
- If not, open a new issue detailing:
  - A clear description of the bug or feature.
  - Steps to reproduce (for bugs).
  - Expected vs. actual behavior.
  - Environment details (Node.js version, OS, etc.).

### 2. Code Contributions

To contribute code changes, follow these steps:

#### Step 1: Fork and Clone
1. Fork the repository on GitHub.
2. Clone your fork locally:
   ```bash
   git clone https://github.com/your-username/mern-qa-automation.git
   cd mern-qa-automation
   ```

#### Step 2: Install Dependencies
Install development dependencies in the root folder:
```bash
npm install
```

#### Step 3: Create a Branch
Create a new branch for your feature or bug fix:
```bash
git checkout -b feature/your-feature-name
# or for bug fixes
git checkout -b bugfix/your-bugfix-name
```

#### Step 4: Make Changes & Test Locally
- Implement your changes following our coding standards.
- Test your changes using the mock application:
  ```bash
  cd test-app
  node ../bin/cli.js init --yes
  node ../bin/cli.js run
  ```

#### Step 5: Commit & Push
Commit your changes with clear, descriptive commit messages:
```bash
git add .
git commit -m "feat: add support for dynamic database port overrides"
git push origin feature/your-feature-name
```

#### Step 6: Create a Pull Request (PR)
1. Go to the original repository on GitHub.
2. Click **New Pull Request** and select your branch.
3. Provide a clear description of the changes, referencing any relevant issues (e.g., `Closes #12`).

---

## Coding Standards

- **TypeScript Support**: If modifying analyzer or test generation modules, ensure proper detection for TypeScript syntax and file extensions (`.ts` / `.tsx`).
- **Code Style**: We write clean, modular ES Module JavaScript code. Keep dependencies to a minimum.
- **Diagnostics Safety**: Never execute destructive actions (like port termination or database teardowns) without verifying permissions or raising alerts.
