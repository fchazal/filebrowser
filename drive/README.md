# Files

An interface close to Google Drive for [FileBrowser Quantum](https://github.com/gtsteffaniak/filebrowser).
Everything lives in this folder, on top of the official image. The engine gets a few more functions, in `engine/`.

| File | Role |
| --- | --- |
| `ui/app.js`, `ui/style.css`, `ui/shell.html` | the interface, plain JavaScript and CSS, no build step |
| `ui/settings.js` | the account and administration pages, loaded when they are opened |
| `ui/boot.js` | chooses the interface: `/tools`, share links and `?classic` keep the original one |
| `ui/blank.*` | what "New document", "New spreadsheet" and "New presentation" start from |
| `engine/state_files.go`, `engine/web_files.go` | rename a user, photo and displayed name, OnlyOffice connection |
| `engine/apply.sh` | adds these two files to the source of the engine, and the three lines that call them |
| `install.sh` | adds the interface to the page served by the engine |
| `start.sh` | refuses to start with the default password |

Build: `docker build -t fc-files drive/`

## New version of the engine

    git fetch upstream --tags && git merge vX.Y.Z-stable

Then change the version and the commit in `drive/Dockerfile` and build. `install.sh` and `engine/apply.sh` stop the
build if the original page or the engine has changed too much. Nothing outside `drive/` is modified, so the merge has no conflicts.

## Calls added to the engine

| Call | Who | Role |
| --- | --- | --- |
| `POST /api/users/rename?username=` | oneself, or an administrator | `{"username"}`; needs `X-Password`. Links, groups and rules follow |
| `GET /api/users/profiles` | everyone: oneself; administrator: all | displayed names and photos |
| `PATCH /api/users/profile?username=` | oneself, or an administrator | `{"name", "photo"}`; the photo is a JPEG, PNG or WebP of 200 KB at most |
| `GET`, `PUT`, `DELETE /api/settings/office` | administrator | the connection; changes need `X-Password`. The secret is never sent back |
| `POST /api/settings/office/test` | administrator | checks the address and the secret |

They are stored in the `settings` table of the engine's database (`files.office`, `files.profile.<user id>`), so the
official image can still open it. `DELETE /api/settings/office?config=true` goes back to `config.yaml`.

## What it writes in your files

A hidden folder `.files/` at the root: `trash/`, `starred-<user>.json` and `colors-<user>.json`. A folder listed in `DISKS` (top of
`ui/app.js`) is a separate disk and has its own `.files/trash/`, so that deleting a film does not copy it.
In the trash, a name reads `<time>~<original folder>~<name>`: it can be restored by hand if needed.
The trash is never emptied automatically.

License: Apache 2.0, like the original. Font: Mulish, SIL Open Font License (`ui/muli-LICENSE.txt`).
