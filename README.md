<div align="center">

<img width="96" alt="" src="docs/images/logo.svg">

# Files

**Your own drive, on your own server.**

An interface close to Google Drive for [FileBrowser Quantum](https://github.com/gtsteffaniak/filebrowser).
It shows the folders you already have, exactly as they are on the disk.

[![License](https://img.shields.io/badge/license-Apache_2.0-0b5fc4)](LICENSE)
[![Engine](https://img.shields.io/badge/engine-FileBrowser_Quantum_2.1.1-2fa35c)](https://github.com/gtsteffaniak/filebrowser/releases/tag/v2.1.1-stable)

[Features](#features) · [Get started](#get-started) · [OnlyOffice](#documents-with-onlyoffice) · [How it works](#how-it-works)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.webp">
  <img alt="A folder in Files: previews in the middle, the folder tree on the left, details on the right" src="docs/images/files.webp">
</picture>

</div>

## Features

- **Browse:** grid or list, folder tree, filters by type and date, details panel, light and dark.
- **Preview:** photos, videos, music, PDF, text, and the first page of office documents.
- **Organize:** drag and drop, also in the tree, multiple selection, stars, folder colors, undo.
- **Upload:** files or whole folders, in pieces, so that a large file survives a slow line.
- **Never lose a file by accident:** a trash you can restore from, and no silent overwrite when two names collide.
- **Share:** a link, with an end date, that you can stop at any time.
- **Edit:** Word, Excel and PowerPoint files in the browser, with OnlyOffice.
- **Your account:** name, user name, password, photo, and two-step verification.
- **Administration:** users, groups, folder access, limits, shared links, activity, and the OnlyOffice connection.
- **Stay in sync with the disk:** a file added over Samba or SSH appears by itself within seconds.

<table>
  <tr>
    <td width="50%"><img alt="Photo gallery in dark mode" src="docs/images/gallery-dark.webp"><p align="center"><b>Photos</b>, here in dark mode</p></td>
    <td width="50%"><img alt="A photo opened full screen" src="docs/images/viewer.webp"><p align="center"><b>Viewer</b>, with the arrow keys</p></td>
  </tr>
  <tr>
    <td><img alt="A Word document opened in OnlyOffice" src="docs/images/office.webp"><p align="center"><b>Documents</b>, edited in OnlyOffice</p></td>
    <td><img alt="The share window with its link and end date" src="docs/images/share.webp"><p align="center"><b>Share links</b>, with an end date</p></td>
  </tr>
  <tr>
    <td><img alt="Choosing the color of a folder" src="docs/images/colors.webp"><p align="center"><b>Folder colors</b></p></td>
    <td><img alt="The list view in dark mode" src="docs/images/list-dark.webp"><p align="center"><b>List view</b></p></td>
  </tr>
  <tr>
    <td><img alt="The account page, with the photo, name, user name and password" src="docs/images/account.webp"><p align="center"><b>Account</b></p></td>
    <td><img alt="The list of users and the rights of new accounts" src="docs/images/users.webp"><p align="center"><b>Users</b></p></td>
  </tr>
</table>

## Get started

You need Docker. Put these two files in an empty folder.

`compose.yaml`

```yaml
services:
  files:
    build: https://github.com/fchazal/filebrowser.git#main:drive
    image: files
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
FILES_PASSWORD='a long password' docker compose up -d --build
```

The first build takes a few minutes, because the engine is compiled on your server.

Open <http://localhost:8080>. The password is only needed the first time: without a database, the container refuses to
start rather than create an account with a known password. While `FILES_PASSWORD` is set, each start sets it again.

To reach Files from outside, put it behind a reverse proxy with HTTPS. Every other setting is described in the
[FileBrowser Quantum documentation](https://filebrowserquantum.com/).

> [!NOTE]
> With `readOnly: true` in the settings of a source, everything that changes files disappears from the interface.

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

In `config.yaml`, under `http`, also set `internalUrl` to the address of Files as seen from OnlyOffice, for example `http://files:8080`.
If both are on a private network, OnlyOffice needs `ALLOW_PRIVATE_IP_ADDRESS=true`.
Documents then open in their own tab, and the **New** button offers a document, a spreadsheet and a presentation.

## How it works

Everything we add is in [`drive/`](drive). The interface is plain JavaScript and CSS, with no build step. The engine is
FileBrowser Quantum with a few functions added, in two files: renaming a user, the photo and displayed name, and the
OnlyOffice connection. It is compiled from the source of the official version when the image is built.

| What | Where |
| --- | --- |
| Your files | where they are, never renamed or moved to a private format |
| Trash, stars, folder colors | in a hidden folder, `.files/`, at the root of your files |
| Accounts, photos, settings, share links, thumbnails | in the `data` folder of the container |

Tools, passkeys, preview settings and the pages behind share links keep the original interface. To open it anywhere else, use
**Original interface** in the account menu.

**Good to know**

- The trash is never emptied automatically.
- A file deleted over Samba, WebDAV or SSH does not go through this trash.
- If a folder inside your files is another disk, list it in `DISKS`, at the top of
  [`drive/ui/app.js`](drive/ui/app.js): it then has its own trash, and deleting a film does not copy it.
- The interface is in English and designed for a computer first.

To follow a new version of the engine, see [`drive/README.md`](drive/README.md).

## Credits

Files exists thanks to [FileBrowser Quantum](https://github.com/gtsteffaniak/filebrowser) by Graham Steffaniak and its
contributors, itself a fork of [File Browser](https://github.com/filebrowser/filebrowser). This fork is independent from
both, and from Google. If you find a problem in the engine, please report it upstream; for the interface, open an issue
here.

Licensed under [Apache 2.0](LICENSE). Font: [Mulish](https://github.com/googlefonts/mulish), SIL Open Font License.
