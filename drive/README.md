# Files

An interface close to Google Drive for [FileBrowser Quantum](https://github.com/gtsteffaniak/filebrowser).
The engine is not changed: everything lives in this folder, on top of the official image.

| File | Role |
| --- | --- |
| `ui/app.js`, `ui/style.css`, `ui/shell.html` | the interface, plain JavaScript and CSS, no build step |
| `ui/boot.js` | chooses the interface: `/settings`, `/tools`, share links and `?classic` keep the original one |
| `ui/blank.*` | what "New document", "New spreadsheet" and "New presentation" start from |
| `install.sh` | adds the interface to the page served by the engine |
| `start.sh` | refuses to start with the default password |

Build: `docker build -t fc-files drive/`

## New version of the engine

    git fetch upstream --tags && git merge vX.Y.Z-stable

Then change the version in `drive/Dockerfile` and build. `install.sh` stops the build if the original page has
changed too much. Nothing outside `drive/` is modified, so the merge has no conflicts.

## What it writes in your files

A hidden folder `.files/` at the root: `trash/`, `starred-<user>.json` and `colors-<user>.json`. A folder listed in `DISKS` (top of
`ui/app.js`) is a separate disk and has its own `.files/trash/`, so that deleting a film does not copy it.
In the trash, a name reads `<time>~<original folder>~<name>`: it can be restored by hand if needed.
The trash is never emptied automatically.

License: Apache 2.0, like the original. Font: Mulish, SIL Open Font License (`ui/muli-LICENSE.txt`).
