# FileBrowser Quantum with the "Files" interface. The engine is the original one, unchanged.
# Build:  docker build -t fc-files drive/
FROM gtstef/filebrowser:2.1.1-stable
COPY --chown=filebrowser:1000 . /tmp/drive/
RUN sh /tmp/drive/install.sh internal/web/dist && cp /tmp/drive/start.sh . && rm -rf /tmp/drive
HEALTHCHECK --interval=60s --timeout=3s --start-period=15s CMD curl -fs http://localhost:8080/health || exit 1
ENTRYPOINT ["sh", "./start.sh"]
