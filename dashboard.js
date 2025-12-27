// dashboard.js
// Initializes the live map dashboard view with mock real-time data

(function () {
  var leafletLoaded = typeof L !== "undefined";

  document.addEventListener("DOMContentLoaded", function () {
    initSessionBadge();
    // require login: if no token/session, go to login page
    enforceLogin();

    if (leafletLoaded) {
      initDashboardMap();
    }

    bindQuickActions();
    bindPriorityButtons();
    initRealtime();
  });

  function initSessionBadge() {
    // Read lightweight session info and optionally personalise later
    try {
      var raw = window.localStorage.getItem("swm_session");
      if (!raw) return;
      var session = JSON.parse(raw);
      if (!session || !session.email) return;

      var profile = document.querySelector(".user-profile");
      if (profile) {
        profile.setAttribute("title", session.email + " (" + session.userType + ")");
      }
    } catch (err) {
      console.warn("Unable to read session", err);
    }
  }

  function initDashboardMap() {
    var mapEl = document.getElementById("map");
    if (!mapEl) return;

    var center = [12.9352, 77.6245]; // Approx Koramangala
    var map = L.map(mapEl).setView(center, 14);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    // Demo data groups
    var groups = {
      complaints: L.layerGroup().addTo(map),
      predictions: L.layerGroup().addTo(map),
      trucks: L.layerGroup().addTo(map),
      bins: L.layerGroup().addTo(map),
    };

    var complaintData = [
      { lat: 12.9352, lng: 77.6155, label: "Overflowing bin - Ejipura Main Junction" },
      { lat: 12.933, lng: 77.622, label: "Illegal dumping - 5th Block" },
      { lat: 12.938, lng: 77.629, label: "Missed collection - 7th Block" },
    ];

    complaintData.forEach(function (c) {
      L.circleMarker([c.lat, c.lng], {
        radius: 8,
        color: "#ea580c",
        weight: 2,
        fillColor: "#fdba74",
        fillOpacity: 0.9,
      })
        .bindPopup("<strong>Complaint</strong><br>" + c.label)
        .addTo(groups.complaints);
    });

    var predictionData = [
      { lat: 12.9325, lng: 77.619, risk: "High" },
      { lat: 12.939, lng: 77.6215, risk: "Medium" },
      { lat: 12.9365, lng: 77.6285, risk: "Critical" },
    ];

    predictionData.forEach(function (p) {
      var color = p.risk === "Critical" ? "#be123c" : p.risk === "High" ? "#f97316" : "#eab308";
      L.circleMarker([p.lat, p.lng], {
        radius: 10,
        color: color,
        weight: 2,
        fillColor: color,
        fillOpacity: 0.4,
      })
        .bindPopup("<strong>AI " + p.risk + " risk</strong><br>Predicted overflow hotspot")
        .addTo(groups.predictions);
    });

    var trucks = [
      { lat: 12.9335, lng: 77.617, label: "Truck #KOR-12" },
      { lat: 12.9372, lng: 77.6235, label: "Truck #KOR-08" },
    ];

    trucks.forEach(function (t) {
      L.circleMarker([t.lat, t.lng], {
        radius: 7,
        color: "#2563eb",
        weight: 2,
        fillColor: "#60a5fa",
        fillOpacity: 0.9,
      })
        .bindPopup("<strong>Collection Truck</strong><br>" + t.label)
        .addTo(groups.trucks);
    });

    var bins = [
      { lat: 12.934, lng: 77.6205 },
      { lat: 12.9378, lng: 77.626 },
      { lat: 12.9338, lng: 77.6298 },
    ];

    bins.forEach(function (b) {
      L.circleMarker([b.lat, b.lng], {
        radius: 5,
        color: "#15803d",
        weight: 1.5,
        fillColor: "#4ade80",
        fillOpacity: 0.9,
      })
        .bindPopup("Smart bin – capacity & fill level would show here")
        .addTo(groups.bins);
    });

    // Filter buttons toggle groups
    var filterButtons = document.querySelectorAll(".filter-btn");
    filterButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-filter");
        if (!groups[key]) return;

        var isActive = btn.classList.contains("active");
        if (isActive) {
          btn.classList.remove("active");
          map.removeLayer(groups[key]);
        } else {
          btn.classList.add("active");
          map.addLayer(groups[key]);
        }
      });
    });
  }

  function bindQuickActions() {
    document.querySelectorAll(".quick-actions .action-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var label = btn.textContent.trim();
        alert(label + " – this would trigger a backend workflow in a full system.");
      });
    });
  }

  function bindPriorityButtons() {
    document.querySelectorAll(".priority-item .btn-small").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var parent = btn.closest(".priority-item");
        if (!parent) return;
        var location = parent.querySelector(".priority-location");
        var text = location ? location.textContent : "Selected item";
        alert(text + " – detailed view not implemented in this prototype.");
      });
    });
  }

  // Enforce login: redirect to login page if no auth token or session
  function enforceLogin() {
    try {
      var token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
      var session = localStorage.getItem('swm_session') || sessionStorage.getItem('swm_session');
      if (!token && !session) {
        // open login page (index.html) which contains the login UI
        window.location.href = '/index.html';
      }
    } catch (e) {
      console.warn('Auth check failed', e);
    }
  }

  // Profile modal logic
  function initProfileUI() {
    var editBtn = document.getElementById('editProfileBtn');
    var modal = document.getElementById('profileModal');
    var closeBtn = document.getElementById('closeProfileModal');
    var cancelBtn = document.getElementById('cancelProfile');
    var form = document.getElementById('profileForm');
    var nameEl = document.getElementById('profileName');
    var emailEl = document.getElementById('profileEmail');

    function loadProfile() {
      var raw = localStorage.getItem('swm_profile') || localStorage.getItem('swm_session') || sessionStorage.getItem('swm_profile') || sessionStorage.getItem('swm_session');
      if (!raw) return;
      try {
        var p = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (nameEl && p.name) nameEl.textContent = p.name;
        if (emailEl && p.email) emailEl.textContent = p.email;
        // populate modal fields
        if (form) {
          form.querySelector('#pfName').value = p.name || '';
          form.querySelector('#pfEmail').value = p.email || '';
          form.querySelector('#pfPhone').value = p.phone || '';
          form.querySelector('#pfType').value = p.userType || p.userType || 'citizen';
        }
      } catch (err) { console.warn('Invalid profile', err); }
    }

    function openModal() { if (!modal) return; modal.style.display = 'flex'; }
    function closeModal() { if (!modal) return; modal.style.display = 'none'; }

    if (editBtn) editBtn.addEventListener('click', function () { loadProfile(); openModal(); });
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var p = {
          name: form.querySelector('#pfName').value.trim(),
          email: form.querySelector('#pfEmail').value.trim(),
          phone: form.querySelector('#pfPhone').value.trim(),
          userType: form.querySelector('#pfType').value
        };
        try { localStorage.setItem('swm_profile', JSON.stringify(p)); } catch (err) { console.warn('Could not save profile', err); }
        loadProfile();
        closeModal();
        // optional: show a quick inline message
      });
    }

    // initial load
    loadProfile();
  }

  // initialize profile UI
  initProfileUI();

  // Realtime: socket.io client with SSE fallback
  function initRealtime() {
    var logEl = document.getElementById('realtimeLog');
    if (!logEl) return;

    function append(msg, cls) {
      var empty = logEl.querySelector('.realtime-empty');
      if (empty) empty.remove();
      var node = document.createElement('div');
      node.className = 'realtime-item' + (cls ? ' ' + cls : '');
      var time = new Date().toLocaleTimeString();
      node.innerHTML = '<div class="ri-time">' + time + '</div><div class="ri-msg">' + msg + '</div>';
      logEl.insertBefore(node, logEl.firstChild);
      // keep log short
      while (logEl.children.length > 50) logEl.removeChild(logEl.lastChild);
    }

    function handleEvent(evName, data) {
      var pretty = typeof data === 'string' ? data : JSON.stringify(data);
      append('<strong>' + evName + '</strong>: ' + pretty);
    }

    // Try socket.io first
    try {
      if (typeof io !== 'undefined') {
        var socket = io();
        socket.on('connect', function () { append('socket connected: ' + socket.id, 'connected'); });
        socket.on('disconnect', function () { append('socket disconnected', 'disconnected'); });
        socket.on('user:registered', function (d) { handleEvent('user:registered', d); });
        socket.on('user:login', function (d) { handleEvent('user:login', d); });
        socket.on('server:push', function (d) { handleEvent('server:push', d); });
        return;
      }
    } catch (e) { console.warn('socket.io client init failed', e); }

    // Fallback to SSE
    if (typeof EventSource !== 'undefined') {
      try {
        var es = new EventSource('/api/stream');
        es.onopen = function () { append('SSE connected', 'connected'); };
        es.onerror = function () { append('SSE error', 'disconnected'); };
        es.addEventListener('user:registered', function (e) { handleEvent('user:registered', JSON.parse(e.data)); });
        es.addEventListener('user:login', function (e) { handleEvent('user:login', JSON.parse(e.data)); });
        es.addEventListener('server:push', function (e) { handleEvent('server:push', JSON.parse(e.data)); });
        // generic messages
        es.onmessage = function (e) { handleEvent('message', e.data); };
      } catch (err) { console.warn('SSE init failed', err); }
    } else {
      append('Realtime not supported by this browser', 'warning');
    }
  }
})();
