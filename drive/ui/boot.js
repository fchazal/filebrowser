    // Chooses the interface before anything is loaded.
    (function () {
      var base = JSON.parse(document.getElementById("app-config").textContent).baseURL || "/";
      var path = "/" + location.pathname.slice(base.length), store = null;
      try { store = sessionStorage; } catch (e) { /* private window */ }
      if (/[?&]classic\b/.test(location.search)) { if (store) store.setItem("classic", "1"); }
      else if (path === "/" && store) store.removeItem("classic");
      var classic = (store && store.getItem("classic")) || /[?&]classic\b/.test(location.search);
      var mine = /^\/($|files(\/|$)|login$|home$|recent$|starred$|shared$|trash$|search$|settings(\/|$)|edit\/)/.test(path) && !classic;
      document.head.appendChild(document.importNode(document.getElementById(mine ? "t-files" : "t-classic").content, true));
      if (mine) {
        document.documentElement.className = "";
        try { var theme = JSON.parse(localStorage.getItem("files-prefs") || "{}").theme; if (theme) document.documentElement.dataset.theme = theme; } catch (e) { /* first visit */ }
      }
      else if (!/^\/(public|share)\//.test(path)) document.addEventListener("DOMContentLoaded", function () {
        var a = document.createElement("a"); a.href = base; a.textContent = "Back to Files";
        a.style.cssText = "position:fixed;right:18px;bottom:18px;z-index:99999;background:#0b5fc4;color:#fff;padding:10px 18px;border-radius:20px;font:600 14px system-ui;text-decoration:none";
        document.body.appendChild(a);
      });
    })();
