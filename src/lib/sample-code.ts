import type { SupportedLanguage } from "./schemas";

/**
 * Built-in sample snippet containing deliberate XSS and WCAG AA accessibility
 * flaws for instant demonstration and testing.
 */
export const VULNERABLE_SAMPLE_CODE = `<div class="profile-card">
  <button id="delete-btn" onclick="removeProfile()">
    <svg viewBox="0 0 24 24" width="20" height="20">
      <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12z" />
    </svg>
  </button>
  <div id="bio"></div>
</div>

<script>
  function renderUserBio(rawBio) {
    const params = new URLSearchParams(window.location.search);
    const greeting = params.get("name") || "Guest";
    document.getElementById("bio").innerHTML =
      "<h2>" + greeting + "</h2><p>" + rawBio + "</p>";
  }
</script>`;

export const VULNERABLE_SAMPLE_LANGUAGE: SupportedLanguage = "html";
