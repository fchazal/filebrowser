# Files: the server (backend/, Go) and the interface (ui/, no build step).  docker build -t files .
FROM golang:1.27-alpine AS build
ARG VERSION=v2.1.1-files COMMIT=
# "mupdf" draws the first page of PDF, office and text files, and needs a C compiler.
RUN apk add --no-cache gcc musl-dev
WORKDIR /src/backend
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ ./
RUN go run ./scripts/setup-gofitz-cgo
RUN CGO_ENABLED=1 go build -trimpath -tags mupdf,musl -ldflags="-w -s \
  -X github.com/gtsteffaniak/filebrowser/backend/internal/version.Version=$VERSION \
  -X github.com/gtsteffaniak/filebrowser/backend/internal/version.CommitSHA=$COMMIT" -o /filebrowser .
COPY ui/ /src/ui/
RUN sh /src/ui/build.sh /dist

# Reads video files, for their previews and subtitles.
FROM gtstef/ffmpeg:9.1 AS ffmpeg

FROM alpine:3.25
RUN apk add --no-cache ca-certificates mailcap tzdata curl
RUN adduser -D -u 1000 -h /home/filebrowser -s /bin/true filebrowser
COPY --from=ffmpeg /ffmpeg /ffprobe /usr/local/bin/
USER filebrowser
WORKDIR /home/filebrowser
ENV FILEBROWSER_FFMPEG_PATH=/usr/local/bin/ \
    FILEBROWSER_DATABASE_PATH=/home/filebrowser/data/database.sqlite \
    FILEBROWSER_CONFIG=/home/filebrowser/data/config.yaml
COPY --from=build --chown=filebrowser /filebrowser ./filebrowser
COPY --from=build --chown=filebrowser /dist ./internal/web/dist
COPY --chown=filebrowser start.sh ./
COPY --chown=filebrowser config.yaml ./data/config.yaml
EXPOSE 8080
HEALTHCHECK --interval=60s --timeout=3s --start-period=15s CMD curl -fs http://localhost:8080/health || exit 1
ENTRYPOINT ["sh", "./start.sh"]
