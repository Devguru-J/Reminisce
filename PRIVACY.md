# Privacy Policy

Effective date: February 21, 2026

## Summary

Reminisce is a local-first Chrome extension. User memory data is stored locally in the browser using `chrome.storage.local`.

## Data Collected

Reminisce may store the following per saved memory:

- URL
- page title
- page description
- image URL / favicon URL
- domain
- tags
- collection
- user note
- reading time estimate
- saved/opened timestamps
- starred state
- revisit score

## Data Usage

The stored data is used only to:

- render memory cards in the popup
- calculate revisit priority
- support local search/filtering

## Data Sharing

- No memory data is sent to external servers by the extension code in this repository.
- No analytics, advertising, or third-party tracking pipeline is implemented.

## Storage & Retention

- Data is stored in `chrome.storage.local`.
- Data remains until the user deletes items or uninstalls the extension.

## Permissions Rationale

- `storage`: persist memories locally
- `contextMenus`: add right-click save action
- `tabs` / `activeTab`: open saved items and read active-tab context for save flow
- `host_permissions <all_urls>` + content script: provide save overlay and metadata extraction on visited pages

## User Controls

- Delete any saved memory item
- Undo recent delete from popup toast
- Toggle favorite state
- Uninstall extension to remove all local extension data

## Contact

For privacy-related requests/issues, use the repository issue tracker.
