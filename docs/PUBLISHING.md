# Publishing after review

**Demo** · https://boltguard-ai.prosperousolm128.chatgpt.site/

The project is prepared for the existing [boltguard repository](https://github.com/jayanthkc262-byte/boltguard). The build does not push changes to GitHub.

## Manual merge in PowerShell

1. Open the existing clone in VS Code. Check `git remote -v`, `git status` and `git log -1`. Confirm the remote is jayanthkc262-byte/boltguard and the working tree is clean. Keep any local edits safe before continuing.
2. Update and back up the current main branch. Choose a fresh local backup tag and review branch if the names below already exist.

```powershell
git switch main
git pull --ff-only origin main
git tag backup-before-dashboard
git switch -c joint-monitoring
```

3. Extract boltguard-github.zip outside the clone. Copy the **contents** of the inner boltguard directory to the clone root, including .github and .gitignore. Keep .git intact. Do not remove existing files. The package was prepared against 571b5bd. Merge any newer edits carefully before staging.
4. Inspect the diff and run the tests. Check the staged list for private files, generated keys, personal observations and databases.

```powershell
git status --short
git diff
git add -- README.md .gitignore .env.example .github Start-Windows.bat backend docs firmware reference tests tools web requirements.txt requirements-test.txt netlify.toml
git diff --cached --stat
git diff --cached --check
git commit -m "Add BoltGuard AI joint monitoring, telemetry and bench validation"
git push -u origin joint-monitoring
```

5. Open a pull request from joint-monitoring into main. Review the changes and checks before merging. Do not force-push. Existing root calibration and observations files are unchanged.

**Browser alternative.** In the existing repository create a review branch from the current main branch. Select Add file, then Upload files. Drop the extracted contents, confirm hidden files and directory paths, and commit only to that review branch. Review the diff and open a pull request. If browser upload skips dotfiles or the workflow, use Git locally.

## Public demo and private hardware

The published site serves only web/. To host it separately, use a static HTTPS service with web as the publish directory. The included netlify.toml configures this layout. No build command or environment secrets are needed. Test the new URL before changing links. Never host the project root, local/ or the receiver on public static hosting.

**Suggested repository description**

Explore 678 simulated joints across 102 named bridges and 11 virtual labs, with road, rail and pedestrian crossings, vibration trends, calibration, CSV replay and a separate Arduino UNO Q bench monitor.

**Topics**

`arduino-uno-q` `embedded-systems` `condition-monitoring` `iot` `bridge-monitoring` `vibration` `sensor-calibration` `anomaly-detection` `python` `sqlite` `javascript`

**Website field**

https://boltguard-ai.prosperousolm128.chatgpt.site/

**Profile README row**

```markdown
| [BoltGuard AI](https://github.com/jayanthkc262-byte/boltguard) | Interactive multi-site bridge simulation and Arduino UNO Q bench monitor for bolted joints | [Interactive demo](https://boltguard-ai.prosperousolm128.chatgpt.site/) |
```

### Static study assets

After editing the load study, run `python tools/refresh_assets.py` from the repository root before publishing. The helper updates content identifiers from the numerical modules through the main application and stylesheet references. Run `python tools/refresh_assets.py --check` to confirm that a returning visitor will request the matching set of files. Retain the query strings when copying the web folder.
