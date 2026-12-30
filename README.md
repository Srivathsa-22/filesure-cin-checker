# FileSure – CIN & LLPIN Checker

A bulk format-validation tool for Indian Corporate Identification Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs).

**Format validation only. This tool does not verify company existence or current registration status against MCA records.**

## Features

- Validate multiple CINs and LLPINs in one batch.
- Process up to 1,000 non-empty input lines.
- Normalize lowercase identifiers and harmless whitespace.
- Detect invalid formats and malformed characters.
- Identify common CIN components:
  - Listing status
  - Industry code
  - State / ROC code
  - Incorporation year
  - Company type
  - Registration number
- Identify LLPIN format and missing-hyphen warnings.
- Display valid, warning, and invalid results separately.
- Provide suggestions for common input mistakes.
- Responsive interface with a dark theme.
- Automated tests using Vitest.

## Technology Stack

- React
- JavaScript
- Vite
- CSS
- Vitest
- Oxlint
- Git and GitHub
- Vercel

## Getting Started

### Prerequisites

Install Node.js and npm.

### 1. Clone the repository

```bash
git clone https://github.com/Srivathsa-22/filesure-cin-checker.git
```

### 2. Navigate to the project

```bash
cd filesure-cin-checker
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the development server

```bash
npm run dev
```

Open the local URL displayed in your terminal.

## Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm test` | Run automated tests |
| `npm run lint` | Check code quality |
| `npm run build` | Create production build |

## Validation Behaviour

### CIN

A CIN is expected to contain 21 characters.

The application checks the identifier's structure and decodes its applicable components.

### LLPIN

An LLPIN follows the expected `AAA-0000` format.

The application checks its structure and identifies common formatting issues.

### Result Categories

- **Valid:** No errors or warnings detected.
- **Warning:** The identifier has a recognizable structure but contains an issue requiring attention.
- **Invalid:** The identifier does not satisfy the expected format or contains invalid characters.

## Important Limitations

- This application performs format validation only.
- It does not connect to MCA databases or verify actual company records.
- Industry codes are displayed as raw codes; no industry-name mapping is claimed.
- Unrecognised or uncertain state / ROC codes may produce warnings.
- A valid format does not guarantee that an identifier is registered, active, or genuine.
- CIN and LLPIN checks are limited to the implemented validation rules.

For official company information, refer to the [Ministry of Corporate Affairs (MCA)](https://www.mca.gov.in/).

## Testing

The project includes automated tests for:

- Input normalization
- CIN validation
- LLPIN validation
- Identifier detection
- Batch processing
- React user interface

Run the complete test suite:

```bash
npm test
```

## Project Structure

```text
filesure-cin-checker/
├── src/
│   ├── components/
│   ├── data/
│   ├── lib/
│   ├── App.jsx
│   ├── App.css
│   └── index.css
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

## Deployment

The application is deployed using Vercel and connected to the GitHub repository for continuous deployment.

## Author

**Karanam Srivathsa**

GitHub: [Srivathsa-22](https://github.com/Srivathsa-22)

Repository: [FileSure – CIN & LLPIN Checker](https://github.com/Srivathsa-22/filesure-cin-checker)

---

*Built as an internship assessment project.*