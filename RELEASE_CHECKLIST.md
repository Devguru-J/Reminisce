# Release Checklist

## 1) Product QA

- [ ] Save from floating button works on major sites
- [ ] Save from context menu works
- [ ] Save from popup works
- [ ] Overlay keyboard support works (`Enter`, `Esc`, outside click)
- [ ] Duplicate save updates existing item (same normalized URL)
- [ ] Today ranking reflects revisit score
- [ ] Queue shows never-opened items only
- [ ] Star toggle affects ranking
- [ ] Delete + Undo + dismiss toast are stable
- [ ] Search works for title/domain/tags/note/time keywords

## 2) Technical QA

- [ ] `manifest.json` version bumped for release
- [ ] Icons (`16/48/128`) are final and readable in toolbar
- [ ] No debug UI/log noise remains
- [ ] Permissions are minimal and justified in docs
- [ ] Extension reload test passes without runtime errors

## 3) Store Readiness

- [ ] Final extension name/description reviewed
- [ ] Privacy policy text finalized (`PRIVACY.md`)
- [ ] At least one screenshot prepared (1280x800 or 640x400)
- [ ] Promotional graphics prepared if needed
- [ ] Category/language/support email set

## 4) Package

- [ ] Create clean zip from extension root
- [ ] Zip includes required files and excludes local artifacts

Example:

```bash
cd reminisce
zip -r reminisce-v1.0.0.zip . -x "*.git*" "*.DS_Store" "*.zip"
```

## 5) Post-release

- [ ] Tag release in Git
- [ ] Update `CHANGELOG.md`
- [ ] Track issues from first users
