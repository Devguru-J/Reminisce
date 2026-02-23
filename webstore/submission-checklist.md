# Chrome Web Store Submission Checklist

## Account setup
- Register CWS developer account and pay one-time fee
- Enable 2-step verification on the Google account

## Package
- Bump `manifest.json` version for release
- Build zip with `./scripts/package-release.sh`
- Confirm zip contains only runtime files

## Store Listing
- Extension name
- Short description (`webstore/short-description.txt`)
- Detailed description (`webstore/detailed-description.md`)
- Category + language
- At least one screenshot
- Extension icons visible and accurate

## Privacy
- Publish privacy policy URL (GitHub Pages recommended)
- Ensure Dashboard privacy fields match actual behavior

## Final checks
- Permissions are minimal and justified
- Save flow works (overlay/context menu/popup)
- Today resurfacing works
- Search works
- Delete/Undo works
