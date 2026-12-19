# Security+ Study

A free, local study workspace for Security+ SY0-701 practice. Work through questions, explore interactive scenarios, review explanations, and track progress. Built with React, Vite, and a small Node.js API as a community study resource and a working portfolio project.

**Open for community review.** This is an unofficial, supplementary study aid. Questions, answer keys, explanations, and scores may contain errors or ambiguity. Check uncertain material against current exam objectives, official technical documentation, your licensed training, and your instructor. Practice results do not predict an exam pass. This project is not affiliated with or endorsed by CompTIA and contains no official exam questions or exam dumps.

## What's included

| Study material | Count |
| --- | --- |
| Knowledge questions, including multiple-select items | 857 |
| Short interactive exercises | 456 |
| Multi-step performance-based questions (PBQs) | 233 |
| Fixed-bank items | 1,546 |
| Supplemental multi-step simulations | 7 |
| Assessments | 17 practice exams and one 16-item coverage challenge |

Use **Pause exam** before stepping away from an exam or timed practice. Wait for **Timer paused** before closing the tab. Reopen the attempt in **History** and choose **Resume timer** to continue. Closing the tab alone leaves the timer running.

If time runs out, choose **Continue untimed** on the exam card or result page. This opens the same attempt at the first blank and keeps saved answers and flags. The original timed percentage stays visible for reference. The attempt leaves progress totals until you submit it again.

The progress snapshot counts answered items from expired exams. **Missed on last try** tracks the latest graded answer for each question. **Scheduled review** includes correct and missed answers due for spaced practice.

Results separate unanswered questions from missed answers. Blanks still earn zero points. To remove a finished or expired timed attempt, open **History**, select its result, and confirm **Delete result**. This permanently removes that attempt and its contribution to scores and mistakes for everyone sharing the same login. Bookmarks, study days, other attempts, and Human Review reports stay saved.

Practice includes matching, ordering, ports and protocols, acronyms, architecture roles, firewall rules, log interpretation, and simulated CLI tasks. Every item appears once across the assessment catalog; retakes reuse those fixed items. Assessment domain counts describe the practice material and do not reproduce an official exam blueprint or scoring formula.

CLI exercises offer command choices, including distractors, compare the selected text with the lab fixture, and display canned output. They never execute your commands. Firewall exercises evaluate simulated rules only. Practice includes single-service policies, combined services, ordered exceptions and repairs to existing rules. A policy that permits none of the required traffic earns zero for the policy portion.

Selected questions include diagrams of network paths, certificate chains, access permissions, and recovery dependencies. Comparison charts show measured values alongside the original evidence. Use **Enlarge** to inspect labels, or select a frame number in a simulated packet capture to inspect its details. Recovery timelines show the evidence used to evaluate downtime and data loss. The Acronyms trainer uses 52 typed prompts. Across the fixed assessments those same slots provide 26 recognition questions and 26 typed prompts. This mix is a study choice, not an official exam distribution.

**Flashcards** offers 395 unique recall cards. Section filters include 43 port cards, 163 service-related cards, and 359 acronym-related cards; these sections overlap. Click a card (or press Enter/Space) to spin it to the answer, move Back/Next, and tag difficult cards for focused review.

## Install and start

Requirements: **Node.js 22.12+** (Node.js 24 LTS recommended), npm, Git, and Bash. Use Linux, macOS, or Windows through WSL/Git Bash. Installation downloads dependencies from npm; no API keys or cloud account are required.

```bash
git clone https://github.com/the-vibe-dev/security-plus-study.git
cd security-plus-study
bash install.sh
```

Open **http://127.0.0.1:4173**. **No password or login is required.** The installer installs dependencies, builds the site, loads the included packs, and starts the server in the foreground. Press **Ctrl+C** to stop it.

If you downloaded a source ZIP, extract it and run `bash install.sh` from the extracted project folder.

To start again:

```bash
bash start-local.sh
```

To choose another port:

```bash
PORT=4180 bash start-local.sh
```

The server binds to `127.0.0.1`. The local launcher clears inherited study credentials and configures the matching local origin. This setup is for use on your own computer. One running instance shares server progress among its visitors; use separate data directories for separate learners.

Manual installation without Bash:

```bash
npm ci --include=dev
npm run build
npm run seed
npm start
```

For password-free manual use, leave `NODE_ENV`, `STUDY_USERNAME`, and `STUDY_PASSWORD` unset. Production mode requires credentials. No `.env` file is needed or automatically loaded.

## How to study

1. Start a **Practice Exam** or use **Practice by Skill** for focused work.
2. Explore **PBQ Labs**, **CLI Tools**, **Acronyms**, and **Ports & Protocols**.
3. Read the feedback and use **Review Mistakes** to revisit weak areas.
4. Resume saved sessions and review completed work through **History** and **Progress**.
5. Use **Flag content** or **Flag explanation / answer key** when something needs a closer look.
6. Open **Flashcards** from navigation or Overview for quick recall and printable CSV downloads.

In **PBQ Labs**, filter 233 bank cases by topic. Choose **Practice case** to check decisions and read explanations, or take a random timed set of up to five cases from the selected topic. The seven featured simulations also have their own 45-minute exam.

