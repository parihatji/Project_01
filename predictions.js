// predictions.js
// AI Predictions page: interactive forecast controls and map overlays

(function () {
  var leafletLoaded = typeof L !== "undefined";
  var map = null;
  var predictionLayer = null;
  var lastGeneratedAt = null;
  var predictionsUrl = '/data/predictions.json';

  document.addEventListener("DOMContentLoaded", function () {
    var link = document.getElementById('predictionsJsonUrl');
    if (link && link.getAttribute('href')) predictionsUrl = link.getAttribute('href');

    if (leafletLoaded) {
      initPredictionMap();
    }
    initForecastWindow();
    initRefreshButton();
    // start polling for updates
    startPredictionWatcher(10000);
  });

  function initPredictionMap() {
    var mapEl = document.getElementById("predictionMap");
    if (!mapEl) return;

    var center = [12.9352, 77.6245];
    map = L.map(mapEl).setView(center, 13.5);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    predictionLayer = L.layerGroup().addTo(map);

    // initial fetch
    fetchAndRenderPredictions();
  }

  function fetchAndRenderPredictions() {
    if (!predictionsUrl) return;
    fetch(predictionsUrl, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('Network response was not ok');
      return res.json();
    }).then(function (json) {
      if (!json) return;
      if (json.generated_at && json.generated_at === lastGeneratedAt) return;
      lastGeneratedAt = json.generated_at || lastGeneratedAt;
      renderPredictions(json);
      setPredStatus('Last updated: ' + (json.generated_at || new Date().toISOString()));
    }).catch(function (err) {
      console.warn('Failed to load predictions:', err.message || err);
      setPredStatus('Failed to update predictions');
    });
  }

  function renderPredictions(data) {
    if (!map || !predictionLayer) return;
    predictionLayer.clearLayers();
    var areas = Array.isArray(data.areas) ? data.areas : [];
    areas.forEach(function (a) {
      // color by severity_score
      var score = typeof a.severity_score === 'number' ? a.severity_score : 0;
      var color = '#22c55e';
      if (score >= 0.85) color = '#b91c1c';
      else if (score >= 0.6) color = '#ea580c';
      else if (score >= 0.3) color = '#eab308';

      var size = Math.max(120, Math.sqrt(a.reports_total || 1) * 60);
      var lat = a.lat || a.latitude || a.latlng || null;
      var lon = a.lon || a.lng || null;

      // if no coordinates, skip marker (could add centroid lookup later)
      if (!lat || !lon) {
        // Optionally create a sidebar entry instead
        return;
      }

      var c = L.circle([lat, lon], {
        radius: size,
        color: color,
        weight: 1,
        fillColor: color,
        fillOpacity: 0.35,
      }).bindPopup('<strong>' + a.area + '</strong><br>Reports: ' + a.reports_total + '<br>Avg/day: ' + a.reports_avg_per_day + '<br>Status: ' + a.dominant_status + '<br>Score: ' + Math.round((a.severity_score || 0) * 100) + '%');

      predictionLayer.addLayer(c);
    });
  }

  function startPredictionWatcher(intervalMs) {
    intervalMs = intervalMs || 10000;
    setInterval(fetchAndRenderPredictions, intervalMs);
  }

  function initForecastWindow() {
    var select = document.getElementById("forecastWindow");
    if (!select) return;

    select.setAttribute("title", "Select forecast horizon for AI predictions");

    select.addEventListener("change", function () {
      var value = select.value;
      var message;
      switch (value) {
        case "6h":
          message = "Focusing on very near-term overflow risks (next 6 hours).";
          break;
        case "12h":
          message = "Showing hotspots for the next 12 hours.";
          break;
        case "24h":
          message = "Default 24-hour overflow forecast window.";
          break;
        case "48h":
          message = "Extended 48-hour forecast – confidence gradually decreases.";
          break;
        case "7d":
          message = "7-day planning view – best used for route design and staffing.";
          break;
        default:
          message = "Forecast window updated.";
      }
      // keep the original lightweight behavior while real backend hooks are added
      setPredStatus(message);
    });
  }

  function initRefreshButton() {
    var btn = document.getElementById("refreshPredictions");
    if (!btn) return;

    btn.setAttribute("title", "Refresh AI predictions");

    btn.addEventListener("click", function () {
      btn.disabled = true;
      var originalIcon = btn.innerHTML;
      btn.innerHTML = '<i class="fas fa-circle-notch fa-spin" aria-hidden="true"></i>';
      fetchAndRenderPredictions();
      setTimeout(function () {
        btn.disabled = false;
        btn.innerHTML = originalIcon;
      }, 1200);
    });
  }

  function setPredStatus(text) {
    var el = document.getElementById('predStatus');
    if (!el) return;
    el.innerText = text;
  }
})();
