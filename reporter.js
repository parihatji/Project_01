// reporter.js
// Citizen Reporter interactions: map selection, photo previews, and report submission

(function () {
  var leafletLoaded = typeof L !== "undefined";

  document.addEventListener("DOMContentLoaded", function () {
    if (leafletLoaded) {
      initReporterMap();
    }
    initDescriptionCounter();
    initPhotoUpload();
    initReporterForm();
  });

  var selectedLatLng = null;

  function initReporterMap() {
    var mapEl = document.getElementById("reporterMap");
    if (!mapEl) return;

    var center = [12.9352, 77.6245];
    var map = L.map(mapEl).setView(center, 14);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    var marker = null;

    function setMarker(latlng) {
      selectedLatLng = latlng;
      if (marker) {
        marker.setLatLng(latlng);
      } else {
        marker = L.marker(latlng, {
          draggable: true,
        }).addTo(map);

        marker.on("dragend", function (e) {
          selectedLatLng = e.target.getLatLng();
          updateAddressHint();
        });
      }
      updateAddressHint();
    }

    map.on("click", function (e) {
      setMarker(e.latlng);
    });

    var useCurrentLocationBtn = document.getElementById("useCurrentLocation");
    if (useCurrentLocationBtn && "geolocation" in navigator) {
      useCurrentLocationBtn.addEventListener("click", function () {
        navigator.geolocation.getCurrentPosition(
          function (pos) {
            var coords = [pos.coords.latitude, pos.coords.longitude];
            map.setView(coords, 16);
            setMarker({ lat: coords[0], lng: coords[1] });
          },
          function () {
            alert("Could not access your location. Please click on the map instead.");
          }
        );
      });
    }

    function updateAddressHint() {
      var input = document.getElementById("reportAddress");
      if (!input || !selectedLatLng) return;
      // In a real system, call reverse geocoding. Here we just hint coordinates.
      input.placeholder =
        "Approximate location selected: " +
        selectedLatLng.lat.toFixed(4) +", " +
        selectedLatLng.lng.toFixed(4);
    }
  }

  function initDescriptionCounter() {
    var textarea = document.getElementById("issueDescription");
    var counter = document.querySelector(".char-count");
    if (!textarea || !counter) return;

    textarea.addEventListener("input", function () {
      var max = 500;
      var len = textarea.value.length;
      if (len > max) {
        textarea.value = textarea.value.slice(0, max);
        len = max;
      }
      counter.textContent = len + " / " + max;
    });
  }

  function initPhotoUpload() {
    var input = document.getElementById("photoUpload");
    var preview = document.getElementById("photoPreview");
    if (!input || !preview) return;

    input.addEventListener("change", function () {
      preview.innerHTML = "";
      var files = Array.prototype.slice.call(input.files || []);
      files.slice(0, 5).forEach(function (file) {
        if (!file.type.startsWith("image/")) return;
        var reader = new FileReader();
        reader.onload = function (e) {
          var img = document.createElement("img");
          img.src = e.target.result;
          img.alt = "Uploaded evidence";
          preview.appendChild(img);
        };
        reader.readAsDataURL(file);
      });
    });
  }

  function initReporterForm() {
    var form = document.getElementById("reportForm");
    var success = document.getElementById("successMessage");
    var reportIdSpan = document.getElementById("reportId");
    var resetBtn = document.getElementById("resetForm");
    var submitAnotherBtn = document.getElementById("submitAnother");

    if (resetBtn && form) {
      resetBtn.addEventListener("click", function () {
        form.reset();
        var preview = document.getElementById("photoPreview");
        if (preview) preview.innerHTML = "";
        var counter = document.querySelector(".char-count");
        if (counter) counter.textContent = "0 / 500";
      });
    }

    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();

        // Serialize a minimal payload; in a real app this goes to backend/AI pipeline
        var payload = {
          address: document.getElementById("reportAddress").value,
          ward: document.getElementById("reportWard").value,
          landmark: document.getElementById("reportLandmark").value,
          issueType: document.getElementById("issueType").value,
          description: document.getElementById("issueDescription").value,
          urgency:
            (form.querySelector('input[name="urgency"]:checked') || {}).value || "medium",
          name: document.getElementById("reportName").value,
          phone: document.getElementById("reportPhone").value,
          email: document.getElementById("reportEmail").value,
          notify: document.getElementById("notifyUpdates").checked,
          latLng: selectedLatLng,
          createdAt: new Date().toISOString(),
        };

        console.log("[Citizen Report] Payload to AI analytics", payload);

        var reportId = "KOR-" + Math.floor(100000 + Math.random() * 900000);
        if (reportIdSpan) reportIdSpan.textContent = reportId;

        form.style.display = "none";
        if (success) success.style.display = "block";
      });
    }

    if (submitAnotherBtn && form && success) {
      submitAnotherBtn.addEventListener("click", function () {
        success.style.display = "none";
        form.reset();
        form.style.display = "block";
        var preview = document.getElementById("photoPreview");
        if (preview) preview.innerHTML = "";
        var counter = document.querySelector(".char-count");
        if (counter) counter.textContent = "0 / 500";
      });
    }
  }
})();
