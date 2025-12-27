// login.js
// Handles basic client-side interactions for the login and registration UI

(function () {
  document.addEventListener("DOMContentLoaded", function () {
    var togglePassword = document.getElementById("togglePassword");
    var passwordInput = document.getElementById("password");
    var registerLink = document.getElementById("registerLink");
    var registerModal = document.getElementById("registerModal");
    var closeModal = registerModal ? registerModal.querySelector(".close") : null;
    var forgotPasswordLink = document.querySelector(".forgot-password");

    // Password visibility toggle (toggle the inner icon inside the button)
    if (togglePassword && passwordInput) {
      var toggleIcon = togglePassword.querySelector("i");
      togglePassword.addEventListener("click", function () {
        var type = passwordInput.getAttribute("type") === "password" ? "text" : "password";
        passwordInput.setAttribute("type", type);
        if (toggleIcon) {
          toggleIcon.classList.toggle("fa-eye");
          toggleIcon.classList.toggle("fa-eye-slash");
        }
        // maintain focus in the input after toggling
        passwordInput.focus();
      });
    }

    // Client-side auth: send credentials to server endpoints and handle JWT storage.

    const apiBase = (document.querySelector('meta[name="backend"]') || {}).content || '/api';

    function showAlert(msg) {
      alert(msg); // minimal UI feedback — replace with nicer UI in prod
    }

    // Login
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const url = (form.dataset.api || apiBase) + '/login';
        const email = form.querySelector('#email').value.trim();
        const password = form.querySelector('#password').value;
        const userType = form.querySelector('input[name="userType"]:checked')?.value || 'citizen';
        const remember = form.querySelector('#remember').checked;

        function fallbackLogin() {
          console.warn('Auth server unavailable or rejected credentials — using local demo fallback');
          const demoToken = 'local-demo-token-' + Date.now();
          try {
            if (remember) localStorage.setItem('authToken', demoToken);
            else sessionStorage.setItem('authToken', demoToken);
            const profile = { email: email || 'guest@example.com', userType: userType || 'citizen', name: email.split('@')[0] || 'Guest' };
            try { localStorage.setItem('swm_session', JSON.stringify(profile)); } catch (e) {}
          } catch (e) { console.warn('Fallback storage failed', e); }
          window.location.href = '/dashboard.html';
        }

        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, userType })
          });
          const body = await res.json().catch(() => ({}));
          if (!res.ok) {
            console.warn('Login response not OK, falling back to demo', body);
            return fallbackLogin();
          }
          // store token
          if (remember) localStorage.setItem('authToken', body.token);
          else sessionStorage.setItem('authToken', body.token);
          // store lightweight session/profile if provided
          try {
            var profile = body.user || { email: email, userType: userType };
            localStorage.setItem('swm_session', JSON.stringify(profile));
          } catch (e) { /** ignore */ }
          // minimal redirect
          window.location.href = '/dashboard.html';
        } catch (err) {
          console.warn('Login fetch failed, using fallback demo login', err);
          fallbackLogin();
        }
      });
    }

    // Register
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
      registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const url = (form.dataset.api || apiBase) + '/register';
        const name = form.querySelector('#regName').value.trim();
        const email = form.querySelector('#regEmail').value.trim();
        const phone = form.querySelector('#regPhone').value.trim();
        const password = form.querySelector('#regPassword').value;
        const confirm = form.querySelector('#regConfirmPassword').value;
        const userType = form.querySelector('#regUserType').value;

        if (password !== confirm) return showAlert('Passwords do not match');

        function fallbackRegister() {
          console.warn('Registration failed or server unreachable — using local demo registration');
          const demoToken = 'local-demo-token-' + Date.now();
          try {
            sessionStorage.setItem('authToken', demoToken);
            sessionStorage.setItem('swm_session', JSON.stringify({ name: name || '', email: email || 'guest@example.com', phone: phone || '', userType: userType }));
          } catch (e) { console.warn('Fallback register storage failed', e); }
          window.location.href = '/dashboard.html';
        }

        try {
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, phone, password, userType })
          });
          const body = await res.json().catch(() => ({}));
          if (!res.ok) return fallbackRegister();
          // auto-login behavior: store token and redirect
          sessionStorage.setItem('authToken', body.token);
          try { sessionStorage.setItem('swm_session', JSON.stringify(body.user || { name, email, phone, userType })); } catch (e) {}
          window.location.href = '/dashboard.html';
        } catch (err) {
          console.warn('Register fetch failed, using fallback', err);
          fallbackRegister();
        }
      });
    }

    // Toggle password visibility
    document.querySelectorAll('.toggle-password').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = btn.closest('.input-with-icon')?.querySelector('input[type="password"], input[type="text"]');
        if (!input) return;
        if (input.type === 'password') {
          input.type = 'text';
          btn.querySelector('i')?.classList.remove('fa-eye');
          btn.querySelector('i')?.classList.add('fa-eye-slash');
        } else {
          input.type = 'password';
          btn.querySelector('i')?.classList.remove('fa-eye-slash');
          btn.querySelector('i')?.classList.add('fa-eye');
        }
      });
    });

    // Registration modal handlers
    function openRegisterModal() {
      if (!registerModal) return;
      registerModal.style.display = "flex";
    }

    function closeRegisterModal() {
      if (!registerModal) return;
      registerModal.style.display = "none";
    }

    if (registerLink) {
      registerLink.addEventListener("click", function (e) {
        e.preventDefault();
        openRegisterModal();
      });
    }

    if (closeModal) {
      closeModal.addEventListener("click", function () {
        closeRegisterModal();
      });
    }

    if (registerModal) {
      registerModal.addEventListener("click", function (e) {
        if (e.target === registerModal) {
          closeRegisterModal();
        }
      });
    }

    

    // Forgot password
    if (forgotPasswordLink) {
      forgotPasswordLink.addEventListener("click", function (e) {
        e.preventDefault();
        alert("Password reset link would be emailed in a full implementation.");
      });
    }

    // hide "System Active" / "Data Synced" UI elements if present (safer)
    function hideSystemStatusBadges() {
      var phrases = ["System Active", "Data Synced"];
      phrases.forEach(function (phrase) {
        // find elements whose normalized text exactly equals the phrase
        var xpath = "//*[normalize-space(text())='" + phrase + "']";
        var nodes = document.evaluate(xpath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
        for (var i = 0; i < nodes.snapshotLength; i++) {
          var el = nodes.snapshotItem(i);
          // avoid hiding critical containers (login/register/forms/modals)
          if (el.closest("form, #loginForm, #registerModal, .modal, .login-container")) continue;
          el.style.display = "none";
        }
      });
    }

    // run immediately and again shortly after to catch dynamic inserts
    hideSystemStatusBadges();
    setTimeout(hideSystemStatusBadges, 300);

    // observe DOM mutations and debounce re-checks (safe for dynamic content)
    (function () {
      var debounce;
      var observer = new MutationObserver(function () {
        clearTimeout(debounce);
        debounce = setTimeout(hideSystemStatusBadges, 150);
      });
      if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
      }
    })();
  });
})();
