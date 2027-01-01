<div align="center">

<img width="96" alt="" src="docs/images/logo.svg">

# Files

**Your own drive, on your own server.**

A web app close to Google Drive, in one container. It shows the folders you already have, exactly as they are on the disk.

[![License](https://img.shields.io/badge/license-Apache_2.0-0b5fc4)](LICENSE)
[![Engine](https://img.shields.io/badge/engine-FileBrowser_Quantum_2.1.1-2fa35c)](https://github.com/gtsteffaniak/filebrowser/releases/tag/v2.1.1-stable)

[Features](#features) · [Get started](#get-started) · [WebDAV](#webdav) · [OnlyOffice](#documents-with-onlyoffice) · [How it works](#how-it-works)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.webp">
  <img alt="A folder in Files: previews in the middle, the folder tree on the left, details on the right" src="docs/images/files.webp">
</picture>

</div>

## Features

- **Browse:** grid or list, folder tree, filters by type and date, details panel.
- **Preview:** photos, videos, music, PDF, text, and the first page of office documents.
- **Organize:** drag and drop, also in the tree, multiple selection, stars, folder colors, undo, and a menu on right-click.
- **Upload and download:** files or whole folders, in pieces, so that a large file survives a slow line. A panel shows
  the progress, and several files are downloaded as one zip.
- **Never lose a file by accident:** a trash you can restore from, and no silent overwrite when two names collide.
- **Share:** a link to view, add or edit, with a password and an end date if you want. Visitors get the same interface.
- **Edit:** text files in Files itself, and Word, Excel and PowerPoint files with OnlyOffice.
- **Connect other programs:** WebDAV, with one password per device and no end date.
- **Install it:** on a computer or a phone, Files opens in its own window, like any app.
- **Make it yours:** name, icon, accent color, light or dark.
- **Sign in** with a password, or with a passkey: your fingerprint, your face or a security key, without typing anything.
- **Your account:** name, user name, password, photo, passkeys, and two-step verification.
- **Administration:** users, groups, folder access, limits, shared links, activity, WebDAV and OnlyOffice, on simple pages.
- **Stay in sync with the disk:** a file added over Samba or SSH appears by itself within seconds.

<table>
  <tr>
    <td width="50%"><img alt="Photo gallery in dark mode" src="docs/images/gallery-dark.webp"><p align="center"><b>Photos</b>, here in dark mode</p></td>
    <td width="50%"><img alt="A photo opened full screen" src="docs/images/viewer.webp"><p align="center"><b>Viewer</b>, with the arrow keys</p></td>
  </tr>
  <tr>
    <td><img alt="A Word document opened in OnlyOffice" src="docs/images/office.webp"><p align="center"><b>Documents</b>, edited in OnlyOffice</p></td>
    <td><img alt="The share window with its link, what visitors can do, and the end date" src="docs/images/share.webp"><p align="center"><b>Share links</b></p></td>
  </tr>
  <tr>
    <td><img alt="Choosing the color of a folder" src="docs/images/colors.webp"><p align="center"><b>Folder colors</b></p></td>
    <td><img alt="The list view in dark mode" src="docs/images/list-dark.webp"><p align="center"><b>List view</b></p></td>
  </tr>
  <tr>
    <td><img alt="The account page, with the photo, name, user name and password" src="docs/images/account.webp"><p align="center"><b>Account</b></p></td>
    <td><img alt="The list of users and the rights of new accounts" src="docs/images/users.webp"><p align="center"><b>Users</b></p></td>
  </tr>
  <tr>
    <td><img alt="The appearance page: name, accent color, light or dark, icon" src="docs/images/appearance.webp"><p align="center"><b>Appearance</b>: color, light or dark, icon</p></td>
    <td><img alt="Uploads in progress in the corner of the window" src="docs/images/upload.webp"><p align="center"><b>Uploads</b></p></td>
  </tr>
</table>

## Get started

You need Docker. Put these two files in an empty folder.

`compose.yaml`

```yaml
services:
  files:
    image: ghcr.io/fchazal/filebrowser:latest
    restart: unless-stopped
    user: "1000:1000"                      # the owner of your files
    ports: ["8080:8080"]
    environment:
      FILEBROWSER_CONFIG: /home/filebrowser/config.yaml
      FILEBROWSER_ADMIN_PASSWORD: ${FILES_PASSWORD:-}
    volumes:
      - ./config.yaml:/home/filebrowser/config.yaml:ro
      - ./data:/home/filebrowser/data      # accounts, share links, thumbnails
      - /path/to/your/files:/srv/data
```

`config.yaml`

```yaml
http:
  port: 8080
server:
  cacheDir: /home/filebrowser/data/cache
  sources:
    - path: /srv/data
      name: Data
      config:
        defaultEnabled: true
        useLogicalSize: true
auth:
  methods:
    password:
      enabled: true
      adminUsername: admin
frontend:
  name: Files
```

Then start it, with the password you want for `admin`:

```bash
mkdir data
FILES_PASSWORD='a long password' docker compose up -d
```

To update, run `docker compose pull && docker compose up -d`. Each change on `main` publishes a new image once every check
has passed. To go back, replace `latest` with the tag of an [earlier version](https://github.com/fchazal/filebrowser/pkgs/container/filebrowser),
such as `sha-1a2b3c4`.

The image is made for 64-bit Intel and AMD computers (amd64). On another one, replace the `image` line with
`build: https://github.com/fchazal/filebrowser.git#main` and add `--build`.

Open <http://localhost:8080>. The password is only needed the first time: without a database, the container refuses to
start rather than create an account with a known password. While `FILES_PASSWORD` is set, each start sets it again.

To reach Files from outside, put it behind a reverse proxy with HTTPS. Every other setting is described in the
[FileBrowser Quantum documentation](https://filebrowserquantum.com/), except for the interface.

> [!NOTE]
> With `readOnly: true` in the settings of a source, everything that changes files disappears from the interface.

To sign in without a password, open Files over HTTPS and add a passkey in **Settings > Account**. The password still works.

To install Files as an app, open it over HTTPS, then choose **Install the app** in the menu of your account. On an
iPhone, use **Add to Home Screen** in the share menu of Safari.

## WebDAV

The Finder, the Windows Explorer, a phone or a backup program can open the same files.

1. As an administrator, open **Settings > WebDAV** and turn it on.
2. Create a password for each device. It works until you delete it, or until the date you choose. It can be limited to
   reading, or to one folder.
3. In the program, give the address shown on that page, such as `https://files.example.com/dav/Data/`, any user name, and
   that password.

The password of the account is not accepted there, so a lost device never gives it away. What is set on this page wins
over `disableWebDAV` in `config.yaml`.

<img alt="The WebDAV page of the settings" src="docs/images/webdav.webp">

## Documents with OnlyOffice

Run the [OnlyOffice document server](https://hub.docker.com/r/onlyoffice/documentserver) next to Files with a
`JWT_SECRET`. Then, in Files, open **Settings > OnlyOffice**, choose **Connect**, and give its address and that secret.
**Test the connection** checks both before you save. The connection can be changed or removed on the same page, without
a restart.

<img alt="The OnlyOffice page of the settings" src="docs/images/onlyoffice.webp">

You can also set it in `config.yaml`. What is saved in the settings wins over this file.

```yaml
integrations:
  office:
    url: https://office.example.com        # as seen from your browser
    internalUrl: http://office             # as seen from Files
    secret: the-same-secret
```

OnlyOffice must also be able to reach Files, and it can run on another server. Files finds the right address by itself: it asks OnlyOffice to try `http.internalUrl` and `http.externalUrl` of `config.yaml`, then the address in your browser, and uses
the first one that works. **Test the connection** tells you when none does.
The document travels from Files to the server of OnlyOffice, not through your browser: if Files is only on a VPN such as
Tailscale, the server of OnlyOffice must be on it too. Some versions of OnlyOffice also need `ALLOW_PRIVATE_IP_ADDRESS=true` there.

Documents then open in their own tab, with your name, your photo and the same light or dark theme, and the **New** button offers a document, a spreadsheet and a presentation.

## How it works

| Folder | What it holds |
| --- | --- |
| [`backend/`](backend) | the server, in Go: files, accounts, links, search, previews, WebDAV |
| [`ui/`](ui) | the interface, in plain JavaScript and CSS, with no build step |
| [`tests/`](tests) | checks of the interface in a real browser: `docker build -t files . && sh tests/run.sh` |

Every option of `config.yaml` is listed in [`ui/config.generated.yaml`](ui/config.generated.yaml).

| What | Where |
| --- | --- |
| Your files | where they are, never renamed or moved to a private format |
| Trash, stars, folder colors | in a hidden folder, `.files/`, at the root of your files |
| Accounts, photos, settings, share links, thumbnails | in the `data` folder of the container |

**Good to know**

- The trash is never emptied automatically.
- A file deleted over Samba, WebDAV or SSH does not go through this trash.
- If a folder inside your files is another disk, list it in `DISKS`, at the top of
  [`ui/app.js`](ui/app.js): it then has its own trash, and deleting a film does not copy it.
- The interface is in English and designed for a computer first.

## Credits

Files exists thanks to [FileBrowser Quantum](https://github.com/gtsteffaniak/filebrowser) by Graham Steffaniak and its
contributors, itself a fork of [File Browser](https://github.com/filebrowser/filebrowser). The server comes from its
version 2.1.1, with changes; the interface is new. Files now follows its own path, independent from both projects and
from Google: please open issues here, not there.

Licensed under [Apache 2.0](LICENSE). Font: [Mulish](https://github.com/googlefonts/mulish), SIL Open Font License.