New bank cases include a separate graded worksheet. Classify records, identify services for a firewall change, or convert local timestamps to UTC. The worksheet contributes 50% when the main decision is single choice and 25% for other tasks. Each question keeps its original point budget. Older attempts retain the layout and scoring in use when they started.

Fixed exams and timed attempts show scores after submission. Their results omit explanations and answer keys, including when reopened from History.

Use **Situation brief** to reopen the case requirements. The original multi-part labs group related decisions into steps and include a final review screen. Evidence pins in those original labs are temporary notes. Graded responses save with the attempt. Ordering and timeline tasks include **Use this order** to confirm a sequence without moving a card.

## Flashcards and printing

Choose **All cards**, **Ports**, **Services**, or **Acronyms**. Click the card to reveal the answer, then use **Back** and **Next**. **Tag for review** saves difficult cards; **Tagged cards only** narrows the study deck. Use **Find a card** to search terms, expansions, and service details. Each new card starts with its front showing. The rotation respects reduced-motion preferences and the controls support keyboard use.

The download panel offers **All cards**, **Choose sections**, and **Tagged cards**. Section checkboxes also let you download only tagged cards from particular sections. A card may belong to more than one section, but combined selections and CSV exports include each card only once. Downloads are independent of the current study filter and include Sections, Front, Back, and Tagged for review columns. Open the UTF-8 CSV in a spreadsheet, enable text wrapping, and print the columns you need. This is a printable table, not an automatically aligned duplex card template.

Flashcard review tags save in `STUDY_DATA_DIR/flashcard-review/`, including during password-free local use, and survive restarts. Visitors sharing a local instance or a site login share its tags. Tags remain separate from question bookmarks, attempt markers, and Human Review concerns. Older tags for consolidated service/acronym cards automatically resolve to their shared card. Back up the data directory to retain them.

