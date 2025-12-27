// shared-nav.js
// Simple client-side navigation between dashboard pages

(function () {
  document.addEventListener("DOMContentLoaded", function () {
    // auth guard: redirect to login if not authenticated
    try {
      var token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
      var session = localStorage.getItem('swm_session') || sessionStorage.getItem('swm_session');
      if (!token && !session) {
        // If we're already on index.html, let it handle the login UI. Otherwise redirect.
        if (!window.location.pathname.endsWith('/index.html') && window.location.pathname !== '/' ) {
          window.location.href = '/index.html';
          return;
        }
      }
    } catch (e) { console.warn('Auth guard error', e); }
    var tabButtons = document.querySelectorAll(".main-nav .nav-tab");
    if (!tabButtons.length) return;

    var pageMap = {
      dashboard: "dashboard.html",
      reporter: "reporter.html",
      predictions: "predictions.html",
      chatbot: "chatbot.html",
    };

    tabButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var pageKey = btn.getAttribute("data-page");
        var target = pageMap[pageKey];
        if (target) {
          window.location.href = target;
        }
      });
    });
  });
})();
