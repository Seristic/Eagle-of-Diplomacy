# Contributing to DiscordJS-v14-Bot-Template

Thank you for considering contributing to this Discord bot template! We welcome contributions that improve functionality, add features, or fix bugs. Please follow these guidelines to ensure a smooth process.

## Code of Conduct

**🚨 IMPORTANT**: All contributors must comply with our [Code of Conduct](../CODE_OF_CONDUCT.md). This includes:

- **Trans Rights Enforcement**: No transphobic content, language, or features
- **Inclusive Content Preservation**: Maintaining the spirit of inclusivity in all contributions
- **License Compliance**: Adhering to the SOLACE License terms for inclusive content

**Violation of the Code of Conduct will result in immediate rejection of contributions and potential license termination.**

## Getting Started

1. **Fork the Repository**: Click "Fork" on the [GitHub repository](https://github.com/seristic/DiscordJS-v14-Bot-Template).
2. **Clone Your Fork**:

   ```bash
   git clone https://github.com/seristic/DiscordJS-v14-Bot-Template.git
   cd DiscordJS-v14-Bot-Template
   ```

3. **Install Dependencies**:

   ```bash
   npm install
   ```

4. **Create a Branch**:

   ```bash
   git checkout -b feature/your-feature-name
   ```

## Development Guidelines

- **Code Style**: Follow JavaScript ES6+ conventions. Use Prettier for formatting.
- **Folder Structure**:
  - Commands: `src/commands/[category]/[command].js`
  - Events: `src/events/[event].js`
  - Utilities: `src/utils/[utility].js`
- **Testing**: Test your changes locally with `node cluster.js`. Ensure commands load in the ASCII table and no errors occur.
- **Translations**: Add new keys to `languages/en.json` and `languages/es.json` for multi-language support.
- **Error Handling**: Use `client.errorManager.handleError` for errors to maintain consistent logging.

## Submitting Changes

1. **Commit Changes**:

   ```bash
   git commit -m "Add feature: your feature description"
   ```

2. **Push to Your Fork**:

   ```bash
   git push origin feature/your-feature-name
   ```

3. **Create a Pull Request**: Open a PR on the main repository with a clear description of your changes.

## Code Review

- PRs will be reviewed for functionality, code quality, and compatibility.
- Ensure your changes don’t break existing features (e.g., hybrid sharding, MongoDB, live reload).
- Include tests or example outputs if possible.

## Community Standards

- Be respectful and inclusive. We support trans rights and expect contributors to uphold a welcoming environment.
- Report issues or suggest features via [GitHub Issues](https://github.com/seristic/DiscordJS-v14-Bot-Template/issues).

## Questions?

Contact the maintainer via GitHub Issues.

Thank you for contributing!
