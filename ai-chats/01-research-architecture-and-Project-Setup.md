# CIN and LLPIN research

**Created:** 12/30/2026 11:31:54  
**Updated:** 12/30/2026 11:35:37  
**Exported:** 12/30/2026 18:55:15  
**Link:** [Original chat](<https://claude.ai/chat/2a29fabd-6e22-3a3d-ac38-51cf3b7c2d5d>)  

## User:

> 12/30/2026 11:31:55

Let's begin the FileSure CIN & LLPIN Checker assignment.

Before writing any code, research the Indian CIN and LLPIN formats thoroughly.

Cover:

1. What a 21-character CIN represents.
2. Each section of the CIN and its meaning.
3. Listing-status codes.
4. Industry/activity codes.
5. State and UT codes.
6. Incorporation-year rules.
7. Company classification codes.
8. LLPIN structure.
9. What can be validated from the identifier alone.
10. What requires an actual MCA database lookup.

Requirements:

- Prefer official MCA sources.
- Provide source links.
- Do not invent codes or validation rules.
- Identify exceptional and ambiguous cases.
- Clearly distinguish format validation from company existence verification.

Then propose:

- Validation architecture.
- JavaScript data structures.
- Validation rules.
- Error-handling strategy.
- Tricky test cases.
- React project structure.

We are using React, Vite and JavaScript in VS Code.

I am a fresher. Explain technical decisions briefly and clearly.

Do not generate code yet. First provide the research and architecture proposal for review.

## Assistant:

> 12/30/2026 11:33:26 · claude-sonnet-5-6

> Deciding where to save the document.

I'll research the official CIN and LLPIN rules first, then give you a proposal to review, with no code yet.

I've saved the proposal to your project and I'm now summarizing it for you.

The full research and architecture proposal is in your project as `claude/cin-llpin-research-and-architecture.md`, ready for review. I haven't written any app code.

**Key findings**

- I found no official MCA specification for CINs. The best government source I found is a [statistics ministry manual](https://mospi.gov.in/sites/default/files/publication_reports/ASI/ASI_Manual_2021-22.pdf) covering the six parts and most company codes.
- That manual defines FLC as a public foreign company, although many websites say "financial lease company".
- Don't translate the industry code into a name. The manual cites NIC-2004, while today's incorporation form uses NIC 2008.
- State codes are the weakest area. Newer ones such as DC, MR and UW rest on non-official sources, so an unrecognised code should be a warning, not an error.
- An LLPIN looks like `AAB-1234` and tells you nothing else about the LLP.
- A valid format never proves the company exists. Only an MCA lookup can.

**Proposed design:** plain JavaScript validation kept separate from React, with three results (Valid format, Warning, Invalid), no backend, and Vitest for tests.

**Before we code, please:**

1. Paste the assignment brief, especially whether it wants single checks, bulk paste or CSV export.
2. Tell me if you agree that unrecognised state or company codes should only warn.

My searches also showed other candidates' public GitHub repos for this same take-home. Build and explain your own, because interviewers may compare.

## User:

> 12/30/2026 11:34:42

> File: 

## Assistant:

> 12/30/2026 11:34:59 · claude-sonnet-5-6

> Checking the code table and validation rules.

You pasted the proposal back without a note, so I reviewed it again. **The design is sound enough to build.** I found two gaps and fixed both in the project copy:

- **Type detection was undefined.** It now says what counts as a CIN attempt, so `X72900...` gets a "listing status" error instead of just "unknown input".
- **Hidden characters could slip through.** The app will now check for them before uppercasing or trimming spaces.

Two limits remain. Many state codes still rest on non-official sources, so check them against the data.gov.in dataset when you're on your laptop. Bulk checking also isn't designed yet.

**Next stage:** set up React and Vite and push the empty project to GitHub. First, please paste the assignment brief, because it decides whether we build a single checker or bulk checking too. If you don't have a written brief, say "start setup".

## User:

> 12/30/2026 11:35:05

I agree with the proposed architecture and the three validation outcomes.

For your questions:

1. The assignment requires bulk input of Indian CINs and LLPINs, one per line. Each result should show format validity, exact errors, entity type, listing status where applicable, state, incorporation year and company type. It also needs a responsive interface, public deployment and sensible handling of empty, invalid and very long input. CSV export is an additional feature we can consider.

2. Unknown state or company classification codes should produce a warning rather than an automatic invalid result, unless there is reliable evidence that the code is structurally impossible.

Before implementation, please do one final thing:

- Create a requirements checklist based on the assignment.
- Separate mandatory features from optional enhancements.
- Identify unresolved research limitations.
- Define the exact input and output structure for CIN and LLPIN validation.
- Propose the minimum test cases required before we build the frontend.

Do not write code yet. Once this checklist is complete, we will begin implementation.

## Assistant:

> 12/30/2026 11:35:37 · claude-sonnet-5-6

I've saved the checklist to your project as `claude/requirements-and-test-plan.md`. There's still no app code.

**Mandatory**

- Bulk input, one identifier per line
- For each line: validity, exact errors, entity type, listing status, state, year and company type
- Responsive design and public deployment
- Sensible handling of empty, invalid and very long input

**Optional, afterwards:** CSV export first, then summary counts, filtering and duplicate flags.

**Input and output:** you paste one text block and get one result per non-blank line, with its original line number. LLPINs show "Not applicable" for listing, state, year and company type, because the number doesn't encode them.

**Before the frontend:** 27 test cases must pass, covering both formats, warnings, messy pastes and size limits.

**Biggest open research gap:** many state codes still rest on non-official sources, so disputed ones will show a warning.

**One choice to check:** input over 1,000 lines or 100,000 characters is rejected with a clear message, never silently cut. These limits are my suggestion, not the assignment's.

If that works, reply **"start setup"** and we'll create the Vite project and GitHub repo on your laptop.

Powered by Claude Exporter (https://www.ai-chat-exporter.net)