Ports describe common defaults and typical transports; they are not proof of what a configured service actually does. The acronym deck covers all **334 entries (328 distinct abbreviations)** in the official SY0-701 v6.0 appendix, plus 33 supplemental terms. Shared concepts are combined into one card; ambiguous meanings have clear context, including MAC, PAM, RA, RBAC, SAN, and SoC/SOC. For example, the port 25 card includes SMTP and its expansion instead of adding reverse service and acronym cards. Protocol/service purpose cards include email security, federation, PKI, monitoring, wireless security, and legacy protocols. See the [coverage guide and references](docs/flashcard-coverage.md) for the mapped scope. CompTIA does not publish an exhaustive port-number checklist in these objectives; port cards use common defaults and deployment notes. Port references include the [IANA registry](https://www.iana.org/assignments/service-names-port-numbers/), [FTP](https://www.rfc-editor.org/rfc/rfc959), [HTTP/3](https://www.rfc-editor.org/rfc/rfc9114), and [mail submission over TLS](https://www.rfc-editor.org/rfc/rfc8314).

## Review questionable material

**Human Review** collects question and explanation concerns separately from mistakes, bookmarks, and per-attempt revisit markers.

- Flag a question or a displayed explanation, choose a reason, and add an optional task ID, note, or reference.
- Review concerns against trusted documentation, course material, or an instructor's guidance. Record the outcome before resolving a flag; resolving it does not edit the study bank or certify its accuracy.
- Search and filter by Open, In review, or Resolved. The original captured content stays with the flag.
- Export the shown reviews as JSON for inspection or backup.

On a site with a login, flags are saved on the server and can be reviewed from another browser using that login. Anyone with the same login can see them. Use **Copy browser flags to site** to transfer older flags from the browser where they were created. Copying retains existing site flags and the original browser records.

In password-free local use, flags are saved in the browser for that origin. Export them before clearing browser data. Failed saves keep the form open, and stale forms cannot overwrite a newer review.

No report is automatically sent anywhere. Exports do not automatically include learner answers, scores, or attempt IDs, but they do include captured study content and your free-text notes. Check them carefully before sharing, especially with custom imports. Do not include private information, restricted training material, credentials, or real exam questions.

To request a public review, search [GitHub Issues](https://github.com/the-vibe-dev/security-plus-study/issues), then open a [Questionable study content issue](https://github.com/the-vibe-dev/security-plus-study/issues/new?template=content-review.yml). Provide the public item/task ID, explain the concern in your own words, and include a safe reference. **Do not upload a raw Human Review export.** An issue requests review; it is not proof of an error or a guarantee of verification.

## Source material and custom imports

The installer loads all three bundled source archives:

| Archive | Contents |
| --- | --- |
| `security_plus_sy0_701_study_pack.zip` | 300 knowledge questions and 25 PBQs |
| `test_prep_2_security_plus_sy0_701.zip` | 300 knowledge questions and 25 PBQs |
| `security_plus_sy0_701_practical_site_upgrade.zip` | Combined practical bank, answer keys, and fixed exam manifests |

Answer keys are intentionally included for self-study. The running API withholds them from candidate responses until feedback is allowed. This is an educational resource, not a secure proctored exam system.

For your own question bank, use a fresh data directory without running the seed command:

```bash
STUDY_DATA_DIR=./custom-data bash start-local.sh
```

This opens the standard quiz workspace with **Library → Import question file**. The practical workspace uses its structured packs and does not provide that import screen.

Import single-answer questions as CSV:

```csv
question,option_a,option_b,option_c,option_d,correct_option,domain,objective,explanation
Which protocol encrypts web traffic?,HTTP,HTTPS,FTP,Telnet,B,4,4.5,HTTPS protects HTTP traffic with TLS.
```

Or import JSON:

```json
{
  "questions": [{
    "question": "Which protocol encrypts web traffic?",
    "options": ["HTTP", "HTTPS", "FTP", "Telnet"],
    "answer": "HTTPS",
    "domain": "4",
    "explanation": "HTTPS protects HTTP traffic with TLS."
  }]
}
```

Each question needs at least two options and an answer. `domain`, `objective`, and `explanation` are optional. ZIP files may contain supported CSV/JSON files. See [the JSON example](examples/starter-questions.json). Share only original material or content you have permission to distribute.

## Data and privacy

Imported libraries, server progress, flashcard review tags, and authenticated Human Review flags live in `data/` by default. Set `STUDY_DATA_DIR` to choose another location and use that same value whenever you restart the app. Back up this directory to preserve server data. Browser sessions and browser-only flags require a separate browser backup or export.

Re-running the installer preserves existing content and progress for the same study-bank version. Use separate data directories for different versions so saved attempts retain their original material. An administrator upgrading a shared installation can preserve the previous `practical-content.json` under `content-archive/<SHA-256 of its version string>.json` in the same data directory before replacing the current bank. Saved attempts use their original bank; new practice uses the current bank. Keep these archives with your data backups. If an original bank is missing, the app refuses to regrade that attempt with a different bank.

The application does not send questions or progress to a third-party API. Fonts and assets are bundled locally. Installation contacts npm. Credentials, `.env` files, local data, dependencies, build output, unrelated archives, and private deployment records are excluded from Git.

`PORT` defaults to `4173`. `STUDY_ORIGIN` controls permitted browser mutation origins and defaults to the local server URL. Command-line API mutation requests must send `X-Study-Request: 1`.

## Development and validation

```bash
npm ci --include=dev
npm run practical:validate
npm run flashcards:validate
npm run build
npm run check
```

Checks cover pack structure, imports, item grading, renderers, assessment save/resume, browser drafts, API origin checks, local Human Review storage, flashcard tag persistence, official acronym-meaning coverage, protocol/service coverage, existing card identities, and CSV exports. Passing tests demonstrate the tested behavior and internal consistency; they do not establish factual accuracy or instructor approval.

Rebuild source packs from their authored CSV/JSON/JSONL files with Python 3:

```bash
python3 scripts/rebuild-content.py
```

The practical archive contains its authoring inputs and offline builder. The rebuild keeps all three archives, Markdown study copies, and source-pack hash manifests in sync.

An optional browser check requires Chromium:

```bash
CHROMIUM_PATH=/usr/bin/chromium node scripts/check-human-review-ui.mjs
```

It uses temporary study data and a temporary browser profile. For manual review, check question wording, explanations and references alongside desktop/mobile interactions, save/resume, exports, and light/dark layouts.

`npm run dev` starts Vite for frontend work; it does not start the API. Use the built site through the Node server for the complete study workflow.

## Contributing

Community review is welcome: report questionable material, suggest clearer explanations, improve accessibility, add original practice content, or strengthen tests. Explain the proposed change and include an authoritative reference where possible. Run the checks and build before opening a pull request.

Do not submit exam dumps, proprietary course text, credentials, personal progress, or private study packs. Keep issue reports minimal and suitable for a public repository.

## Review status

Public review status checked November 14, 2026:

| Review activity | Recorded progress and boundary |
| --- | --- |
| Automated grading, import, renderer and consistency checks | Present in the repository; passing checks verify tested behavior, not the truth of every answer. |
| Model-assisted editorial review | Reported for this release; it is not independent factual or instructor approval. |
| Item-by-item human factual review | No completed item-level factual-review ledger is published; no completion percentage is claimed. |
| Hardware execution of study exercises | The website uses simulated commands and canned results. A command being tested separately on hardware would not mean the website runs it there. |

See [content review and shared data](docs/content-review-status.md). The project is not currently sold by TideCore as a paid course or software subscription; existing MIT permissions remain unchanged.


This study bank has received model-assisted editorial review and automated grading, import, and interface checks. It has not been validated by a human instructor or by CompTIA. Review remains open: verify uncertain answers and report specific concerns through the content-review issue template.

Terminology is checked against the [published SY0-701 objectives](https://comptiacdn.azureedge.net/webcontent/docs/default-source/exam-objectives/comptia-security-sy0-701-exam-objectives-(6-0).pdf), with technical references included in the source packs. Acronyms can vary by context; some exercises explicitly accept both exam-list and technical wording.

## License

[MIT](LICENSE) for this repository's code and original study content. Referenced third-party documents retain their own terms. Security+ and CompTIA are trademarks of their respective owners.
