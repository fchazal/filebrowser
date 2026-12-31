    // Theme and accent color, before anything is painted.
    (function () {
      var root = document.documentElement, conf = JSON.parse(document.getElementById("app-config").textContent);
      function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
      function hex(c) { return "#" + c.map(function (x) { return Math.round(x).toString(16).padStart(2, "0"); }).join(""); }
      function mix(a, b, n) { var x = rgb(a), y = rgb(b); return hex(x.map(function (v, i) { return v + (y[i] - v) * n; })); }
      function light(h) { var c = rgb(h).map(function (v) { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
      function contrast(a, b) { var x = light(a), y = light(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
      // Any color is accepted: it is darkened or lightened until text on it, or in it, can be read.
      function until(c, against, wanted, toward) { for (var i = 0; i < 40 && contrast(c, against) < wanted; i++) c = mix(c, toward, .06); return c; }
      window.filesAccent = function (c) {
        if (!/^#[0-9a-f]{6}$/.test(c || "")) return {};
        var day = until(c, "#ffffff", 4.6, "#000000"), night = until(c, "#1d2025", 7, "#ffffff"), sel = mix(c, "#ffffff", .76), dark = mix(day, "#14161a", .42);
        var ld = function (a, b) { return "light-dark(" + a + "," + b + ")"; };
        return { "--accent": ld(day, night), "--onaccent": ld("#ffffff", mix(night, "#000000", .78)), "--sel": ld(sel, dark), "--selink": ld(until(mix(day, "#000000", .5), sel, 7, "#000000"), until(mix(night, "#ffffff", .6), dark, 7, "#ffffff")),
          "--bg": ld(mix(c, "#ffffff", .962), "#14161a"), "--tile": ld(mix(c, "#ffffff", .93), "#262a31"), "--hover": ld(mix(c, "#ffffff", .915), "#292d34"), "--field": ld(mix(c, "#ffffff", .895), "#292d34"), "--logo1": day, "--logo2": mix(c, "#ffffff", .42) };
      };
      window.filesLook = function (site) {
        ["--accent", "--onaccent", "--sel", "--selink", "--bg", "--tile", "--hover", "--field", "--logo1", "--logo2"].forEach(function (k) { root.style.removeProperty(k); });
        var v = window.filesAccent(site.accent), k, theme = ""; for (k in v) root.style.setProperty(k, v[k]);
        try { theme = JSON.parse(localStorage.getItem("files-prefs") || "{}").theme || ""; } catch (e) { /* private window */ }
        theme = theme || site.theme; if (theme === "light" || theme === "dark") root.dataset.theme = theme; else delete root.dataset.theme;
      };
      window.filesLook(conf.site || {});
      // Kept for the "Install" button: the browser says it only once, early.
      addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); window.filesInstall = e; });
    })();
