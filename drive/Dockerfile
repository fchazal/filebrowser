# FileBrowser Quantum with the "Files" interface.
# The engine is the original one, plus the few functions of engine/ (see README.md), compiled here from the source of
# the same version. Build:  docker build -t fc-files drive/
FROM golang:1.27-alpine AS engine
# Commit of v2.1.1-stable: change it together with the version of the image below.
ARG COMMIT=3c48cfa5391a9fdd42af29730b990fb7a1592c95 VERSION=v2.1.1-stable
WORKDIR /src
ADD https://codeload.github.com/gtsteffaniak/filebrowser/tar.gz/$COMMIT /src.tgz
RUN tar xzf /src.tgz --strip-components=1 filebrowser-$COMMIT/backend
COPY engine/ /engine/
RUN sh /engine/apply.sh backend
# Same options as the original image: "mupdf" draws the first page of PDF, office and text files, and needs a C compiler.
RUN apk add --no-cache gcc musl-dev
RUN cd backend && go mod download && go run ./scripts/setup-gofitz-cgo
RUN cd backend && CGO_ENABLED=1 go build -trimpath -tags analytics,mupdf,musl -ldflags="-w -s \
  -X github.com/gtsteffaniak/filebrowser/backend/internal/version.Version=$VERSION \
  -X github.com/gtsteffaniak/filebrowser/backend/internal/version.CommitSHA=$COMMIT" -o /filebrowser .

FROM gtstef/filebrowser:2.1.1-stable
COPY --from=engine --chown=filebrowser:1000 /filebrowser ./filebrowser
COPY --chown=filebrowser:1000 . /tmp/drive/
RUN sh /tmp/drive/install.sh internal/web/dist && cp /tmp/drive/start.sh . && rm -rf /tmp/drive
HEALTHCHECK --interval=60s --timeout=3s --start-period=15s CMD curl -fs http://localhost:8080/health || exit 1
ENTRYPOINT ["sh", "./start.sh"]
