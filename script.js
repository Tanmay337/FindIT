/* ==========================================================================
   FindIt — Campus Lost & Found System
   Application Logic & State Management (script.js)
   Vanilla ES6+ JavaScript | Client-Side Demo using localStorage
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     Constants & Storage Configuration
     ------------------------------------------------------------------------ */
  const STORAGE_KEY = "findit_campus_demo_v2";
  const AUTH_STORAGE_KEY = "findit_auth_session_v1";
  const THEME_STORAGE_KEY = "findit_theme_v1";
  const MAX_PHOTO_DIMENSION = 900;
  const PHOTO_QUALITY = 0.78;

  const VIEW_TITLES = {
    home: "Home Dashboard",
    browse: "Browse Found Items",
    report: "Report Found Item",
    "item-detail": "Item Details",
    "review-claim": "Review Ownership Claim",
    handover: "Verified Handover",
    "my-reports": "My Reports",
    "my-claims": "My Claims",
    profile: "Profile & Account",
    "traffic-dashboard": "Traffic Dashboard",
    "mod-users": "Campus Users Directory"
  };

  /* ------------------------------------------------------------------------
     Demonstration Personas & Seed Data
     ------------------------------------------------------------------------ */
  const DEMO_ACCOUNT_ID = "USR-DEMO-123456789";
  const DEMO_ACCOUNT_STUDENT_ID = "123456789";
  const DEMO_ACCOUNT_PASSWORD = "123456789";
  const DEMO_TOUR_STORAGE_KEY = "findit_demo_tour_done_v1";

  const DEMO_ACCOUNT_USER = {
    id: DEMO_ACCOUNT_ID,
    name: "Demo Student",
    shortName: "Demo",
    initials: "DS",
    studentId: DEMO_ACCOUNT_STUDENT_ID,
    department: "Campus Demo Tour",
    email: "",
    localPassword: DEMO_ACCOUNT_PASSWORD
  };

  const DEMO_USERS = [
    {
      id: "USR-101",
      name: "Tanmay Gupta",
      shortName: "Tanmay",
      initials: "TG",
      studentId: "MAINS-43925",
      department: "B.Tech Computer Science",
      email: "tanmay.gupta@campus.edu"
    },
    {
      id: "USR-102",
      name: "Riya Sharma",
      shortName: "Riya",
      initials: "RS",
      studentId: "MAINS-44108",
      department: "B.Sc Physics",
      email: "riya.sharma@campus.edu"
    },
    {
      id: "USR-103",
      name: "Arjun Mehta",
      shortName: "Arjun",
      initials: "AM",
      studentId: "MAINS-43712",
      department: "B.Tech Mechanical Engineering",
      email: "arjun.mehta@campus.edu"
    },
    DEMO_ACCOUNT_USER
  ];

  function isDemoAccount(user) {
    if (!user) return false;
    const id = String(user.id || "").trim().toUpperCase();
    const studentId = String(user.studentId || user.student_id || "").trim();
    return id === DEMO_ACCOUNT_ID || studentId === DEMO_ACCOUNT_STUDENT_ID;
  }

  function createSeedState() {
    return {
      version: 2,
      currentUserId: "USR-101",
      items: [
        {
          id: "ITM-1001",
          title: "Black Charger",
          category: "Electronics",
          description:
            "Found plugged near a second-floor reading desk after evening study hours. Kept safely until the owner verifies a small identifying mark.",
          zone: "Library",
          locationDetail: "2nd Floor Reading Wing",
          dateFound: "2026-11-18",
          reportedAt: "2026-11-18T17:20:00.000Z",
          custodyStatus: "Held by Finder",
          status: "active",
          finderId: "USR-101",
          finderName: "Tanmay Gupta",
          secretQuestion: "What initials or text are written on the cable tape?",
          secretAnswer: "T: CS",
          handoverNote: "Meet at Main Gate Guard Booth around 4:00 PM.",
          privatePhoto: "",
          recoveredAt: null
        },
        {
          id: "ITM-1002",
          title: "Physics Notebook",
          category: "Notebooks & Books",
          description:
            "Handwritten lab notebook spotted near the corridor bench outside the practical lab. Turned in at the building security desk to keep it safe.",
          zone: "Science Block",
          locationDetail: "Science Block Guard Booth",
          dateFound: "2026-11-17",
          reportedAt: "2026-11-17T15:10:00.000Z",
          custodyStatus: "At Specific Guard Booth",
          status: "active",
          finderId: "USR-102",
          finderName: "Riya Sharma",
          secretQuestion: "What topic is written on the first page header?",
          secretAnswer: "Optics Lab Readings",
          handoverNote: "Collect from Science Block Guard Booth; mention Slip #14.",
          privatePhoto: "",
          recoveredAt: null
        },
        {
          id: "ITM-1003",
          title: "Water Bottle",
          category: "Water Bottles & Personal",
          description:
            "Insulated metal bottle left on the corner bench near the cafeteria exit. Left in place so the owner can pick it up quickly.",
          zone: "Cafeteria",
          locationDetail: "East Exit Wooden Bench",
          dateFound: "2026-11-19",
          reportedAt: "2026-11-19T12:40:00.000Z",
          custodyStatus: "Left on Bench",
          status: "active",
          finderId: "USR-102",
          finderName: "Riya Sharma",
          secretQuestion: "What colour sticker is placed near the base?",
          secretAnswer: "Yellow mountain sticker",
          handoverNote: "Left on the east exit wooden bench near the water cooler.",
          privatePhoto: "",
          recoveredAt: null
        },
        {
          id: "ITM-1004",
          title: "Bike Keys",
          category: "Keys & Cards",
          description:
            "Set of two-wheeler keys found along the walkway between the parking zone and lecture halls. Held safely for urgent pickup.",
          zone: "Main Gate",
          locationDetail: "Main Gate Parking Walkway",
          dateFound: "2026-11-19",
          reportedAt: "2026-11-19T16:05:00.000Z",
          custodyStatus: "Held by Finder",
          status: "active",
          finderId: "USR-101",
          finderName: "Tanmay Gupta",
          secretQuestion: "What shape or symbol is on the attached keyring?",
          secretAnswer: "Blue helmet tag",
          handoverNote: "Available near Main Gate Security Cabin after 5:00 PM.",
          privatePhoto: "",
          recoveredAt: null
        },
        {
          id: "ITM-1005",
          title: "Earbuds Case",
          category: "Audio & Accessories",
          description:
            "Wireless audio charging case found on the basketball court bleachers after practice. Handed to the Sports Complex cabin for safe storage.",
          zone: "Sports Complex",
          locationDetail: "Sports Complex Guard Cabin",
          dateFound: "2026-11-18",
          reportedAt: "2026-11-18T19:15:00.000Z",
          custodyStatus: "At Specific Guard Booth",
          status: "active",
          finderId: "USR-103",
          finderName: "Arjun Mehta",
          secretQuestion: "What small mark or scratch is on the inside of the lid?",
          secretAnswer: "Blue dot near hinge",
          handoverNote: "Collect from Sports Complex Guard Cabin with campus ID.",
          privatePhoto: "",
          recoveredAt: null
        },
        {
          id: "ITM-1006",
          title: "Student ID Card",
          category: "Keys & Cards",
          description:
            "First-year campus ID card spotted on a cafeteria table and submitted to the main admin reception desk.",
          zone: "Cafeteria",
          locationDetail: "Admin Block Reception Desk",
          dateFound: "2026-11-14",
          reportedAt: "2026-11-14T11:30:00.000Z",
          custodyStatus: "At Specific Guard Booth",
          status: "recovered",
          finderId: "USR-103",
          finderName: "Arjun Mehta",
          secretQuestion: "What are the last four digits of the enrollment ID?",
          secretAnswer: "4821",
          handoverNote: "Collected from Admin Block reception desk.",
          privatePhoto: "",
          recoveredAt: "2026-11-15T10:15:00.000Z"
        }
      ],
      claims: [
        {
          id: "CLM-2001",
          itemId: "ITM-1001",
          claimantId: "USR-102",
          claimantName: "Riya Sharma",
          answer: "T: CS",
          note: "I was sitting near the window sockets on the 2nd floor before my lab.",
          status: "pending",
          createdAt: "2026-11-19T09:30:00.000Z",
          reviewedAt: null,
          handover: null
        },
        {
          id: "CLM-2002",
          itemId: "ITM-1002",
          claimantId: "USR-101",
          claimantName: "Tanmay Gupta",
          answer: "Optics Lab Readings",
          note: "It also has a folded graph sheet inside the back cover.",
          status: "approved",
          createdAt: "2026-11-18T11:15:00.000Z",
          reviewedAt: "2026-11-18T13:00:00.000Z",
          handover: {
            pickupLocation: "Science Block Guard Booth",
            date: "2026-11-20",
            time: "4:00 PM",
            instructions: "Meet at Science Block Guard Booth and mention Desk Slip #14 with your student ID.",
            verificationCode: "482915"
          }
        }
      ],
      notifications: [
        {
          id: "NTF-3001",
          type: "New Ownership Claim",
          message: "Riya Sharma submitted an ownership claim for Black Charger (ITM-1001). Ready for your review.",
          timestamp: "2026-11-19T09:30:00.000Z",
          read: false,
          targetView: "review-claim",
          targetId: "CLM-2001",
          audienceUserId: "USR-101"
        },
        {
          id: "NTF-3002",
          type: "Claim Approved",
          message: "Your claim for Physics Notebook (ITM-1002) was approved. Private handover details are unlocked.",
          timestamp: "2026-11-18T13:00:00.000Z",
          read: false,
          targetView: "handover",
          targetId: "CLM-2002",
          audienceUserId: "USR-101"
        },
        {
          id: "NTF-3003",
          type: "Item Recovered",
          message: "Student ID Card (ITM-1006) was verified and marked as recovered.",
          timestamp: "2026-11-15T10:15:00.000Z",
          read: true,
          targetView: "browse",
          targetId: null,
          audienceUserId: "ALL"
        }
      ]
    };
  }

  /* ------------------------------------------------------------------------
     Application State & Runtime UI Context
     ------------------------------------------------------------------------ */
  let backendConnected = false;
  let state = loadState();

  const ui = {
    activeView: "home",
    previousView: "browse",
    selectedItemId: null,
    selectedClaimId: null,
    reportsTab: "all",
    claimsTab: "all",
    pendingPhotoDataUrl: "",
    confirmCallback: null,
    modUsersDirectory: null,
    modUsersLoadedOnce: false,
    reportListingType: "found",
    editingItemId: null,
    modResetUserId: null,
    rosterLookupTimer: null
  };

  const ROSTER_FALLBACK = {
    "MAINS-20091": "Neev Rambhia",
    "MAINS-24813": "Rahul singh",
    "MAINS-27172": "Rochna Sharma",
    "MAINS-29301": "Pratishtha keshri",
    "MAINS-30897": "Abhishek Hiware",
    "MAINS-27849": "Kaushal Dhaked",
    "MAINS-33699": "Manthan Bonde",
    "MAINS-35175": "Simran .",
    "MAINS-34207": "deniyal bunker",
    "MAINS-23941": "Lakshay .",
    "MAINS-34737": "Lalit Choudhary",
    "MAINS-33060": "Divyanshu Jha",
    "MAINS-39918": "Sankalp Singh",
    "MAINS-38929": "Od rahul Rameshbhai",
    "MAINS-40692": "Gargi Baranwal",
    "MAINS-38540": "Nidhi kumari",
    "MAINS-39532": "Mohit upadhyay",
    "MAINS-41391": "Chandra Sekhar Swain",
    "MAINS-37966": "Vaibhav Singh Rao",
    "MAINS-40277": "Prakalp Dwivedi",
    "MAINS-41615": "Ujjal Kumar Singha",
    "MAINS-20701": "Adarsh Kumar",
    "MAINS-43084": "Aditya Verma",
    "MAINS-43319": "Pushkar Shahi",
    "MAINS-42018": "Dipanshu yadav",
    "MAINS-43925": "Tanmay Gupta",
    "MAINS-43952": "Vivek Kumar",
    "MAINS-44106": "Anshu Swami",
    "MAINS-42426": "Shivam Kumar",
    "MAINS-44365": "Yashasvi Sarswat",
    "MAINS-45646": "Himanshu Kumar",
    "MAINS-46045": "Shivendra Pratap Singh",
    "MAINS-46524": "Arman Sharma"
  };

  function getApiClient() {
    return window.findITApi || window.api || null;
  }

  function updateConnectionIndicators() {
    const modeBadge = document.getElementById("mode-badge");
    if (modeBadge) {
      modeBadge.textContent = backendConnected ? "Live Database" : "Offline Demo";
      modeBadge.title = backendConnected
        ? "Connected to Neon PostgreSQL via Vercel API"
        : "Using local browser storage fallback";
    }
  }

  /* ------------------------------------------------------------------------
     Storage Persistence & Safe Recovery
     ------------------------------------------------------------------------ */
  function getUsersList(sourceState = state) {
    if (sourceState && Array.isArray(sourceState.users) && sourceState.users.length > 0) {
      return sourceState.users;
    }
    return DEMO_USERS;
  }

  function getItemsList(sourceState = state) {
    if (sourceState && Array.isArray(sourceState.items)) {
      return sourceState.items;
    }
    return [];
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = { ...createSeedState(), users: DEMO_USERS };
        saveStateToStorage(seed);
        return seed;
      }
      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        !Array.isArray(parsed.items) ||
        !Array.isArray(parsed.claims) ||
        !Array.isArray(parsed.notifications) ||
        typeof parsed.currentUserId !== "string"
      ) {
        throw new Error("Invalid state schema");
      }
      const users = getUsersList(parsed);
      parsed.users = users;
      const validUser = users.some((u) => u.id === parsed.currentUserId);
      if (!validUser) {
        parsed.currentUserId = users[0].id;
      }
      return parsed;
    } catch (err) {
      const fallback = { ...createSeedState(), users: DEMO_USERS };
      saveStateToStorage(fallback);
      return fallback;
    }
  }

  function saveStateToStorage(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (err) {
      showToast(
        "Browser storage is full or unavailable. Try removing large photos or resetting demo data.",
        "error"
      );
      return false;
    }
  }

  function persistState() {
    return saveStateToStorage(state);
  }

  /* ------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------ */
  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getCurrentUser() {
    const users = getUsersList();
    return users.find((u) => u.id === state.currentUserId) || users[0];
  }

  function canRemoveListings(user = getCurrentUser()) {
    if (!user) return false;
    const id = String(user.id || "").trim().toUpperCase();
    const studentId = String(user.studentId || "").trim().toUpperCase();
    const name = String(user.name || "").trim().toLowerCase();
    return id === "USR-1796750199279-2385" || (studentId === "1234" && name === "mod");
  }

  /* ------------------------------------------------------------------------
     Theme (Light / Dark Mode)
     ------------------------------------------------------------------------ */
  const SUN_ICON_SVG =
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>';
  const MOON_ICON_SVG =
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>';

  function getResolvedTheme() {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark" || saved === "light") return saved;
    } catch {
      // Ignore storage errors
    }
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "dark" || attr === "light") return attr;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function applyTheme(theme, persist = false) {
    const resolved = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", resolved);

    if (persist) {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, resolved);
      } catch {
        // Ignore storage errors
      }
    }

    const isDark = resolved === "dark";
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", isDark ? "#11100f" : "#8b1e2b");
    }

    const nextLabel = isDark ? "Light Mode" : "Dark Mode";
    const nextTitle = isDark ? "Switch to light mode" : "Switch to dark mode";
    const iconSvg = isDark ? SUN_ICON_SVG : MOON_ICON_SVG;

    document.querySelectorAll('[data-action="toggle-theme"]').forEach((btn) => {
      btn.setAttribute("aria-pressed", isDark ? "true" : "false");
      btn.setAttribute("aria-label", nextTitle);
      btn.setAttribute("title", nextTitle);
      const iconEl = btn.querySelector(".theme-icon");
      if (iconEl) iconEl.innerHTML = iconSvg;
      const labelEl = btn.querySelector(".theme-label");
      if (labelEl) labelEl.textContent = nextLabel;
    });
  }

  function toggleTheme(triggerEl, event) {
    const pending =
      window.FindItInkTransition &&
      typeof window.FindItInkTransition.getPendingTheme === "function"
        ? window.FindItInkTransition.getPendingTheme()
        : null;
    const current = pending || getResolvedTheme();
    const next = current === "dark" ? "light" : "dark";

    let origin = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    if (event && (event.clientX || event.clientY)) {
      origin = { x: event.clientX, y: event.clientY };
    } else if (triggerEl && typeof triggerEl.getBoundingClientRect === "function") {
      const rect = triggerEl.getBoundingClientRect();
      origin = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }

    if (
      window.FindItInkTransition &&
      typeof window.FindItInkTransition.transition === "function"
    ) {
      window.FindItInkTransition.transition({
        fromTheme: current,
        toTheme: next,
        origin,
        applyTheme: () => applyTheme(next, true),
      });
    } else {
      applyTheme(next, true);
    }
  }

  /* ------------------------------------------------------------------------
     Password Visibility Helpers
     ------------------------------------------------------------------------ */
  const EYE_ICON_SVG =
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
  const EYE_OFF_ICON_SVG =
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"></path><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"></path><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61"></path><line x1="2" y1="2" x2="22" y2="22"></line></svg>';

  function syncPasswordToggleBtn(btn, isVisible) {
    if (!btn) return;
    btn.innerHTML = isVisible ? EYE_OFF_ICON_SVG : EYE_ICON_SVG;
    btn.setAttribute("aria-pressed", isVisible ? "true" : "false");
    btn.setAttribute("aria-label", isVisible ? "Hide password" : "Show password");
    btn.setAttribute("title", isVisible ? "Hide password" : "Show password");
  }

  function togglePasswordVisibility(btn) {
    if (!btn) return;
    const inputId = btn.dataset.target;
    const input = inputId ? document.getElementById(inputId) : null;
    if (!input) return;
    const willShow = input.type === "password";
    input.type = willShow ? "text" : "password";
    syncPasswordToggleBtn(btn, willShow);
    input.focus();
  }

  function resetPasswordToggles() {
    document.querySelectorAll('[data-action="toggle-password"]').forEach((btn) => {
      const inputId = btn.dataset.target;
      const input = inputId ? document.getElementById(inputId) : null;
      if (input) input.type = "password";
      syncPasswordToggleBtn(btn, false);
    });
  }

  /* ------------------------------------------------------------------------
     Authentication Session & Screen Helpers
     ------------------------------------------------------------------------ */
  function loadAuthSession() {
    try {
      const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.userId !== "string" || !parsed.userId) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function saveAuthSession(session) {
    try {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage failures
    }
  }

  function clearAuthSession() {
    try {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  }

  function setAuthError(elementId, message) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = message || "";
    el.hidden = !message;
  }

  function setAuthTab(tabName) {
    const targetTab = tabName === "signup" ? "signup" : "signin";
    document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
      const active = btn.dataset.authTab === targetTab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    const signInPanel = document.getElementById("auth-panel-signin");
    const signUpPanel = document.getElementById("auth-panel-signup");
    const resetPanel = document.getElementById("auth-panel-reset");
    if (signInPanel) signInPanel.hidden = targetTab !== "signin";
    if (signUpPanel) signUpPanel.hidden = targetTab !== "signup";
    if (resetPanel) resetPanel.hidden = true;
    setSignInMode("password");
    setAuthError("auth-signin-error", "");
    setAuthError("auth-signin-otp-error", "");
    setAuthError("auth-signup-error", "");
    setAuthError("auth-reset-error", "");
    setSignupRosterHint("", "neutral");
    setOtpStatusHint("signup-otp-status", "Verify your email with a 6-digit OTP before creating your account", "neutral");
    setOtpStatusHint("signin-otp-status", "OTP will be sent automatically to your registered email", "neutral");
    setOtpStatusHint("reset-otp-status", "OTP will be sent automatically to your registered email", "neutral");
    const resetSuccess = document.getElementById("auth-reset-success");
    if (resetSuccess) resetSuccess.hidden = true;
    resetPasswordToggles();
  }

  function showAuthScreen(tab = "signin") {
    closeSidebar();
    closeLandingMenu();
    closeNotificationsPanel();
    closeConfirmModal();

    const appShell = document.getElementById("app-shell");
    const mobileNav = document.getElementById("mobile-bottom-nav");
    const landingScreen = document.getElementById("landing-screen");
    const authScreen = document.getElementById("auth-screen");

    if (appShell) appShell.hidden = true;
    if (mobileNav) mobileNav.hidden = true;
    if (landingScreen) landingScreen.hidden = true;
    if (authScreen) authScreen.hidden = false;

    setAuthTab(tab);
    const idInput = document.getElementById(tab === "signup" ? "signup-student-id" : "signin-student-id");
    if (idInput) idInput.focus();
  }

  function showAppShell() {
    closeLandingMenu();
    const landingScreen = document.getElementById("landing-screen");
    const authScreen = document.getElementById("auth-screen");
    const appShell = document.getElementById("app-shell");
    const mobileNav = document.getElementById("mobile-bottom-nav");

    if (landingScreen) landingScreen.hidden = true;
    if (authScreen) authScreen.hidden = true;
    if (appShell) appShell.hidden = false;
    if (mobileNav) mobileNav.hidden = false;
  }

  async function completeAuthLogin(user, token) {
    if (!user || !user.id) return;

    const existingUsers = getUsersList();
    if (!existingUsers.some((u) => u.id === user.id)) {
      state.users = [...existingUsers, user];
    } else {
      state.users = existingUsers.map((u) => (u.id === user.id ? { ...u, ...user } : u));
    }
    state.currentUserId = user.id;

    const api = getApiClient();
    if (api && api.setCurrentUser) {
      api.setCurrentUser(user.id);
    }
    if (api && api.setAuthToken) {
      api.setAuthToken(token || "");
    }

    saveAuthSession({ userId: user.id, user, token: token || "" });
    persistState();
    ui.modUsersDirectory = null;
    ui.modUsersLoadedOnce = false;
    resetPasswordToggles();
    showAppShell();
    ui.activeView = "home";
    ui.previousView = "home";
    navigateTo("home");
    await hydrateFromBackend();
    maybeStartDemoTour(user);
  }

  function setSignupRosterHint(message, tone = "neutral") {
    const el = document.getElementById("signup-roster-status");
    if (!el) return;
    el.textContent = message || "Your name will be fetched automatically from the MirAI student database";
    el.classList.toggle("roster-status-ok", tone === "ok");
    el.classList.toggle("roster-status-error", tone === "error");
  }

  async function lookupSignupRosterName(showNotFound = false) {
    const idInput = document.getElementById("signup-student-id");
    if (!idInput) return;

    const rawId = idInput.value.trim();
    const normalizedId = rawId.toUpperCase();
    if (!rawId) {
      setSignupRosterHint("", "neutral");
      return;
    }
    if (!showNotFound && rawId.length < 4) {
      setSignupRosterHint("", "neutral");
      return;
    }

    const isHttp =
      window.location &&
      (window.location.protocol === "http:" || window.location.protocol === "https:");
    const api = getApiClient();

    let result = null;
    if (isHttp && api && api.lookupRosterStudent) {
      try {
        result = await api.lookupRosterStudent(normalizedId);
      } catch {
        result = null;
      }
    }

    if (!result) {
      const fallbackName = ROSTER_FALLBACK[normalizedId];
      if (fallbackName) {
        const claimedLocally = getUsersList().some(
          (u) => String(u.studentId || "").toUpperCase() === normalizedId
        );
        result = {
          found: true,
          claimed: claimedLocally,
          student: { studentId: normalizedId, name: fallbackName, department: "" }
        };
      } else {
        result = { found: false, claimed: false, student: null };
      }
    }

    if (idInput.value.trim().toUpperCase() !== normalizedId) return;

    if (result && result.found && result.student) {
      if (result.claimed) {
        setSignupRosterHint(
          `Account already exists for ${result.student.name}. Only one account per MAINS ID is allowed.`,
          "error"
        );
      } else {
        setSignupRosterHint(`MirAI Student: ${result.student.name}`, "ok");
      }
    } else if (showNotFound || normalizedId.length >= 9) {
      setSignupRosterHint("You are not a student of MirAI", "error");
    } else {
      setSignupRosterHint("", "neutral");
    }
  }

  function scheduleSignupRosterLookup() {
    if (ui.rosterLookupTimer) clearTimeout(ui.rosterLookupTimer);
    ui.rosterLookupTimer = setTimeout(() => {
      lookupSignupRosterName(false);
    }, 220);
  }

  function setOtpStatusHint(elementId, message, tone = "neutral") {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = message || "";
    el.classList.toggle("roster-status-ok", tone === "ok");
    el.classList.toggle("roster-status-error", tone === "error");
  }

  function setSignInMode(mode = "password") {
    const useOtp = mode === "otp";
    const pwdForm = document.getElementById("signin-form");
    const otpForm = document.getElementById("signin-otp-form");
    if (pwdForm) pwdForm.hidden = useOtp;
    if (otpForm) otpForm.hidden = !useOtp;
    setAuthError("auth-signin-error", "");
    setAuthError("auth-signin-otp-error", "");
    if (useOtp) {
      const pwdId = document.getElementById("signin-student-id");
      const otpId = document.getElementById("signin-otp-student-id");
      if (otpId && pwdId && pwdId.value.trim() && !otpId.value.trim()) {
        otpId.value = pwdId.value.trim();
      }
      if (otpId) otpId.focus();
    } else {
      const pwdId = document.getElementById("signin-student-id");
      if (pwdId) pwdId.focus();
    }
  }

  async function handleSendOtpRequest({ purpose, studentIdInputId, emailInputId, statusId, errorId, buttonId, otpInputId }) {
    setAuthError(errorId, "");
    const studentId = (document.getElementById(studentIdInputId)?.value || "").trim();
    const email = emailInputId ? (document.getElementById(emailInputId)?.value || "").trim() : "";

    if (studentId.length < 3) {
      setAuthError(errorId, "Please enter your MAINS ID first.");
      return;
    }
    if (purpose === "signup" && (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      setAuthError(errorId, "Please enter a valid email address.");
      return;
    }

    const btn = document.getElementById(buttonId);
    const originalLabel = btn ? btn.textContent : "Send OTP";
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Sending...";
    }

    try {
      const isHttp =
        window.location &&
        (window.location.protocol === "http:" || window.location.protocol === "https:");
      const api = getApiClient();

      if (!isHttp || !api || !api.sendEmailOtp) {
        throw new Error("Email OTP requires the live backend server.");
      }

      const data = await api.sendEmailOtp({ studentId, email, purpose });
      const msg = (data && data.message) || "OTP sent to your email.";
      setOtpStatusHint(statusId, msg, "ok");
      showToast(msg, "success");
      const otpInput = document.getElementById(otpInputId);
      if (otpInput) otpInput.focus();

      if (btn) {
        let seconds = 30;
        btn.textContent = `Resend (${seconds}s)`;
        const timer = setInterval(() => {
          seconds -= 1;
          if (seconds <= 0) {
            clearInterval(timer);
            btn.disabled = false;
            btn.textContent = "Resend OTP";
          } else {
            btn.textContent = `Resend (${seconds}s)`;
          }
        }, 1000);
      }
    } catch (err) {
      const message = err.message || "Could not send OTP.";
      setAuthError(errorId, message);
      setOtpStatusHint(statusId, message, "error");
      if (btn) {
        btn.disabled = false;
        btn.textContent = originalLabel;
      }
    }
  }

  async function handleSignInOtpSubmit(event) {
    event.preventDefault();
    setAuthError("auth-signin-otp-error", "");

    const studentId = document.getElementById("signin-otp-student-id").value.trim();
    const otp = document.getElementById("signin-otp-code").value.trim();

    if (studentId.length < 3) {
      setAuthError("auth-signin-otp-error", "Please enter your MAINS ID.");
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setAuthError("auth-signin-otp-error", "Enter the 6-digit OTP sent to your email.");
      return;
    }

    const submitBtn = document.getElementById("btn-signin-otp-submit");
    if (submitBtn) submitBtn.disabled = true;

    try {
      const api = getApiClient();
      const authData = await api.loginWithOtp({ studentId, otp });
      if (!authData || !authData.user) {
        throw new Error("Could not verify OTP.");
      }
      backendConnected = true;
      document.getElementById("signin-otp-form").reset();
      await completeAuthLogin(authData.user, authData.token);
      showToast(`Welcome back, ${authData.user.name}!`, "success");
    } catch (err) {
      setAuthError("auth-signin-otp-error", err.message || "OTP sign in failed.");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function handleSignInSubmit(event) {
    event.preventDefault();
    setAuthError("auth-signin-error", "");

    const studentId = document.getElementById("signin-student-id").value.trim();
    const password = document.getElementById("signin-password").value;

    if (!studentId || !password) {
      setAuthError("auth-signin-error", "Enter both your MAINS ID and password.");
      return;
    }

    const submitBtn = document.getElementById("btn-signin-submit");
    if (submitBtn) submitBtn.disabled = true;

    try {
      const isHttp =
        window.location &&
        (window.location.protocol === "http:" || window.location.protocol === "https:");
      const api = getApiClient();

      if (isHttp && api && api.login) {
        const authData = await api.login(studentId, password);
        if (!authData || !authData.user) {
          throw new Error("Could not sign in with those credentials.");
        }
        backendConnected = true;
        document.getElementById("signin-form").reset();
        await completeAuthLogin(authData.user, authData.token);
        showToast(`Welcome back, ${authData.user.name}!`, "success");
        return;
      }

      // Offline fallback when running without HTTP backend
      const normalizedIdentifier = studentId.toLowerCase();
      let matched = getUsersList().find(
        (u) => String(u.studentId || "").toLowerCase() === normalizedIdentifier
      );
      if (!matched && studentId === DEMO_ACCOUNT_STUDENT_ID) {
        matched = DEMO_ACCOUNT_USER;
      }
      const expectedPwd = (matched && matched.localPassword) || "campus123";
      if (!matched || password !== expectedPwd) {
        throw new Error("Invalid MAINS ID or password.");
      }
      document.getElementById("signin-form").reset();
      await completeAuthLogin(matched, "local_offline_token");
      showToast(`Signed in as ${matched.name} (Offline Demo).`, "success");
    } catch (err) {
      setAuthError("auth-signin-error", err.message || "Sign in failed.");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function handleDemoLogin() {
    const demoBtn = document.getElementById("btn-demo-login");
    const demoLabel = document.getElementById("btn-demo-login-label");
    const originalLabel = demoLabel ? demoLabel.textContent : "Try Demo Account — 1-Click Tour";

    if (typeof setSignInMode === "function") {
      setSignInMode("password");
    }
    setAuthError("auth-signin-error", "");

    if (demoBtn) demoBtn.disabled = true;
    if (demoLabel) demoLabel.textContent = "Signing in...";

    try {
      const isHttp =
        window.location &&
        (window.location.protocol === "http:" || window.location.protocol === "https:");
      const api = getApiClient();

      if (isHttp && api && api.login) {
        const authData = await api.login(DEMO_ACCOUNT_STUDENT_ID, DEMO_ACCOUNT_PASSWORD);
        if (!authData || !authData.user) {
          throw new Error("Could not sign in to the demo account.");
        }
        backendConnected = true;
        clearDemoTourDismissed();
        await completeAuthLogin(authData.user, authData.token);
        showToast("Welcome to FindIt Demo! Launching guided tour...", "success");
        return;
      }

      clearDemoTourDismissed();
      await completeAuthLogin(DEMO_ACCOUNT_USER, "local_offline_token");
      showToast("Signed in as Demo Student (Offline Demo).", "success");
    } catch (err) {
      setAuthError("auth-signin-error", err.message || "Demo sign in failed.");
    } finally {
      if (demoBtn) demoBtn.disabled = false;
      if (demoLabel) demoLabel.textContent = originalLabel;
    }
  }

  async function handleSignUpSubmit(event) {
    event.preventDefault();
    setAuthError("auth-signup-error", "");

    const studentId = document.getElementById("signup-student-id").value.trim();
    const email = document.getElementById("signup-email").value.trim();
    const otp = document.getElementById("signup-otp").value.trim();
    const password = document.getElementById("signup-password").value;
    const confirmPassword = document.getElementById("signup-confirm-password").value;

    if (studentId.length < 3) {
      setAuthError("auth-signup-error", "Please enter your MAINS ID.");
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError("auth-signup-error", "Please enter a valid email address.");
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setAuthError("auth-signup-error", "Please enter the 6-digit OTP sent to your email.");
      return;
    }
    if (password.length < 6) {
      setAuthError("auth-signup-error", "Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setAuthError("auth-signup-error", "Passwords do not match.");
      return;
    }

    const submitBtn = document.getElementById("btn-signup-submit");
    if (submitBtn) submitBtn.disabled = true;

    try {
      const isHttp =
        window.location &&
        (window.location.protocol === "http:" || window.location.protocol === "https:");
      const api = getApiClient();

      if (isHttp && api && api.signup) {
        const authData = await api.signup({ studentId, email, otp, password });
        if (!authData || !authData.user) {
          throw new Error("Could not create account.");
        }
        backendConnected = true;
        document.getElementById("signup-form").reset();
        setSignupRosterHint("", "neutral");
        setOtpStatusHint("signup-otp-status", "Verify your email with a 6-digit OTP before creating your account", "neutral");
        await completeAuthLogin(authData.user, authData.token);
        showToast(`Welcome to FindIt, ${authData.user.name}!`, "success");
        return;
      }

      // Offline fallback when running without HTTP backend
      const normalizedId = studentId.toUpperCase();
      const officialName = ROSTER_FALLBACK[normalizedId];
      if (!officialName) {
        throw new Error("You are not a student of MirAI");
      }
      const exists = getUsersList().some(
        (u) => String(u.studentId || "").toUpperCase() === normalizedId
      );
      if (exists) {
        throw new Error("An account with this MAINS ID already exists. Only one account per MAINS ID is allowed.");
      }
      const initials = officialName
        .split(/\s+/)
        .filter(Boolean)
        .map((p) => p[0])
        .join("")
        .toUpperCase()
        .substring(0, 2);
      const localUser = {
        id: generateUniqueId("USR", getUsersList()),
        name: officialName,
        shortName: officialName.split(/\s+/)[0],
        initials: initials || "ST",
        studentId: normalizedId,
        department: "",
        email,
        localPassword: password
      };
      document.getElementById("signup-form").reset();
      setSignupRosterHint("", "neutral");
      await completeAuthLogin(localUser, "local_offline_token");
      showToast(`Account created for ${localUser.name} (Offline Demo).`, "success");
    } catch (err) {
      setAuthError("auth-signup-error", err.message || "Could not create account.");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  function handleLogout() {
    if (tourState.active) {
      endDemoTour({ persistDismiss: false });
    }
    openConfirmModal({
      title: "Log Out?",
      message: "Are you sure you want to log out?",
      confirmLabel: "Log Out",
      danger: true,
      onConfirm: () => {
        endDemoTour({ persistDismiss: false });
        clearDemoTourDismissed();
        clearAuthSession();
        const api = getApiClient();
        if (api && api.logout) {
          api.logout();
        }
        if (api && api.setAuthToken) {
          api.setAuthToken("");
        }
        ui.selectedItemId = null;
        ui.selectedClaimId = null;
        ui.modUsersDirectory = null;
        ui.modUsersLoadedOnce = false;
        ui.activeView = "home";
        ui.previousView = "browse";

        const signInForm = document.getElementById("signin-form");
        const signUpForm = document.getElementById("signup-form");
        if (signInForm) signInForm.reset();
        if (signUpForm) signUpForm.reset();
        resetPasswordToggles();

        showAuthScreen("signin");
        showToast("You have been logged out.", "info");
      }
    });
  }

  async function refreshNotificationsFromBackend() {
    const api = getApiClient();
    if (!backendConnected || !api || !api.getNotifications) return;
    try {
      const notifications = await api.getNotifications(state.currentUserId, { limit: 50 });
      if (Array.isArray(notifications)) {
        state.notifications = notifications;
        persistState();
        renderNotifications();
      }
    } catch (err) {
      console.warn("Failed to refresh notifications:", err);
    }
  }

  function generateOfflineHandoverCode() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function getClaimHandoverCode(claim) {
    if (!claim || !claim.handover || typeof claim.handover !== "object") return "";
    return String(claim.handover.verificationCode || "").trim();
  }

  async function copyTextToClipboard(text, successMsg = "Copied to clipboard.") {
    const value = String(text || "");
    if (!value) return;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(value);
      } else {
        const area = document.createElement("textarea");
        area.value = value;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
      }
      showToast(successMsg, "success");
    } catch {
      showToast("Could not copy automatically. Please copy manually.", "warning");
    }
  }

  function downloadCsv(filename, headers, rows) {
    const escapeCell = (val) => {
      const str = String(val === null || val === undefined ? "" : val);
      return `"${str.replace(/"/g, '""')}"`;
    };
    const lines = [
      headers.map(escapeCell).join(","),
      ...rows.map((row) => row.map(escapeCell).join(","))
    ];
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function hydrateFromBackend() {
    const isHttp =
      window.location &&
      (window.location.protocol === "http:" || window.location.protocol === "https:");
    if (!isHttp || typeof window.loadStateFromBackend !== "function") {
      updateConnectionIndicators();
      return false;
    }

    const session = loadAuthSession();
    if (!session || !session.token || !String(session.token).includes(".")) {
      clearAuthSession();
      showAuthScreen("signin");
      showToast("Security upgrade: please sign in again to refresh your session.", "info");
      return false;
    }

    try {
      const remoteState = await window.loadStateFromBackend(state.currentUserId, session.token);
      if (remoteState) {
        const remoteUsers =
          Array.isArray(remoteState.users) && remoteState.users.length > 0
            ? remoteState.users
            : DEMO_USERS;
        const mergedUsers =
          session && session.user && !remoteUsers.some((u) => u.id === session.user.id)
            ? [...remoteUsers, session.user]
            : remoteUsers;

        state = {
          ...state,
          ...remoteState,
          currentUserId: (session && session.userId) || state.currentUserId,
          users: mergedUsers,
        };
        backendConnected = true;
        persistState();
        updateConnectionIndicators();
        renderActiveView();
        return true;
      }
    } catch (err) {
      if (err && err.status === 401) {
        clearAuthSession();
        showAuthScreen("signin");
        showToast("Your session expired. Please sign in again.", "warning");
        return false;
      }
      console.warn("Backend unavailable, continuing with localStorage cache:", err);
    }

    backendConnected = false;
    updateConnectionIndicators();
    return false;
  }

  function generateUniqueId(prefix, existingList) {
    const existingIds = new Set(existingList.map((entry) => entry.id));
    let candidate = "";
    let counter = existingList.length + 1;
    do {
      const rand = Math.floor(1000 + Math.random() * 9000);
      candidate = `${prefix}-${rand + counter}`;
      counter += 1;
    } while (existingIds.has(candidate));
    return candidate;
  }

  function getTodayIsoDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function formatDisplayDate(dateStr) {
    if (!dateStr) return "—";
    const normalized = dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`;
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  function formatRelativeTime(isoStr) {
    if (!isoStr) return "";
    const date = new Date(isoStr);
    if (Number.isNaN(date.getTime())) return "";
    const diffMs = Date.now() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return formatDisplayDate(isoStr);
  }

  /* ------------------------------------------------------------------------
     Traffic & Analytics Helpers
     ------------------------------------------------------------------------ */
  function isDemoMode() {
    return !backendConnected;
  }

  function recordPageView(page) {
    const viewKey = `page_view_${page}`;
    try {
      const views = JSON.parse(localStorage.getItem(viewKey) || "[]");
      views.push(Date.now());
      localStorage.setItem(viewKey, JSON.stringify(views));
    } catch {
      // Ignore localStorage quota failures for analytics
    }

    const isHttp =
      window.location &&
      (window.location.protocol === "http:" || window.location.protocol === "https:");
    const apiClient = getApiClient();
    if (isHttp && apiClient && apiClient.recordPageView) {
      apiClient.recordPageView(page).catch((e) => {
        console.log("API page view recording failed:", e);
      });
    }
  }

  function normalizeText(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function getCustodyBadgeClass(custodyStatus) {
    if (custodyStatus === "At Specific Guard Booth") return "badge-custody-guard";
    if (custodyStatus === "Left on Bench") return "badge-custody-bench";
    return "badge-custody-finder";
  }

  function getCustodyShortLabel(custodyStatus) {
    if (custodyStatus === "At Specific Guard Booth") return "At Guard Booth";
    return custodyStatus || "Held by Finder";
  }

  function getClaimBadgeClass(status) {
    if (status === "approved") return "badge-claim-approved";
    if (status === "rejected") return "badge-claim-rejected";
    return "badge-claim-pending";
  }

  function getClaimStatusLabel(status) {
    if (status === "approved") return "Approved";
    if (status === "rejected") return "Rejected";
    return "Pending Review";
  }

  function getCategoryIconSvg(category) {
    switch (category) {
      case "Electronics":
        return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22v-5"></path><path d="M9 8V2"></path><path d="M15 8V2"></path><path d="M18 8v5a6 6 0 0 1-12 0V8z"></path></svg>';
      case "Notebooks & Books":
        return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>';
      case "Water Bottles & Personal":
        return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2h4"></path><path d="M10 2v3l-2 3v12a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V8l-2-3V2"></path></svg>';
      case "Keys & Cards":
        return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="4.5"></circle><path d="M11 12l9-9"></path><path d="M16 7l3 3"></path><path d="M19 4l2 2"></path></svg>';
      case "Audio & Accessories":
        return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"></path><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3z"></path><path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path></svg>';
      default:
        return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path></svg>';
    }
  }

  function getItemById(itemId) {
    return state.items.find((item) => item.id === itemId) || null;
  }

  function getClaimById(claimId) {
    return state.claims.find((claim) => claim.id === claimId) || null;
  }

  function getClaimsForItem(itemId) {
    return state.claims
      .filter((claim) => claim.itemId === itemId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function getVisibleNotifications() {
    const userId = getCurrentUser().id;
    return state.notifications
      .filter((n) => n.audienceUserId === "ALL" || n.audienceUserId === userId)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }

  /* ------------------------------------------------------------------------
     Notifications & Toast Feedback
     ------------------------------------------------------------------------ */
  function addNotification({ type, message, targetView = null, targetId = null, audienceUserId = "ALL" }) {
    const entry = {
      id: generateUniqueId("NTF", state.notifications),
      type,
      message,
      timestamp: new Date().toISOString(),
      read: false,
      targetView,
      targetId,
      audienceUserId
    };
    state.notifications.unshift(entry);
    if (state.notifications.length > 50) {
      state.notifications = state.notifications.slice(0, 50);
    }
    persistState();
    renderNotifications();
  }

  function showToast(message, variant = "info") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast toast-${variant}`;
    toast.setAttribute("role", "status");

    const textSpan = document.createElement("span");
    textSpan.textContent = message;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "toast-close";
    closeBtn.setAttribute("aria-label", "Dismiss message");
    closeBtn.innerHTML = "&times;";

    const dismiss = () => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    };

    closeBtn.addEventListener("click", dismiss);
    toast.appendChild(textSpan);
    toast.appendChild(closeBtn);
    container.appendChild(toast);

    window.setTimeout(dismiss, 4500);
  }

  /* ------------------------------------------------------------------------
     Confirmation Modal
     ------------------------------------------------------------------------ */
  function openConfirmModal({ title, message, confirmLabel = "Confirm", danger = false, onConfirm }) {
    const modal = document.getElementById("confirm-modal");
    const titleEl = document.getElementById("confirm-modal-title");
    const msgEl = document.getElementById("confirm-modal-message");
    const confirmBtn = document.getElementById("btn-modal-confirm");

    titleEl.textContent = title;
    msgEl.textContent = message;
    confirmBtn.textContent = confirmLabel;
    confirmBtn.className = danger ? "btn btn-danger" : "btn btn-primary";

    ui.confirmCallback = typeof onConfirm === "function" ? onConfirm : null;
    modal.hidden = false;
    confirmBtn.focus();
  }

  function closeConfirmModal() {
    const modal = document.getElementById("confirm-modal");
    modal.hidden = true;
    ui.confirmCallback = null;
  }

  /* ------------------------------------------------------------------------
     Sidebar & Notifications Drawer Controls
     ------------------------------------------------------------------------ */
  function openSidebar() {
    closeNotificationsPanel();
    const sidebar = document.getElementById("app-sidebar");
    const overlay = document.getElementById("sidebar-overlay");
    const btnOpen = document.getElementById("btn-open-sidebar");
    if (!sidebar || !overlay || !btnOpen) return;
    sidebar.classList.add("is-open");
    overlay.hidden = false;
    document.body.classList.add("sidebar-open");
    btnOpen.setAttribute("aria-expanded", "true");
    const closeBtn = document.getElementById("btn-close-sidebar");
    if (closeBtn && window.innerWidth <= 1024) {
      closeBtn.focus();
    }
  }

  function closeSidebar() {
    const sidebar = document.getElementById("app-sidebar");
    const overlay = document.getElementById("sidebar-overlay");
    const btnOpen = document.getElementById("btn-open-sidebar");
    if (sidebar) sidebar.classList.remove("is-open");
    if (overlay) overlay.hidden = true;
    document.body.classList.remove("sidebar-open");
    if (btnOpen) btnOpen.setAttribute("aria-expanded", "false");
  }

  function toggleSidebar() {
    const sidebar = document.getElementById("app-sidebar");
    if (!sidebar) return;
    if (sidebar.classList.contains("is-open")) {
      closeSidebar();
    } else {
      openSidebar();
    }
  }

  function closeLandingMenu() {
    const menu = document.getElementById("landing-mobile-menu");
    const btn = document.getElementById("btn-landing-menu");
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function toggleLandingMenu() {
    const menu = document.getElementById("landing-mobile-menu");
    const btn = document.getElementById("btn-landing-menu");
    if (!menu || !btn) return;
    const isOpening = menu.hidden;
    menu.hidden = !isOpening;
    btn.setAttribute("aria-expanded", isOpening ? "true" : "false");
  }

  function openNotificationsPanel() {
    const panel = document.getElementById("notifications-panel");
    const overlay = document.getElementById("notif-overlay");
    const trigger = document.getElementById("btn-notifications");
    renderNotifications();
    panel.hidden = false;
    overlay.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
  }

  function closeNotificationsPanel() {
    const panel = document.getElementById("notifications-panel");
    const overlay = document.getElementById("notif-overlay");
    const trigger = document.getElementById("btn-notifications");
    panel.hidden = true;
    overlay.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
  }

  /* ------------------------------------------------------------------------
     Navigation Controller
     ------------------------------------------------------------------------ */
  function buildHashForView(viewName) {
    if (viewName === "item-detail" && ui.selectedItemId) {
      return `#item-detail/${encodeURIComponent(ui.selectedItemId)}`;
    }
    if ((viewName === "review-claim" || viewName === "handover") && ui.selectedClaimId) {
      return `#${viewName}/${encodeURIComponent(ui.selectedClaimId)}`;
    }
    return `#${viewName}`;
  }

  function parseHashTarget(rawHash) {
    const clean = String(rawHash || "").replace(/^#/, "").trim();
    if (!clean) return null;
    const slashIdx = clean.indexOf("/");
    if (slashIdx === -1) {
      return { viewName: clean, targetId: null };
    }
    return {
      viewName: clean.slice(0, slashIdx),
      targetId: decodeURIComponent(clean.slice(slashIdx + 1)) || null
    };
  }

  function navigateTo(viewName, options = {}) {
    if (viewName === "mod-users" && !canRemoveListings()) {
      showToast("Only the mod account can view the Users Directory.", "warning");
      if (ui.activeView !== "home") {
        navigateTo("home");
      }
      return;
    }

    const targetViewEl = document.getElementById(`view-${viewName}`);
    if (!targetViewEl) return;

    const primaryViews = ["home", "browse", "report", "my-reports", "my-claims", "profile", "traffic-dashboard", "mod-users"];
    if (primaryViews.includes(ui.activeView) && ui.activeView !== viewName) {
      ui.previousView = ui.activeView;
    }
    if (options.returnTo) {
      ui.previousView = options.returnTo;
    }

    ui.activeView = viewName;
    if (options.itemId) ui.selectedItemId = options.itemId;
    if (options.claimId) ui.selectedClaimId = options.claimId;

    // Record page view for analytics
    recordPageView(viewName);

    // Toggle visible section
    document.querySelectorAll(".view").forEach((section) => {
      const isMatch = section.dataset.view === viewName;
      section.hidden = !isMatch;
      section.classList.toggle("is-active", isMatch);
    });

    // Update topbar title
    const titleEl = document.getElementById("topbar-page-title");
    if (titleEl) {
      titleEl.textContent = VIEW_TITLES[viewName] || "FindIt";
    }

    // Highlight active nav items in sidebar & mobile bottom bar
    const navHighlightKey = resolveNavHighlight(viewName);
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      if (btn.classList.contains("nav-item") || btn.classList.contains("bottom-nav-item")) {
        const isCurrent = btn.dataset.nav === navHighlightKey;
        btn.classList.toggle("is-active", isCurrent);
        if (isCurrent) {
          btn.setAttribute("aria-current", "page");
        } else {
          btn.removeAttribute("aria-current");
        }
      }
    });

    closeSidebar();
    closeNotificationsPanel();

    // Render view-specific data
    renderActiveView();
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (!options.fromHash && window.history && typeof window.history.pushState === "function") {
      const targetHash = buildHashForView(viewName);
      if (window.location.hash !== targetHash) {
        window.history.pushState({ view: viewName }, "", targetHash);
      }
    }
  }

  function resolveNavHighlight(viewName) {
    if (viewName === "item-detail") return "browse";
    if (viewName === "review-claim") return "my-reports";
    if (viewName === "handover") return ui.previousView === "my-reports" ? "my-reports" : "my-claims";
    return viewName;
  }

  function renderActiveView() {
    renderGlobalChrome();
    switch (ui.activeView) {
      case "home":
        renderHomeDashboard();
        break;
      case "browse":
        renderBrowseItems();
        break;
      case "report":
        prepareReportFormDefaults();
        break;
      case "item-detail":
        renderItemDetailView();
        break;
      case "review-claim":
        renderReviewClaimView();
        break;
      case "handover":
        renderHandoverView();
        break;
      case "my-reports":
        renderMyReportsView();
        break;
      case "my-claims":
        renderMyClaimsView();
        break;
      case "profile":
        renderProfileView();
        break;
      case "traffic-dashboard":
        renderTrafficDashboard();
        break;
      case "mod-users":
        renderModUsersView();
        break;
      default:
        renderHomeDashboard();
    }
  }

  /* ------------------------------------------------------------------------
     Global Chrome (User Labels, Nav Counters, Notification Badge)
     ------------------------------------------------------------------------ */
  function renderGlobalChrome() {
    const user = getCurrentUser();

    document.getElementById("sidebar-user-avatar").textContent = user.initials;
    document.getElementById("sidebar-user-name").textContent = user.name;
    document.getElementById("sidebar-user-id").textContent = `${user.studentId} · ${
      canRemoveListings(user) ? "Moderator · " : ""
    }${backendConnected ? "Live DB" : "Demo"}`;

    document.getElementById("topbar-user-avatar").textContent = user.initials;
    document.getElementById("topbar-user-name").textContent = user.shortName;

    // Active listings count
    const activeCount = state.items.filter((i) => i.status === "active").length;
    const navActiveEl = document.getElementById("nav-active-count");
    navActiveEl.textContent = String(activeCount);

    // Pending claims needing review by current user (as finder)
    const myReportIds = new Set(
      state.items.filter((i) => i.finderId === user.id && i.status === "active").map((i) => i.id)
    );
    const pendingReviewsCount = state.claims.filter(
      (c) => c.status === "pending" && myReportIds.has(c.itemId)
    ).length;
    const pendingBadge = document.getElementById("nav-pending-reviews");
    pendingBadge.textContent = String(pendingReviewsCount);
    pendingBadge.hidden = pendingReviewsCount === 0;

    // Current user's claims count
    const myClaimsCount = state.claims.filter((c) => c.claimantId === user.id).length;
    const claimsBadge = document.getElementById("nav-claims-count");
    claimsBadge.textContent = String(myClaimsCount);
    claimsBadge.hidden = myClaimsCount === 0;

    // Moderator-only All Users navigation visibility
    const modUsersNav = document.getElementById("nav-item-mod-users");
    const modUsersCount = document.getElementById("nav-users-count");
    const isMod = canRemoveListings(user);
    if (modUsersNav) {
      modUsersNav.hidden = !isMod;
    }
    if (modUsersCount) {
      const directoryList =
        Array.isArray(ui.modUsersDirectory) && ui.modUsersDirectory.length > 0
          ? ui.modUsersDirectory
          : getUsersList();
      modUsersCount.textContent = String(directoryList.length);
    }

    renderNotifications();
  }

  function renderNotifications() {
    const visible = getVisibleNotifications();
    const unreadCount = visible.filter((n) => !n.read).length;

    const badge = document.getElementById("notif-badge");
    badge.textContent = unreadCount > 9 ? "9+" : String(unreadCount);
    badge.hidden = unreadCount === 0;

    const listEl = document.getElementById("notifications-list");
    const emptyEl = document.getElementById("notifications-empty");

    if (visible.length === 0) {
      listEl.innerHTML = "";
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    listEl.innerHTML = visible
      .map((notif) => {
        const hasAction = Boolean(notif.targetView);
        return `
          <article class="notif-item ${notif.read ? "" : "is-unread"}" data-notif-id="${escapeHtml(notif.id)}">
            <div class="notif-item-head">
              <span class="notif-item-type">${escapeHtml(notif.type)}</span>
              <span class="notif-item-time">${escapeHtml(formatRelativeTime(notif.timestamp))}</span>
            </div>
            <p class="notif-item-msg">${escapeHtml(notif.message)}</p>
            ${
              hasAction
                ? `<button type="button" class="btn-link notif-item-action" data-action="open-notification" data-notif-id="${escapeHtml(notif.id)}">View details &rarr;</button>`
                : ""
            }
          </article>
        `;
      })
      .join("");
  }

  /* ------------------------------------------------------------------------
     Shared Item Card Builder (Public Info Only — Never Exposes Private Data)
     ------------------------------------------------------------------------ */
  function buildItemCardHtml(item) {
    const isRecovered = item.status === "recovered";
    const isLostAlert = item.listingType === "lost";
    const custodyClass = isLostAlert ? "badge-lost-alert" : getCustodyBadgeClass(item.custodyStatus);
    const custodyLabel = isLostAlert ? "Lost Item Alert" : getCustodyShortLabel(item.custodyStatus);
    const locationLine = item.locationDetail
      ? `${item.zone} — ${item.locationDetail}`
      : item.zone;
    const dateVerb = isLostAlert ? "Lost" : "Found";

    return `
      <article class="item-card ${isRecovered ? "is-recovered" : ""}">
        <div class="item-card-top">
          <div class="item-card-header">
            <div class="item-cat-icon" aria-hidden="true">${getCategoryIconSvg(item.category)}</div>
            <div>
              <h3 class="item-card-title">${escapeHtml(item.title)}</h3>
              <span class="item-card-id">${escapeHtml(item.id)} &middot; ${escapeHtml(item.category)}</span>
            </div>
          </div>
          ${
            isRecovered
              ? '<span class="badge badge-status-recovered">Recovered</span>'
              : '<span class="badge badge-status-active">Active</span>'
          }
        </div>

        <div class="item-card-badges">
          <span class="badge ${custodyClass}">${escapeHtml(custodyLabel)}</span>
        </div>

        <p class="item-card-desc">${escapeHtml(item.description)}</p>

        <div class="item-card-meta">
          <div class="meta-row">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
            <span>${escapeHtml(locationLine)}</span>
          </div>
          <div class="meta-row">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
            <span>${dateVerb} ${escapeHtml(formatDisplayDate(item.dateFound))}</span>
          </div>
        </div>

        <div class="item-card-footer">
          <span class="item-date-label">Reported ${escapeHtml(formatDisplayDate(item.reportedAt))}</span>
          <div style="display: flex; align-items: center; gap: 6px;">
            ${
              canRemoveListings()
                ? `<button type="button" class="btn btn-danger btn-sm" data-action="delete-item" data-item-id="${escapeHtml(item.id)}" title="Remove listing and all related claims &amp; notifications">Remove</button>`
                : ""
            }
            <button type="button" class="btn btn-secondary btn-sm" data-action="view-item" data-item-id="${escapeHtml(item.id)}">
              View Details
            </button>
          </div>
        </div>
      </article>
    `;
  }

  /* ------------------------------------------------------------------------
     VIEW 1: Home Dashboard
     ------------------------------------------------------------------------ */
  function renderHomeDashboard() {
    updateZoneFilters();
    
    const user = getCurrentUser();
    document.getElementById("home-welcome-name").textContent = user.name;

    const totalReports = state.items.length;
    const recoveredItems = state.items.filter((i) => i.status === "recovered").length;
    const activeListings = state.items.filter((i) => i.status === "active").length;

    document.getElementById("stat-total-reports").textContent = String(totalReports);
    document.getElementById("stat-active-listings").textContent = String(activeListings);
    document.getElementById("stat-recovered-items").textContent = String(recoveredItems);

    const recentActive = state.items
      .filter((i) => i.status === "active")
      .sort((a, b) => new Date(b.reportedAt) - new Date(a.reportedAt))
      .slice(0, 6);

    const gridEl = document.getElementById("home-recent-items");
    const emptyEl = document.getElementById("home-recent-empty");

    if (recentActive.length === 0) {
      gridEl.innerHTML = "";
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    gridEl.innerHTML = recentActive.map(buildItemCardHtml).join("");
  }

  /* ------------------------------------------------------------------------
     VIEW 2: Browse & Search Items
     ------------------------------------------------------------------------ */
  function updateZoneFilters() {
    const allItemZones = [...new Set(state.items.map((item) => item.zone).filter(Boolean))];
    const standardZones = [
      "Library", "Science Block", "Cafeteria", "Main Gate",
      "Sports Complex", "Engineering Block", "Lecture Hall",
      "Admin Block", "Hostel Area"
    ];

    const customOnly = allItemZones.filter((z) => !standardZones.includes(z));

    const zoneSelects = [
      document.getElementById("browse-zone"),
      document.getElementById("home-zone-filter"),
      document.getElementById("report-zone")
    ];

    zoneSelects.forEach((select) => {
      if (!select) return;
      const currentValue = select.value;
      const isReportZone = select.id === "report-zone";

      let options = isReportZone
        ? '<option value="">Select campus zone</option>'
        : '<option value="">All Campus Zones</option>';

      standardZones.forEach((zone) => {
        options += `<option value="${escapeHtml(zone)}">${escapeHtml(zone)}</option>`;
      });

      customOnly.forEach((zone) => {
        options += `<option value="${escapeHtml(zone)}">${escapeHtml(zone)}</option>`;
      });

      if (isReportZone) {
        options += '<option value="__other__">Other (Custom Place)</option>';
      }

      select.innerHTML = options;
      if ([...select.options].some((opt) => opt.value === currentValue)) {
        select.value = currentValue;
      }
    });
  }

  function getFilteredBrowseItems() {
    const query = document.getElementById("browse-search").value.trim().toLowerCase();
    const category = document.getElementById("browse-category").value;
    const zone = document.getElementById("browse-zone").value;
    const custody = document.getElementById("browse-custody").value;
    const typeEl = document.getElementById("browse-type");
    const postType = typeEl ? typeEl.value : "";
    const status = document.getElementById("browse-status").value;

    return state.items
      .filter((item) => {
        const itemType = item.listingType === "lost" ? "lost" : "found";
        if (status !== "all" && item.status !== status) return false;
        if (postType && itemType !== postType) return false;
        if (category && item.category !== category) return false;
        if (zone && item.zone !== zone) return false;
        if (custody && item.custodyStatus !== custody) return false;

        if (query) {
          const haystack = [
            item.id,
            item.title,
            item.category,
            item.description,
            item.zone,
            item.locationDetail,
            item.custodyStatus
          ]
            .join(" ")
            .toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.reportedAt) - new Date(a.reportedAt));
  }

  function renderBrowseItems() {
    updateZoneFilters();

    const filtered = getFilteredBrowseItems();

    const countEl = document.getElementById("browse-results-count");
    countEl.textContent = `Showing ${filtered.length} ${filtered.length === 1 ? "item" : "items"}`;

    const gridEl = document.getElementById("browse-items-grid");
    const emptyEl = document.getElementById("browse-empty-state");

    if (filtered.length === 0) {
      gridEl.innerHTML = "";
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    gridEl.innerHTML = filtered.map(buildItemCardHtml).join("");
  }

  function clearBrowseFilters() {
    document.getElementById("browse-search").value = "";
    document.getElementById("browse-category").value = "";
    document.getElementById("browse-zone").value = "";
    document.getElementById("browse-custody").value = "";
    const typeEl = document.getElementById("browse-type");
    if (typeEl) typeEl.value = "";
    document.getElementById("browse-status").value = "active";
    renderBrowseItems();
  }

  function exportItemsCsv() {
    const items = getFilteredBrowseItems();
    if (!items.length) {
      showToast("No listings match the current filters to export.", "info");
      return;
    }

    const headers = [
      "ID",
      "Type",
      "Title",
      "Category",
      "Status",
      "Custody",
      "Campus Zone",
      "Location Detail",
      "Description",
      "Reported Date",
      "Finder Name"
    ];

    const rows = items.map((item) => [
      item.id || "",
      item.listingType === "lost" ? "Lost Alert" : "Found Item",
      item.title || "",
      item.category || "",
      item.status || "",
      item.custodyStatus || "",
      item.zone || "",
      item.locationDetail || "",
      item.description || "",
      formatDisplayDate(item.reportedAt),
      item.finderName || ""
    ]);

    downloadCsv(`findit-listings-${getTodayIsoDate()}.csv`, headers, rows);
    showToast(`Exported ${items.length} ${items.length === 1 ? "listing" : "listings"} to CSV.`, "success");
  }

  /* ------------------------------------------------------------------------
     VIEW 3: Report Found Item
     ------------------------------------------------------------------------ */
  function prepareReportFormDefaults() {
    const dateInput = document.getElementById("report-date");
    if (dateInput && !dateInput.value) {
      dateInput.value = getTodayIsoDate();
    }
    dateInput.max = getTodayIsoDate();
  }

  function setFieldError(inputId, errorId, message) {
    const inputEl = inputId ? document.getElementById(inputId) : null;
    const errorEl = document.getElementById(errorId);
    if (errorEl) errorEl.textContent = message || "";
    if (inputEl) {
      inputEl.classList.toggle("is-invalid", Boolean(message));
    }
  }

  function clearReportFormErrors() {
    setFieldError("report-title", "err-report-title", "");
    setFieldError("report-category", "err-report-category", "");
    setFieldError("report-zone", "err-report-zone", "");
    setFieldError("report-custom-zone", "err-report-custom-zone", "");
    setFieldError("report-description", "err-report-description", "");
    setFieldError("report-date", "err-report-date", "");
    setFieldError(null, "err-report-custody", "");
    setFieldError("report-secret-question", "err-report-question", "");
    setFieldError("report-secret-answer", "err-report-answer", "");
  }

  function hasReportFormDraft() {
    const ids = [
      "report-title",
      "report-category",
      "report-zone",
      "report-custom-zone",
      "report-description",
      "report-location-detail",
      "report-secret-question",
      "report-secret-answer",
      "report-handover-note"
    ];
    if (ui.pendingPhotoDataUrl) return true;
    return ids.some((id) => {
      const el = document.getElementById(id);
      return Boolean(el && String(el.value || "").trim());
    });
  }

  function setReportListingType(listingType = "found") {
    const mode = listingType === "lost" ? "lost" : "found";
    ui.reportListingType = mode;

    document.querySelectorAll("[data-report-type]").forEach((btn) => {
      const active = btn.dataset.reportType === mode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    const isLost = mode === "lost";
    const headingEl = document.getElementById("report-heading");
    const dateLabelEl = document.getElementById("report-date-label");
    const titleLabelEl = document.getElementById("report-title-label");
    const hintEl = document.getElementById("report-section1-hint");
    const custodySec = document.getElementById("report-custody-section");
    const verifySec = document.getElementById("report-verification-section");
    const submitBtn = document.getElementById("btn-report-submit");

    if (headingEl) headingEl.textContent = isLost ? "Post Lost Item Alert" : "Report Found Item";
    if (dateLabelEl) dateLabelEl.textContent = isLost ? "Date Lost" : "Date Found";
    if (titleLabelEl) {
      titleLabelEl.innerHTML = isLost
        ? 'Missing Item Title <span class="required-mark" aria-hidden="true">*</span>'
        : 'Vague Public Title <span class="label-hint">(Hide brand/marks)</span>';
    }
    if (hintEl) {
      hintEl.textContent = isLost
        ? "Let students and guard booths know what you lost so finders can spot matches immediately."
        : "Visible on the campus noticeboard. Hide brand names, serial numbers, or personal marks so only the real owner can identify the item.";
    }
    if (custodySec) custodySec.hidden = isLost;
    if (verifySec) verifySec.hidden = isLost;
    if (submitBtn) submitBtn.textContent = isLost ? "Post Lost Item Alert" : "Submit Found Item";
    clearReportFormErrors();
  }

  function resetReportForm() {
    const form = document.getElementById("report-form");
    form.reset();
    clearReportFormErrors();
    clearPendingPhoto();
    document.getElementById("report-date").value = getTodayIsoDate();
    const customZoneGroup = document.getElementById("report-custom-zone-group");
    if (customZoneGroup) customZoneGroup.hidden = true;
    setReportListingType("found");
  }

  function clearPendingPhoto() {
    ui.pendingPhotoDataUrl = "";
    const fileInput = document.getElementById("report-photo");
    const wrap = document.getElementById("report-photo-preview-wrap");
    const preview = document.getElementById("report-photo-preview");
    if (fileInput) fileInput.value = "";
    if (preview) preview.src = "";
    if (wrap) wrap.hidden = true;
  }

  function handlePhotoSelection(file) {
    if (!file) {
      clearPendingPhoto();
      return;
    }
    if (!file.type || !file.type.startsWith("image/")) {
      showToast("Please select a valid image file (PNG, JPG, WebP).", "warning");
      clearPendingPhoto();
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          if (width > MAX_PHOTO_DIMENSION || height > MAX_PHOTO_DIMENSION) {
            const ratio = Math.min(MAX_PHOTO_DIMENSION / width, MAX_PHOTO_DIMENSION / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);

          const compressedDataUrl = canvas.toDataURL("image/jpeg", PHOTO_QUALITY);
          ui.pendingPhotoDataUrl = compressedDataUrl;

          const preview = document.getElementById("report-photo-preview");
          const wrap = document.getElementById("report-photo-preview-wrap");
          preview.src = compressedDataUrl;
          wrap.hidden = false;
        } catch (err) {
          showToast("Could not process image. You can still submit without a photo.", "warning");
          clearPendingPhoto();
        }
      };
      img.onerror = () => {
        showToast("Could not read the selected image file.", "warning");
        clearPendingPhoto();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  async function handleReportSubmit(event) {
    event.preventDefault();
    clearReportFormErrors();

    const title = document.getElementById("report-title").value.trim();
    const category = document.getElementById("report-category").value;
    let zone = document.getElementById("report-zone").value;
    const customZone = document.getElementById("report-custom-zone").value.trim();
    const description = document.getElementById("report-description").value.trim();
    const dateFound = document.getElementById("report-date").value;
    const locationDetail = document.getElementById("report-location-detail").value.trim();
    const custodyRadio = document.querySelector('input[name="custodyStatus"]:checked');
    const custodyStatus = custodyRadio ? custodyRadio.value : "";
    const secretQuestion = document.getElementById("report-secret-question").value.trim();
    const secretAnswer = document.getElementById("report-secret-answer").value.trim();
    const handoverNote = document.getElementById("report-handover-note").value.trim();

    // Handle custom zone
    if (zone === "__other__") {
      if (!customZone) {
        setFieldError("report-custom-zone", "err-report-custom-zone", "Please enter a custom campus place.");
        document.getElementById("report-custom-zone").focus();
        showToast("Please complete all required fields before submitting.", "warning");
        return;
      }
      zone = customZone;
    }

    let firstInvalidId = null;

    if (title.length < 3) {
      setFieldError("report-title", "err-report-title", "Enter a public item title (at least 3 characters).");
      firstInvalidId = firstInvalidId || "report-title";
    }
    if (!category) {
      setFieldError("report-category", "err-report-category", "Please select a category.");
      firstInvalidId = firstInvalidId || "report-category";
    }
    if (!zone) {
      setFieldError("report-zone", "err-report-zone", "Please select the campus zone.");
      firstInvalidId = firstInvalidId || "report-zone";
    }
    if (description.length < 10) {
      setFieldError(
        "report-description",
        "err-report-description",
        "Provide a brief general description (at least 10 characters)."
      );
      firstInvalidId = firstInvalidId || "report-description";
    }
    if (!dateFound) {
      setFieldError("report-date", "err-report-date", "Select the date the item was found.");
      firstInvalidId = firstInvalidId || "report-date";
    } else if (dateFound > getTodayIsoDate()) {
      setFieldError("report-date", "err-report-date", "Date found cannot be in the future.");
      firstInvalidId = firstInvalidId || "report-date";
    }
    const listingType = ui.reportListingType === "lost" ? "lost" : "found";
    const isLostAlert = listingType === "lost";

    if (!isLostAlert) {
      if (!custodyStatus) {
        setFieldError(null, "err-report-custody", "Select the item's current custody status.");
      }
      if (secretQuestion.length < 5) {
        setFieldError(
          "report-secret-question",
          "err-report-question",
          "Enter a verification question only the real owner can answer."
        );
        firstInvalidId = firstInvalidId || "report-secret-question";
      }
      if (secretAnswer.length < 1) {
        setFieldError(
          "report-secret-answer",
          "err-report-answer",
          "Enter the private expected answer for your review."
        );
        firstInvalidId = firstInvalidId || "report-secret-answer";
      }
    }

    if (firstInvalidId || (!isLostAlert && !custodyStatus)) {
      if (firstInvalidId) {
        document.getElementById(firstInvalidId).focus();
      }
      showToast("Please complete all required fields before submitting.", "warning");
      return;
    }

    const user = getCurrentUser();
    const effectiveCustody = isLostAlert ? "Lost Item Alert" : custodyStatus;
    const effectiveHandoverNote = isLostAlert
      ? ""
      : handoverNote ||
        (custodyStatus === "At Specific Guard Booth"
          ? `Collect at ${locationDetail || `${zone} Guard Booth`} with campus ID.`
          : `Private meetup arranged in ${zone}.`);

    openConfirmModal({
      title: isLostAlert ? "Post Lost Item Alert?" : "Publish Found Item Report?",
      message: isLostAlert
        ? `Are you sure you want to publish a Lost Item Alert for "${title}" in ${zone}?`
        : `Are you sure you want to publish "${title}" (${custodyStatus}) to the campus board? Your secret verification answer stays hidden.`,
      confirmLabel: isLostAlert ? "Post Alert" : "Publish Report",
      danger: false,
      onConfirm: async () => {
        const api = getApiClient();
        const reportForm = document.getElementById("report-form");
        const submitBtn = reportForm ? reportForm.querySelector('button[type="submit"]') : null;

        if (backendConnected && api && api.createItem) {
          if (submitBtn) submitBtn.disabled = true;
          try {
            const res = await api.createItem({
              title,
              category,
              description,
              zone,
              locationDetail,
              dateFound,
              custodyStatus: effectiveCustody,
              listingType,
              finderId: user.id,
              finderName: user.name,
              secretQuestion: isLostAlert ? "" : secretQuestion,
              secretAnswer: isLostAlert ? "" : secretAnswer,
              handoverNote: effectiveHandoverNote,
              privatePhoto: isLostAlert ? "" : ui.pendingPhotoDataUrl
            });
            const createdItem = res && res.data ? res.data : null;
            if (createdItem) {
              state.items.unshift(createdItem);
              persistState();
            }
            await refreshNotificationsFromBackend();
            resetReportForm();
            showToast(
              `${isLostAlert ? "Lost Alert" : "Report"} ${createdItem ? createdItem.id : ""} submitted!`,
              "success"
            );
            navigateTo("my-reports");
          } catch (err) {
            showToast(err.message || "Failed to submit report to server.", "error");
          } finally {
            if (submitBtn) submitBtn.disabled = false;
          }
          return;
        }

        const newItem = {
          id: generateUniqueId("ITM", state.items),
          title,
          category,
          description,
          zone,
          locationDetail,
          dateFound,
          reportedAt: new Date().toISOString(),
          custodyStatus: effectiveCustody,
          status: "active",
          listingType,
          finderId: user.id,
          finderName: user.name,
          secretQuestion: isLostAlert ? "" : secretQuestion,
          secretAnswer: isLostAlert ? "" : secretAnswer,
          handoverNote: effectiveHandoverNote,
          privatePhoto: isLostAlert ? "" : ui.pendingPhotoDataUrl,
          recoveredAt: null
        };

        state.items.unshift(newItem);
        const saved = persistState();
        if (!saved) {
          state.items.shift();
          return;
        }

        addNotification({
          type: isLostAlert ? "Lost Alert Posted" : "Report Submitted",
          message: isLostAlert
            ? `Lost item alert "${newItem.title}" (${newItem.id}) is now active on the campus noticeboard.`
            : `Found item "${newItem.title}" (${newItem.id}) is now live on the campus noticeboard.`,
          targetView: "my-reports",
          targetId: newItem.id,
          audienceUserId: user.id
        });

        if (!isLostAlert) {
          state.items
            .filter(
              (other) =>
                other.status === "active" &&
                other.listingType === "lost" &&
                other.finderId !== user.id &&
                String(other.category || "").toLowerCase() === String(category).toLowerCase() &&
                String(other.zone || "").toLowerCase() === String(zone).toLowerCase()
            )
            .forEach((lostMatch) => {
              addNotification({
                type: "Potential Match Found",
                message: `A newly found "${newItem.title}" (${newItem.id}) in ${zone} matches your lost alert "${lostMatch.title}".`,
                targetView: "item-detail",
                targetId: newItem.id,
                audienceUserId: lostMatch.finderId
              });
            });
        }

        resetReportForm();
        showToast(
          `${isLostAlert ? "Lost Alert" : "Report"} ${newItem.id} submitted!`,
          "success"
        );
        navigateTo("my-reports");
      }
    });
  }

  /* ------------------------------------------------------------------------
     VIEW 4: Item Details & Ownership Verification Gate (Public Only)
     ------------------------------------------------------------------------ */
  function renderItemDetailView() {
    const item = getItemById(ui.selectedItemId);
    if (!item) {
      showToast("Item could not be found.", "warning");
      navigateTo("browse");
      return;
    }

    const user = getCurrentUser();
    const isRecovered = item.status === "recovered";
    const isFinder = item.finderId === user.id;
    const itemClaims = getClaimsForItem(item.id);
    const userClaims = itemClaims.filter((c) => c.claimantId === user.id);
    const latestUserClaim = userClaims[0] || null;
    const approvedClaim = itemClaims.find((c) => c.status === "approved") || null;

    // Back link label
    const backBtn = document.getElementById("btn-detail-back");
    const backLabels = {
      home: "← Back to Home Dashboard",
      browse: "← Back to Browse Items",
      "my-reports": "← Back to My Reports",
      "my-claims": "← Back to My Claims"
    };
    backBtn.textContent = backLabels[ui.previousView] || "← Back to Browse Items";

    const copyLinkBtn = document.getElementById("btn-detail-copy-link");
    if (copyLinkBtn) {
      copyLinkBtn.dataset.itemId = item.id;
    }

    const editBtn = document.getElementById("btn-detail-edit-item");
    if (editBtn) {
      const canEdit = !isRecovered && (isFinder || canRemoveListings(user));
      editBtn.hidden = !canEdit;
      editBtn.dataset.itemId = item.id;
    }

    const deleteBtn = document.getElementById("btn-detail-delete");
    if (deleteBtn) {
      const canDelete = canRemoveListings(user);
      deleteBtn.hidden = !canDelete;
      deleteBtn.dataset.itemId = item.id;
    }

    const isLostAlert = item.listingType === "lost";

    // Public item details (NEVER display secretAnswer or privatePhoto here)
    document.getElementById("detail-title").textContent = item.title;
    const statusBadge = document.getElementById("detail-status-badge");
    statusBadge.textContent = isRecovered ? "Recovered" : isLostAlert ? "Lost Alert" : "Active";
    statusBadge.className = `badge ${
      isRecovered ? "badge-status-recovered" : isLostAlert ? "badge-lost-alert" : "badge-status-active"
    }`;

    document.getElementById("detail-meta-line").textContent =
      `${item.id} · ${item.category} · Reported ${formatDisplayDate(item.reportedAt)}`;

    document.getElementById("detail-photo-indicator").textContent = isLostAlert
      ? "Lost item alert posted by the owner looking for their belonging."
      : item.privatePhoto
        ? "A private photo is attached and remains locked until the finder approves your claim."
        : "No public photo is displayed. Identifying marks stay hidden behind verification.";

    const custodyBadge = document.getElementById("detail-custody-badge");
    custodyBadge.textContent = isLostAlert ? "Lost Item Alert" : item.custodyStatus;
    custodyBadge.className = `badge ${
      isLostAlert ? "badge-lost-alert" : getCustodyBadgeClass(item.custodyStatus)
    }`;

    document.getElementById("detail-zone").textContent = item.locationDetail
      ? `${item.zone} (${item.locationDetail})`
      : item.zone;
    document.getElementById("detail-category").textContent = item.category;
    document.getElementById("detail-date").textContent = formatDisplayDate(item.dateFound);
    document.getElementById("detail-description").textContent = item.description;

    // Reset verification form state
    const claimIntro = document.getElementById("detail-claim-intro");
    const claimForm = document.getElementById("claim-form");
    const statusBox = document.getElementById("detail-claim-status-box");
    const calloutTitle = document.getElementById("detail-callout-title");
    const calloutText = document.getElementById("detail-callout-text");
    const calloutActions = document.getElementById("detail-callout-actions");
    const ownerCodeBox = document.getElementById("detail-owner-handover-box");
    const finderVerifyForm = document.getElementById("detail-finder-handover-form");
    const finderCodeInput = document.getElementById("detail-handover-code-input");

    claimForm.reset();
    setFieldError("claim-answer-input", "err-claim-answer", "");
    setFieldError("detail-handover-code-input", "err-detail-handover-code", "");
    claimForm.hidden = true;
    claimIntro.hidden = true;
    statusBox.hidden = true;
    statusBox.className = "status-callout";
    calloutActions.innerHTML = "";
    if (ownerCodeBox) ownerCodeBox.hidden = true;
    if (finderVerifyForm) {
      finderVerifyForm.hidden = true;
      finderVerifyForm.dataset.itemId = item.id;
      if (finderCodeInput) finderCodeInput.value = "";
    }

    document.getElementById("verify-question-text").textContent = item.secretQuestion || "";

    // Determine right-column state
    if (isRecovered) {
      statusBox.hidden = false;
      statusBox.classList.add("is-success");
      calloutTitle.textContent = isLostAlert ? "Lost Item Found & Closed" : "Item Already Recovered";
      calloutText.textContent = `This item was safely returned and closed on ${formatDisplayDate(
        item.recoveredAt || item.reportedAt
      )}.`;
      calloutActions.innerHTML =
        '<button type="button" class="btn btn-secondary btn-sm" data-nav="browse">Browse Active Listings</button>';
      return;
    }

    if (isLostAlert) {
      statusBox.hidden = false;
      statusBox.classList.add("is-warning");
      calloutTitle.textContent = isFinder ? "Your Lost Item Alert Is Live" : "Owner Is Looking for This Item";
      calloutText.textContent = isFinder
        ? "Students will be alerted when matching found items are posted in this category and zone."
        : `If you found something matching "${item.title}" in ${item.zone}, report it under Found Items so the owner is matched privately.`;
      calloutActions.innerHTML = isFinder
        ? `<button type="button" class="btn btn-primary btn-sm" data-action="resolve-lost" data-item-id="${escapeHtml(item.id)}">Mark as Found / Resolved</button>`
        : '<button type="button" class="btn btn-primary btn-sm" data-nav="report">Report Found Item</button>';
      return;
    }

    if (isFinder) {
      statusBox.hidden = false;
      statusBox.classList.add("is-info");
      calloutTitle.textContent = "You Reported This Item";
      const pendingCount = itemClaims.filter((c) => c.status === "pending").length;
      calloutText.textContent = approvedClaim
        ? `Claim ${approvedClaim.id} by ${approvedClaim.claimantName} is approved. Enter the owner's 6-digit handover code below when returning the item.`
        : pendingCount > 0
          ? `There ${pendingCount === 1 ? "is 1 pending claim" : `are ${pendingCount} pending claims`} waiting for your review.`
          : "You cannot claim your own found-item report. Manage or review claims for this item in My Reports.";

      const buttons = [];
      if (pendingCount > 0) {
        const firstPending = itemClaims.find((c) => c.status === "pending");
        buttons.push(
          `<button type="button" class="btn btn-primary btn-sm" data-action="review-claim" data-claim-id="${escapeHtml(firstPending.id)}">Review Pending Claim</button>`
        );
      }
      if (approvedClaim) {
        buttons.push(
          `<button type="button" class="btn btn-success btn-sm" data-action="open-handover" data-claim-id="${escapeHtml(approvedClaim.id)}">Open Verified Handover</button>`
        );
        if (finderVerifyForm) {
          finderVerifyForm.hidden = false;
          finderVerifyForm.dataset.itemId = item.id;
        }
      }
      buttons.push('<button type="button" class="btn btn-secondary btn-sm" data-nav="my-reports">Go to My Reports</button>');
      calloutActions.innerHTML = buttons.join("");
      return;
    }

    if (latestUserClaim && latestUserClaim.status === "approved") {
      statusBox.hidden = false;
      statusBox.classList.add("is-success");
      calloutTitle.textContent = "Your Claim Is Approved";
      calloutText.textContent =
        "The finder verified your ownership. Share the 6-digit handover code below with the finder when collecting your item.";
      calloutActions.innerHTML = `
        <button type="button" class="btn btn-success btn-sm" data-action="open-handover" data-claim-id="${escapeHtml(latestUserClaim.id)}">View Handover Details</button>
        <button type="button" class="btn btn-secondary btn-sm" data-nav="my-claims">Go to My Claims</button>
      `;

      const code = getClaimHandoverCode(latestUserClaim);
      if (ownerCodeBox && code) {
        ownerCodeBox.hidden = false;
        document.getElementById("detail-owner-handover-code").textContent = code;
        document.getElementById("btn-detail-copy-code").dataset.copyText = code;
        const h = latestUserClaim.handover;
        const pickupText = h
          ? `Pickup: ${h.pickupLocation} · ${formatDisplayDate(h.date)} at ${h.time}`
          : "Open Handover Details for pickup location and time.";
        document.getElementById("detail-owner-pickup-summary").textContent = pickupText;
      }
      return;
    }

    if (latestUserClaim && latestUserClaim.status === "pending") {
      statusBox.hidden = false;
      statusBox.classList.add("is-warning");
      calloutTitle.textContent = "Claim Submitted — Pending Finder Review";
      calloutText.textContent = `Claim ${latestUserClaim.id} is awaiting review by the finder. Pickup details will unlock once approved.`;
      calloutActions.innerHTML =
        '<button type="button" class="btn btn-secondary btn-sm" data-nav="my-claims">View in My Claims</button>';
      return;
    }

    if (approvedClaim && approvedClaim.claimantId !== user.id) {
      statusBox.hidden = false;
      statusBox.classList.add("is-info");
      calloutTitle.textContent = "Handover In Progress";
      calloutText.textContent =
        "Another student's ownership claim has already been approved for this item and is currently awaiting pickup.";
      calloutActions.innerHTML =
        '<button type="button" class="btn btn-secondary btn-sm" data-nav="browse">Back to Browse Items</button>';
      return;
    }

    // Eligible to claim (including if a previous claim by this user was rejected)
    claimIntro.hidden = false;
    if (latestUserClaim && latestUserClaim.status === "rejected") {
      statusBox.hidden = false;
      statusBox.classList.add("is-danger");
      calloutTitle.textContent = "Previous Claim Not Approved";
      calloutText.textContent =
        "Your earlier verification answer was not accepted. If you genuinely own this item, you may submit a clearer answer below.";
    }
  }

  function handleDeleteItem(itemId) {
    const user = getCurrentUser();
    if (!canRemoveListings(user)) {
      showToast("Only the mod account can remove listings.", "warning");
      return;
    }

    const item = getItemById(itemId);
    if (!item) {
      showToast("Listing not found.", "warning");
      return;
    }

    const relatedClaims = state.claims.filter((c) => c.itemId === item.id);
    const relatedClaimIds = new Set(relatedClaims.map((c) => c.id));

    openConfirmModal({
      title: "Remove Listing & Related Data?",
      message: `Permanently remove "${item.title}" (${item.id}) along with ${relatedClaims.length} related ${relatedClaims.length === 1 ? "claim" : "claims"} and all associated notifications? This cannot be undone.`,
      confirmLabel: "Remove Listing",
      danger: true,
      onConfirm: async () => {
        const api = getApiClient();
        if (backendConnected && api && api.deleteItem) {
          try {
            await api.deleteItem(item.id, user.id);
          } catch (err) {
            showToast(err.message || "Failed to remove listing from server.", "error");
            return;
          }
        }

        state.items = state.items.filter((entry) => entry.id !== item.id);
        state.claims = state.claims.filter((claim) => claim.itemId !== item.id);
        state.notifications = state.notifications.filter((notif) => {
          if (notif.targetId === item.id) return false;
          if (notif.targetId && relatedClaimIds.has(notif.targetId)) return false;
          if (typeof notif.message === "string" && notif.message.includes(item.id)) return false;
          return true;
        });

        persistState();
        if (backendConnected) {
          await refreshNotificationsFromBackend();
        }

        if (ui.selectedItemId === item.id) ui.selectedItemId = null;
        if (ui.selectedClaimId && relatedClaimIds.has(ui.selectedClaimId)) {
          ui.selectedClaimId = null;
        }

        showToast(
          `Removed "${item.title}" (${item.id}) and all related claims & notifications.`,
          "success"
        );

        if (
          ui.activeView === "item-detail" ||
          ui.activeView === "review-claim" ||
          ui.activeView === "handover"
        ) {
          navigateTo("browse");
        } else {
          renderActiveView();
        }
      }
    });
  }

  async function handleClaimSubmit(event) {
    event.preventDefault();
    setFieldError("claim-answer-input", "err-claim-answer", "");

    const item = getItemById(ui.selectedItemId);
    const user = getCurrentUser();

    if (!item || item.status !== "active") {
      showToast("This item is no longer available for claims.", "warning");
      renderItemDetailView();
      return;
    }
    if (item.finderId === user.id) {
      showToast("You cannot submit a claim on an item you reported.", "warning");
      return;
    }

    const existingPending = state.claims.find(
      (c) => c.itemId === item.id && c.claimantId === user.id && c.status === "pending"
    );
    if (existingPending) {
      showToast("You already have a pending claim on this item.", "warning");
      renderItemDetailView();
      return;
    }

    const answer = document.getElementById("claim-answer-input").value.trim();
    const note = document.getElementById("claim-note-input").value.trim();

    if (answer.length < 1) {
      setFieldError(
        "claim-answer-input",
        "err-claim-answer",
        "Please enter an answer to the finder's secret question."
      );
      document.getElementById("claim-answer-input").focus();
      return;
    }

    openConfirmModal({
      title: "Submit Ownership Claim?",
      message: `Are you sure you want to submit this ownership answer for "${item.title}"? The finder will review it privately.`,
      confirmLabel: "Submit Claim",
      danger: false,
      onConfirm: async () => {
        const api = getApiClient();
        const claimForm = document.getElementById("claim-form");
        const submitBtn = claimForm ? claimForm.querySelector('button[type="submit"]') : null;

        if (backendConnected && api && api.createClaim) {
          if (submitBtn) submitBtn.disabled = true;
          try {
            const res = await api.createClaim({
              itemId: item.id,
              claimantId: user.id,
              claimantName: user.name,
              answer,
              note
            });
            const createdClaim = res && res.data ? res.data : null;
            if (createdClaim) {
              state.claims.unshift(createdClaim);
              persistState();
            }
            await refreshNotificationsFromBackend();
            showToast(
              `Claim ${createdClaim ? createdClaim.id : ""} submitted! Track its status in My Claims.`,
              "success"
            );
            navigateTo("my-claims");
          } catch (err) {
            showToast(err.message || "Failed to submit ownership claim.", "error");
          } finally {
            if (submitBtn) submitBtn.disabled = false;
          }
          return;
        }

        const newClaim = {
          id: generateUniqueId("CLM", state.claims),
          itemId: item.id,
          claimantId: user.id,
          claimantName: user.name,
          answer,
          note,
          status: "pending",
          createdAt: new Date().toISOString(),
          reviewedAt: null,
          handover: null
        };

        state.claims.unshift(newClaim);
        persistState();

        // Notify finder about incoming claim
        addNotification({
          type: "New Ownership Claim",
          message: `${user.name} submitted claim ${newClaim.id} for "${item.title}" (${item.id}).`,
          targetView: "review-claim",
          targetId: newClaim.id,
          audienceUserId: item.finderId
        });

        // Notify claimant as confirmation
        addNotification({
          type: "Claim Submitted",
          message: `Your claim ${newClaim.id} for "${item.title}" was sent to the finder for verification.`,
          targetView: "my-claims",
          targetId: newClaim.id,
          audienceUserId: user.id
        });

        showToast(`Claim ${newClaim.id} submitted! Track its status in My Claims.`, "success");
        navigateTo("my-claims");
      }
    });
  }

  /* ------------------------------------------------------------------------
     VIEW 5: Review Ownership Claim (Finder-Side)
     ------------------------------------------------------------------------ */
  function clearReviewFormErrors() {
    setFieldError("review-pickup-location", "err-review-pickup", "");
    setFieldError("review-handover-date", "err-review-date", "");
    setFieldError("review-handover-time", "err-review-time", "");
    setFieldError("review-handover-instructions", "err-review-instructions", "");
  }

  function renderReviewClaimView() {
    const claim = getClaimById(ui.selectedClaimId);
    const item = claim ? getItemById(claim.itemId) : null;
    const user = getCurrentUser();

    if (!claim || !item) {
      showToast("Claim record could not be found.", "warning");
      navigateTo("my-reports");
      return;
    }

    if (item.finderId !== user.id) {
      showToast("Only the finder who reported this item can review its ownership claims.", "warning");
      navigateTo("my-reports");
      return;
    }

    clearReviewFormErrors();

    const statusBadge = document.getElementById("review-claim-status-badge");
    statusBadge.textContent = getClaimStatusLabel(claim.status);
    statusBadge.className = `badge ${getClaimBadgeClass(claim.status)}`;

    document.getElementById("review-meta-line").textContent =
      `${claim.id} · Submitted ${formatDisplayDate(claim.createdAt)}`;

    document.getElementById("review-item-title").textContent = item.title;
    document.getElementById("review-item-meta").textContent =
      `${item.zone} · ${item.category} · ${item.id}`;

    const custodyBadge = document.getElementById("review-custody-badge");
    custodyBadge.textContent = getCustodyShortLabel(item.custodyStatus);
    custodyBadge.className = `badge ${getCustodyBadgeClass(item.custodyStatus)}`;

    document.getElementById("review-claimant-name").textContent = claim.claimantName;
    document.getElementById("review-claim-id").textContent = claim.id;
    document.getElementById("review-claim-date").textContent = formatDisplayDate(claim.createdAt);

    document.getElementById("review-secret-question").textContent = item.secretQuestion;
    document.getElementById("review-claimant-answer").textContent = `“${claim.answer}”`;

    const noteEl = document.getElementById("review-claimant-note");
    if (claim.note) {
      noteEl.textContent = `Claimant note: ${claim.note}`;
      noteEl.hidden = false;
    } else {
      noteEl.textContent = "";
      noteEl.hidden = true;
    }

    document.getElementById("review-private-answer").textContent = `“${item.secretAnswer}”`;

    // Helper comparison hint (case- & punctuation-insensitive)
    const matchEl = document.getElementById("review-match-indicator");
    const normClaim = normalizeText(claim.answer);
    const normSecret = normalizeText(item.secretAnswer);
    const isStrongMatch =
      normClaim.length > 0 &&
      normSecret.length > 0 &&
      (normClaim === normSecret || normClaim.includes(normSecret) || normSecret.includes(normClaim));

    matchEl.className = `match-hint ${isStrongMatch ? "is-match" : "is-mismatch"}`;
    matchEl.textContent = isStrongMatch
      ? "Demo check: Answer closely matches your stored private answer."
      : "Demo check: Text differs from your stored private answer — verify carefully.";

    // Pre-populate handover fields
    const pickupInput = document.getElementById("review-pickup-location");
    const dateInput = document.getElementById("review-handover-date");
    const timeInput = document.getElementById("review-handover-time");
    const instructionsInput = document.getElementById("review-handover-instructions");

    const defaultPickup =
      item.custodyStatus === "At Specific Guard Booth"
        ? item.locationDetail || `${item.zone} Guard Booth`
        : `${item.zone} — Main Gate Guard Booth / Campus Meetup`;

    pickupInput.value = claim.handover ? claim.handover.pickupLocation : defaultPickup;
    dateInput.value = claim.handover ? claim.handover.date : getTodayIsoDate();
    timeInput.value = claim.handover ? claim.handover.time : "4:00 PM";
    instructionsInput.value = claim.handover ? claim.handover.instructions : item.handoverNote || "";

    const actionBtns = document.getElementById("review-action-buttons");
    const resolvedBanner = document.getElementById("review-resolved-banner");
    const resolvedTitle = document.getElementById("review-resolved-title");
    const resolvedText = document.getElementById("review-resolved-text");
    const resolvedActions = document.getElementById("review-resolved-actions");

    const anotherApproved = state.claims.find(
      (c) => c.itemId === item.id && c.status === "approved" && c.id !== claim.id
    );

    const isPendingAndReviewable =
      claim.status === "pending" && item.status === "active" && !anotherApproved;

    [pickupInput, dateInput, timeInput, instructionsInput].forEach((el) => {
      el.disabled = !isPendingAndReviewable;
    });

    actionBtns.hidden = !isPendingAndReviewable;
    resolvedBanner.hidden = isPendingAndReviewable;
    resolvedBanner.className = "status-callout";
    resolvedActions.innerHTML = "";

    if (!isPendingAndReviewable) {
      if (claim.status === "approved") {
        resolvedBanner.classList.add("is-success");
        resolvedTitle.textContent = "Claim Approved";
        resolvedText.textContent =
          "Handover instructions have been unlocked for the claimant.";
        resolvedActions.innerHTML = `
          <button type="button" class="btn btn-success btn-sm" data-action="open-handover" data-claim-id="${escapeHtml(claim.id)}">Open Verified Handover</button>
          <button type="button" class="btn btn-secondary btn-sm" data-nav="my-reports">Back to My Reports</button>
        `;
      } else if (claim.status === "rejected") {
        resolvedBanner.classList.add("is-danger");
        resolvedTitle.textContent = "Claim Rejected";
        resolvedText.textContent =
          "This claim was declined. Pickup details stayed private and the item remains available for other claims.";
        resolvedActions.innerHTML =
          '<button type="button" class="btn btn-secondary btn-sm" data-nav="my-reports">Back to My Reports</button>';
      } else if (item.status === "recovered") {
        resolvedBanner.classList.add("is-info");
        resolvedTitle.textContent = "Item Already Recovered";
        resolvedText.textContent = "This listing is closed and cannot be modified.";
      } else if (anotherApproved) {
        resolvedBanner.classList.add("is-warning");
        resolvedTitle.textContent = "Another Claim Already Approved";
        resolvedText.textContent = `Claim ${anotherApproved.id} is already approved for this item.`;
        resolvedActions.innerHTML = `
          <button type="button" class="btn btn-primary btn-sm" data-action="open-handover" data-claim-id="${escapeHtml(anotherApproved.id)}">Open Approved Handover</button>
        `;
      }
    }
  }

  async function handleApproveClaim() {
    clearReviewFormErrors();
    const claim = getClaimById(ui.selectedClaimId);
    const item = claim ? getItemById(claim.itemId) : null;
    const user = getCurrentUser();

    if (!claim || !item || item.finderId !== user.id || claim.status !== "pending") {
      showToast("This claim cannot be approved in its current state.", "warning");
      return;
    }

    const pickupLocation = document.getElementById("review-pickup-location").value.trim();
    const date = document.getElementById("review-handover-date").value;
    const time = document.getElementById("review-handover-time").value.trim();
    const instructions = document.getElementById("review-handover-instructions").value.trim();

    let firstInvalid = null;
    if (pickupLocation.length < 3) {
      setFieldError("review-pickup-location", "err-review-pickup", "Enter a pickup location.");
      firstInvalid = firstInvalid || "review-pickup-location";
    }
    if (!date) {
      setFieldError("review-handover-date", "err-review-date", "Select an agreed pickup date.");
      firstInvalid = firstInvalid || "review-handover-date";
    }
    if (time.length < 2) {
      setFieldError("review-handover-time", "err-review-time", "Enter an agreed pickup time.");
      firstInvalid = firstInvalid || "review-handover-time";
    }
    if (instructions.length < 5) {
      setFieldError(
        "review-handover-instructions",
        "err-review-instructions",
        "Provide clear private handover instructions."
      );
      firstInvalid = firstInvalid || "review-handover-instructions";
    }

    if (firstInvalid) {
      document.getElementById(firstInvalid).focus();
      showToast("Complete the handover details before approving the claim.", "warning");
      return;
    }

    const handoverPayload = {
      pickupLocation,
      date,
      time,
      instructions
    };

    openConfirmModal({
      title: "Approve Ownership Claim?",
      message: `Are you sure you want to approve ${claim.claimantName}'s claim for "${item.title}"? Private handover instructions will unlock immediately.`,
      confirmLabel: "Approve & Unlock",
      danger: false,
      onConfirm: async () => {
        const api = getApiClient();
        if (backendConnected && api && api.reviewClaim) {
          const approveBtn = document.getElementById("btn-approve-claim");
          if (approveBtn) approveBtn.disabled = true;
          try {
            const res = await api.reviewClaim(claim.id, {
              status: "approved",
              handover: handoverPayload
            });
            const updatedClaim = res && res.data ? res.data : null;
            if (updatedClaim) {
              Object.assign(claim, updatedClaim);
            } else {
              claim.status = "approved";
              claim.reviewedAt = new Date().toISOString();
              claim.handover = handoverPayload;
            }
            persistState();
            await refreshNotificationsFromBackend();
            showToast("Claim approved! Verified handover details are now unlocked.", "success");
            navigateTo("handover", { claimId: claim.id, returnTo: "my-reports" });
          } catch (err) {
            showToast(err.message || "Failed to approve claim.", "error");
          } finally {
            if (approveBtn) approveBtn.disabled = false;
          }
          return;
        }

        claim.status = "approved";
        claim.reviewedAt = new Date().toISOString();
        claim.handover = {
          ...handoverPayload,
          verificationCode: generateOfflineHandoverCode()
        };

        persistState();

        // Notify claimant
        addNotification({
          type: "Claim Approved",
          message: `Your claim ${claim.id} for "${item.title}" was approved! Check My Claims or the item page for pickup details and your 6-digit handover code.`,
          targetView: "handover",
          targetId: claim.id,
          audienceUserId: claim.claimantId
        });

        // Notify finder confirmation
        addNotification({
          type: "Claim Approved",
          message: `You approved claim ${claim.id} by ${claim.claimantName} for "${item.title}". Ask for their 6-digit handover code when returning the item.`,
          targetView: "handover",
          targetId: claim.id,
          audienceUserId: user.id
        });

        showToast("Claim approved! Verified handover details are now unlocked.", "success");
        navigateTo("handover", { claimId: claim.id, returnTo: "my-reports" });
      }
    });
  }

  function handleRejectClaim() {
    const claim = getClaimById(ui.selectedClaimId);
    const item = claim ? getItemById(claim.itemId) : null;
    const user = getCurrentUser();

    if (!claim || !item || item.finderId !== user.id || claim.status !== "pending") {
      showToast("This claim cannot be rejected in its current state.", "warning");
      return;
    }

    openConfirmModal({
      title: "Reject Ownership Claim?",
      message: `Reject claim ${claim.id} from ${claim.claimantName}? Pickup details will remain hidden and "${item.title}" will stay open for the legitimate owner.`,
      confirmLabel: "Reject Claim",
      danger: true,
      onConfirm: async () => {
        const api = getApiClient();
        if (backendConnected && api && api.reviewClaim) {
          try {
            const res = await api.reviewClaim(claim.id, { status: "rejected" });
            if (res && res.data) {
              Object.assign(claim, res.data);
            } else {
              claim.status = "rejected";
              claim.reviewedAt = new Date().toISOString();
            }
            persistState();
            await refreshNotificationsFromBackend();
            showToast("Claim rejected. Item remains active for other legitimate claims.", "info");
            renderReviewClaimView();
            renderGlobalChrome();
          } catch (err) {
            showToast(err.message || "Failed to reject claim.", "error");
          }
          return;
        }

        claim.status = "rejected";
        claim.reviewedAt = new Date().toISOString();
        persistState();

        addNotification({
          type: "Claim Rejected",
          message: `Your claim ${claim.id} for "${item.title}" was not approved by the finder.`,
          targetView: "my-claims",
          targetId: claim.id,
          audienceUserId: claim.claimantId
        });

        addNotification({
          type: "Claim Rejected",
          message: `You rejected claim ${claim.id} for "${item.title}". Listing remains active.`,
          targetView: "my-reports",
          targetId: item.id,
          audienceUserId: user.id
        });

        showToast("Claim rejected. Item remains active for other legitimate claims.", "info");
        renderReviewClaimView();
        renderGlobalChrome();
      }
    });
  }

  /* ------------------------------------------------------------------------
     VIEW 6: Verified Handover
     ------------------------------------------------------------------------ */
  function renderHandoverView() {
    const claim = getClaimById(ui.selectedClaimId);
    const item = claim ? getItemById(claim.itemId) : null;
    const user = getCurrentUser();

    if (!claim || !item || claim.status !== "approved" || !claim.handover) {
      showToast("Approved handover details are not available for this claim.", "warning");
      navigateTo("my-claims");
      return;
    }

    const isParticipant = user.id === item.finderId || user.id === claim.claimantId;
    if (!isParticipant) {
      showToast("Private handover details are restricted to the finder and verified claimant.", "warning");
      navigateTo("browse");
      return;
    }

    const backBtn = document.getElementById("btn-handover-back");
    backBtn.textContent =
      ui.previousView === "my-reports" ? "← Back to My Reports" : "← Back to My Claims";

    const isRecovered = item.status === "recovered";
    const isFinder = user.id === item.finderId;
    const isClaimant = user.id === claim.claimantId;
    const banner = document.getElementById("handover-status-banner");
    banner.className = `handover-status-banner ${isRecovered ? "is-recovered" : "is-approved"}`;

    document.getElementById("handover-status-pill").textContent = isRecovered
      ? "ITEM RECOVERED"
      : "CLAIM APPROVED";
    document.getElementById("handover-item-title").textContent = item.title;
    document.getElementById("handover-meta-line").textContent =
      `${claim.id} · ${item.id} · ${item.zone}`;

    document.getElementById("handover-pickup-location").textContent = claim.handover.pickupLocation;
    document.getElementById("handover-custody-note").textContent = `Custody Status: ${item.custodyStatus}`;
    document.getElementById("handover-date").textContent = formatDisplayDate(claim.handover.date);
    document.getElementById("handover-time").textContent = claim.handover.time;
    document.getElementById("handover-instructions").textContent = claim.handover.instructions;
    document.getElementById("handover-finder-name").textContent = item.finderName;
    document.getElementById("handover-claimant-name").textContent = claim.claimantName;

    // Show private uploaded photo only now that claim is approved
    const photoSection = document.getElementById("handover-photo-section");
    const photoImg = document.getElementById("handover-unlocked-photo");
    if (item.privatePhoto) {
      photoImg.src = item.privatePhoto;
      photoSection.hidden = false;
    } else {
      photoImg.src = "";
      photoSection.hidden = true;
    }

    const ownerCodeSection = document.getElementById("handover-owner-code-box");
    const ownerCodeEl = document.getElementById("handover-owner-code");
    const ownerCopyBtn = document.getElementById("btn-handover-copy-code");
    const finderVerifyForm = document.getElementById("handover-finder-verify-form");
    const handoverCodeInput = document.getElementById("handover-code-input");
    const recoveredBanner = document.getElementById("handover-recovered-banner");
    const recoveredDateEl = document.getElementById("handover-recovered-date");

    setFieldError("handover-code-input", "err-handover-code", "");
    if (handoverCodeInput) handoverCodeInput.value = "";

    const verificationCode = getClaimHandoverCode(claim);
    if (ownerCodeSection) {
      ownerCodeSection.hidden = !(!isRecovered && isClaimant && verificationCode);
      if (ownerCodeEl && verificationCode) ownerCodeEl.textContent = verificationCode;
      if (ownerCopyBtn && verificationCode) ownerCopyBtn.dataset.copyText = verificationCode;
    }

    if (finderVerifyForm) {
      finderVerifyForm.hidden = isRecovered || !isFinder;
      finderVerifyForm.dataset.itemId = item.id;
    }

    recoveredBanner.hidden = !isRecovered;
    if (isRecovered) {
      recoveredDateEl.textContent = `Handover code verified and marked recovered on ${formatDisplayDate(
        item.recoveredAt
      )}. This item has been removed from active listings and recorded in Recovered Records.`;
    }
  }

  function completeHandoverWithCode(itemId, rawCode, errElementId, inputId = null) {
    const item = getItemById(itemId);
    const user = getCurrentUser();
    if (!item || item.status === "recovered") return;

    if (item.finderId !== user.id && !canRemoveListings(user)) {
      showToast("Only the finder who posted this item can complete the handover.", "warning");
      return;
    }

    const approvedClaim = getClaimsForItem(item.id).find((c) => c.status === "approved");
    if (!approvedClaim) {
      showToast("No approved claim found to hand over.", "warning");
      return;
    }

    const code = String(rawCode || "").trim();
    if (errElementId) setFieldError(inputId, errElementId, "");

    if (!code) {
      const msg = "Enter the 6-digit handover verification code from the owner.";
      if (errElementId) setFieldError(inputId, errElementId, msg);
      showToast(msg, "warning");
      return;
    }

    if (!backendConnected) {
      const expectedCode = getClaimHandoverCode(approvedClaim);
      if (!expectedCode || code !== expectedCode) {
        const msg = "Handover code does not match. Ask the owner for the code shown in their My Claims section.";
        if (errElementId) setFieldError(inputId, errElementId, msg);
        showToast(msg, "error");
        return;
      }
    }

    openConfirmModal({
      title: "Verify Code & Handover Item?",
      message: `Confirm that you checked ${approvedClaim.claimantName}'s code (${code}) and are handing over "${item.title}" (${item.id}). This will close the listing as recovered.`,
      confirmLabel: "Complete Handover",
      danger: false,
      onConfirm: async () => {
        const recoveredAt = new Date().toISOString();
        const api = getApiClient();
        if (backendConnected && api && api.updateItem) {
          try {
            const res = await api.updateItem(item.id, {
              status: "recovered",
              recoveredAt,
              handoverCode: code
            });
            if (res && res.data) {
              Object.assign(item, res.data);
            } else {
              item.status = "recovered";
              item.recoveredAt = recoveredAt;
            }
            if (approvedClaim.handover) {
              approvedClaim.handover.verifiedAt = recoveredAt;
            }
            persistState();
            await refreshNotificationsFromBackend();
            showToast(`Code verified! "${item.title}" handed over and marked recovered.`, "success");
            renderActiveView();
            renderGlobalChrome();
          } catch (err) {
            const msg = err.message || "Handover code verification failed.";
            if (errElementId) setFieldError(inputId, errElementId, msg);
            showToast(msg, "error");
          }
          return;
        }

        item.status = "recovered";
        item.recoveredAt = recoveredAt;
        if (approvedClaim.handover) {
          approvedClaim.handover.verifiedAt = recoveredAt;
        }
        persistState();

        addNotification({
          type: "Item Recovered",
          message: `"${item.title}" (${item.id}) handover code verified — item marked as recovered.`,
          targetView: "handover",
          targetId: approvedClaim.id,
          audienceUserId: "ALL"
        });

        showToast(`Code verified! "${item.title}" handed over and marked recovered.`, "success");
        renderActiveView();
        renderGlobalChrome();
      }
    });
  }

  function handleResolveLostAlert(itemId) {
    const item = getItemById(itemId);
    const user = getCurrentUser();
    if (!item || item.status === "recovered" || item.finderId !== user.id) return;

    openConfirmModal({
      title: "Mark Lost Alert as Resolved?",
      message: `Confirm that you found "${item.title}" (${item.id}) or no longer need this Lost Item Alert active.`,
      confirmLabel: "Resolve Alert",
      danger: false,
      onConfirm: async () => {
        const recoveredAt = new Date().toISOString();
        const api = getApiClient();
        if (backendConnected && api && api.updateItem) {
          try {
            const res = await api.updateItem(item.id, { status: "recovered", recoveredAt });
            if (res && res.data) Object.assign(item, res.data);
          } catch (err) {
            showToast(err.message || "Failed to update alert.", "error");
            return;
          }
        } else {
          item.status = "recovered";
          item.recoveredAt = recoveredAt;
        }
        persistState();
        showToast(`Lost alert "${item.title}" marked resolved.`, "success");
        renderActiveView();
        renderGlobalChrome();
      }
    });
  }

  function handleMarkAsRecovered(event) {
    if (event) event.preventDefault();
    const claim = getClaimById(ui.selectedClaimId);
    const item = claim ? getItemById(claim.itemId) : null;
    if (!claim || !item || item.status === "recovered") return;
    const inputEl = document.getElementById("handover-code-input");
    completeHandoverWithCode(item.id, inputEl ? inputEl.value : "", "err-handover-code", "handover-code-input");
  }

  /* ------------------------------------------------------------------------
     VIEW 7: My Reports
     ------------------------------------------------------------------------ */
  function renderMyReportsView() {
    const user = getCurrentUser();
    document.getElementById("my-reports-user-name").textContent = user.name;

    // Sync active tab button
    document.querySelectorAll("[data-reports-tab]").forEach((btn) => {
      const active = btn.dataset.reportsTab === ui.reportsTab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    const myItems = state.items
      .filter((item) => item.finderId === user.id)
      .sort((a, b) => new Date(b.reportedAt) - new Date(a.reportedAt));

    const filtered = myItems.filter((item) => {
      const claims = getClaimsForItem(item.id);
      if (ui.reportsTab === "active") return item.status === "active";
      if (ui.reportsTab === "recovered") return item.status === "recovered";
      if (ui.reportsTab === "pending-claims") {
        return item.status === "active" && claims.some((c) => c.status === "pending");
      }
      return true;
    });

    const listEl = document.getElementById("my-reports-list");
    const emptyEl = document.getElementById("my-reports-empty");

    if (filtered.length === 0) {
      listEl.innerHTML = "";
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    listEl.innerHTML = filtered
      .map((item) => {
        const claims = getClaimsForItem(item.id);
        const pendingClaims = claims.filter((c) => c.status === "pending");
        const approvedClaim = claims.find((c) => c.status === "approved");
        const isRecovered = item.status === "recovered";

        const claimSummaryBadge = isRecovered
          ? '<span class="badge badge-status-recovered">Recovered</span>'
          : approvedClaim
            ? '<span class="badge badge-claim-approved">Handover Ready</span>'
            : pendingClaims.length > 0
              ? `<span class="badge badge-claim-pending">${pendingClaims.length} Pending ${
                  pendingClaims.length === 1 ? "Claim" : "Claims"
                }</span>`
              : '<span class="badge badge-neutral">No Claims Yet</span>';

        const claimsPanelHtml =
          claims.length > 0
            ? `
              <div class="record-claims-panel">
                <span class="record-claims-title">Incoming Ownership Claims (${claims.length})</span>
                ${claims
                  .map(
                    (claim) => `
                      <div class="mini-claim-row">
                        <div class="mini-claim-info">
                          <strong>${escapeHtml(claim.claimantName)} &middot; ${escapeHtml(claim.id)}</strong>
                          <small>Submitted answer: &ldquo;${escapeHtml(claim.answer)}&rdquo; &middot; ${escapeHtml(
                            formatDisplayDate(claim.createdAt)
                          )}</small>
                        </div>
                        <div class="mini-claim-actions">
                          <span class="badge ${getClaimBadgeClass(claim.status)}">${escapeHtml(
                            getClaimStatusLabel(claim.status)
                          )}</span>
                          ${
                            claim.status === "pending" && !isRecovered && !approvedClaim
                              ? `<button type="button" class="btn btn-primary btn-sm" data-action="review-claim" data-claim-id="${escapeHtml(claim.id)}">Review Claim</button>`
                              : ""
                          }
                          ${
                            claim.status === "approved"
                              ? `<button type="button" class="btn btn-success btn-sm" data-action="open-handover" data-claim-id="${escapeHtml(claim.id)}">View Handover</button>`
                              : ""
                          }
                          ${
                            claim.status === "rejected"
                              ? `<button type="button" class="btn btn-secondary btn-sm" data-action="review-claim" data-claim-id="${escapeHtml(claim.id)}">View Decision</button>`
                              : ""
                          }
                        </div>
                      </div>
                    `
                  )
                  .join("")}
              </div>
            `
            : "";

        const isLostAlert = item.listingType === "lost";
        const finderHandoverBoxHtml =
          approvedClaim && !isRecovered
            ? `
              <div class="handover-verify-box">
                <strong>Complete Handover to ${escapeHtml(approvedClaim.claimantName)}</strong>
                <p class="card-muted">Enter the 6-digit code shown in the owner&rsquo;s <strong>My Claims</strong> section to verify pickup and mark recovered.</p>
                <div class="handover-verify-row">
                  <input type="text" class="form-input handover-code-input" data-handover-input="${escapeHtml(item.id)}" inputmode="numeric" maxlength="6" placeholder="6-digit code" autocomplete="off" aria-label="Enter owner 6-digit handover code">
                  <button type="button" class="btn btn-primary btn-sm" data-action="verify-handover" data-item-id="${escapeHtml(item.id)}">Verify &amp; Handover</button>
                </div>
              </div>
            `
            : "";

        return `
          <article class="record-card">
            <div class="record-card-header">
              <div class="record-card-title-group">
                <h3>${escapeHtml(item.title)}</h3>
                <p class="record-card-meta">
                  ${escapeHtml(item.id)} &middot; ${escapeHtml(item.category)} &middot; ${escapeHtml(
                    item.zone
                  )} &middot; ${isLostAlert ? "Lost" : "Found"} ${escapeHtml(formatDisplayDate(item.dateFound))}
                </p>
              </div>
              <div class="item-card-badges">
                <span class="badge ${
                  isLostAlert ? "badge-lost-alert" : getCustodyBadgeClass(item.custodyStatus)
                }">${escapeHtml(isLostAlert ? "Lost Alert" : getCustodyShortLabel(item.custodyStatus))}</span>
                ${claimSummaryBadge}
              </div>
            </div>

            <p class="record-card-body">${escapeHtml(item.description)}</p>

            ${claimsPanelHtml}
            ${finderHandoverBoxHtml}

            <div class="record-card-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-action="view-item" data-item-id="${escapeHtml(item.id)}">
                View Public Listing
              </button>
              ${
                !isRecovered
                  ? `<button type="button" class="btn btn-secondary btn-sm" data-action="edit-item" data-item-id="${escapeHtml(item.id)}">Edit / Custody</button>`
                  : ""
              }
              ${
                isLostAlert && !isRecovered
                  ? `<button type="button" class="btn btn-primary btn-sm" data-action="resolve-lost" data-item-id="${escapeHtml(item.id)}">Mark Resolved</button>`
                  : ""
              }
              ${
                approvedClaim && !isRecovered
                  ? `<button type="button" class="btn btn-primary btn-sm" data-action="open-handover" data-claim-id="${escapeHtml(approvedClaim.id)}">Open Verified Handover</button>`
                  : ""
              }
              ${
                canRemoveListings()
                  ? `<button type="button" class="btn btn-danger btn-sm" data-action="delete-item" data-item-id="${escapeHtml(item.id)}">Remove Listing</button>`
                  : ""
              }
            </div>
          </article>
        `;
      })
      .join("");
  }

  /* ------------------------------------------------------------------------
     VIEW 8: My Claims
     ------------------------------------------------------------------------ */
  function renderMyClaimsView() {
    const user = getCurrentUser();
    document.getElementById("my-claims-user-name").textContent = user.name;

    document.querySelectorAll("[data-claims-tab]").forEach((btn) => {
      const active = btn.dataset.claimsTab === ui.claimsTab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });

    const myClaims = state.claims
      .filter((claim) => claim.claimantId === user.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const filtered = myClaims.filter((claim) => {
      if (ui.claimsTab === "all") return true;
      return claim.status === ui.claimsTab;
    });

    const listEl = document.getElementById("my-claims-list");
    const emptyEl = document.getElementById("my-claims-empty");

    if (filtered.length === 0) {
      listEl.innerHTML = "";
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    listEl.innerHTML = filtered
      .map((claim) => {
        const item = getItemById(claim.itemId);
        if (!item) return "";

        const isRecovered = item.status === "recovered";
        const handoverCode = getClaimHandoverCode(claim);
        const handoverPreviewHtml =
          claim.status === "approved" && claim.handover
            ? `
              <div class="claim-handover-preview">
                <strong>Unlocked Handover Details</strong>
                <span><strong>Pickup:</strong> ${escapeHtml(claim.handover.pickupLocation)}</span>
                <span><strong>When:</strong> ${escapeHtml(formatDisplayDate(claim.handover.date))} at ${escapeHtml(
                  claim.handover.time
                )}</span>
                <span><strong>Instructions:</strong> ${escapeHtml(claim.handover.instructions)}</span>
              </div>
              ${
                !isRecovered && handoverCode
                  ? `
                    <div class="handover-code-panel">
                      <span class="handover-code-eyebrow">Your Handover Verification Code</span>
                      <div class="handover-code-row">
                        <strong class="handover-code-digits">${escapeHtml(handoverCode)}</strong>
                        <button type="button" class="btn btn-secondary btn-sm" data-action="copy-text" data-copy-text="${escapeHtml(handoverCode)}">Copy Code</button>
                      </div>
                      <p class="handover-code-hint">Give this 6-digit code to the finder in person so they can confirm handover.</p>
                    </div>
                  `
                  : ""
              }
            `
            : "";

        return `
          <article class="record-card">
            <div class="record-card-header">
              <div class="record-card-title-group">
                <h3>${escapeHtml(item.title)}</h3>
                <p class="record-card-meta">
                  ${escapeHtml(claim.id)} &middot; Item ${escapeHtml(item.id)} &middot; ${escapeHtml(
                    item.zone
                  )} &middot; Submitted ${escapeHtml(formatDisplayDate(claim.createdAt))}
                </p>
              </div>
              <div class="item-card-badges">
                <span class="badge ${getClaimBadgeClass(claim.status)}">${escapeHtml(
                  getClaimStatusLabel(claim.status)
                )}</span>
                ${
                  isRecovered
                    ? '<span class="badge badge-status-recovered">Recovered</span>'
                    : `<span class="badge ${getCustodyBadgeClass(item.custodyStatus)}">${escapeHtml(
                        getCustodyShortLabel(item.custodyStatus)
                      )}</span>`
                }
              </div>
            </div>

            <div class="claim-answer-preview">
              <div><strong>Finder&rsquo;s Question:</strong> ${escapeHtml(item.secretQuestion)}</div>
              <div><strong>Your Submitted Answer:</strong> &ldquo;${escapeHtml(claim.answer)}&rdquo;</div>
            </div>

            ${handoverPreviewHtml}

            <div class="record-card-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-action="view-item" data-item-id="${escapeHtml(item.id)}">
                View Item
              </button>
              ${
                claim.status === "approved"
                  ? `<button type="button" class="btn btn-success btn-sm" data-action="open-handover" data-claim-id="${escapeHtml(claim.id)}">${
                      isRecovered ? "View Recovery Record" : "Open Handover & Code"
                    }</button>`
                  : ""
              }
              ${
                claim.status === "pending" && !isRecovered
                  ? `<button type="button" class="btn btn-danger btn-sm" data-action="withdraw-claim" data-claim-id="${escapeHtml(claim.id)}">Withdraw Claim</button>`
                  : ""
              }
            </div>
          </article>
        `;
      })
      .join("");
  }

  /* ------------------------------------------------------------------------
     VIEW 9: Profile & Account
     ------------------------------------------------------------------------ */
  function renderProfileView() {
    const user = getCurrentUser();

    document.getElementById("profile-avatar-lg").textContent = user.initials;
    document.getElementById("profile-display-name").textContent = user.name;
    document.getElementById("profile-display-meta").textContent = user.department
      ? `${user.studentId} · ${user.department}`
      : user.studentId;
    document.getElementById("profile-display-email").textContent = user.email || "No campus email listed";

    const myReports = state.items.filter((i) => i.finderId === user.id);
    const myClaims = state.claims.filter((c) => c.claimantId === user.id);
    const myRecovered = state.items.filter((i) => {
      if (i.status !== "recovered") return false;
      if (i.finderId === user.id) return true;
      return state.claims.some(
        (c) => c.itemId === i.id && c.claimantId === user.id && c.status === "approved"
      );
    });

    document.getElementById("profile-stat-reports").textContent = String(myReports.length);
    document.getElementById("profile-stat-claims").textContent = String(myClaims.length);
    document.getElementById("profile-stat-recovered").textContent = String(myRecovered.length);

    const editName = document.getElementById("profile-edit-name");
    const editDept = document.getElementById("profile-edit-department");
    const editEmail = document.getElementById("profile-edit-email");
    if (editName) editName.value = user.name || "";
    if (editDept) editDept.value = user.department || "";
    if (editEmail) editEmail.value = user.email || "";
    const tourSection = document.getElementById("profile-tour-section");
    if (tourSection) tourSection.hidden = !isDemoAccount(user);
    setFieldError(null, "err-profile-edit", "");
    setFieldError(null, "err-profile-password", "");
  }

  function handleSaveProfile(event) {
    event.preventDefault();
    setFieldError(null, "err-profile-edit", "");
    const user = getCurrentUser();
    const name = document.getElementById("profile-edit-name").value.trim();
    const department = document.getElementById("profile-edit-department").value.trim();
    const email = document.getElementById("profile-edit-email").value.trim();

    if (name.length < 2) {
      setFieldError("profile-edit-name", "err-profile-edit", "Full name must be at least 2 characters.");
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError("profile-edit-email", "err-profile-edit", "Please enter a valid campus email address.");
      return;
    }

    openConfirmModal({
      title: "Save Profile Updates?",
      message: `Are you sure you want to update your profile name (${name}), department, and campus email?`,
      confirmLabel: "Save Changes",
      danger: false,
      onConfirm: async () => {
        const api = getApiClient();
        const saveBtn = document.getElementById("btn-save-profile");
        if (saveBtn) saveBtn.disabled = true;
        try {
          let updatedUser = {
            ...user,
            name,
            shortName: name.split(/\s+/)[0] || name,
            department,
            email
          };
          if (backendConnected && api && api.updateUser) {
            const res = await api.updateUser(user.id, { name, department, email });
            if (res && res.data) {
              updatedUser = { ...updatedUser, ...res.data };
            }
          }
          state.users = getUsersList().map((u) => (u.id === user.id ? updatedUser : u));
          const session = loadAuthSession();
          if (session && session.userId === user.id) {
            saveAuthSession({ ...session, user: updatedUser });
          }
          persistState();
          renderGlobalChrome();
          renderProfileView();
          showToast("Profile updated.", "success");
        } catch (err) {
          setFieldError(null, "err-profile-edit", err.message || "Could not update profile.");
          showToast(err.message || "Could not update profile.", "error");
        } finally {
          if (saveBtn) saveBtn.disabled = false;
        }
      }
    });
  }

  function handleChangePassword(event) {
    event.preventDefault();
    setFieldError(null, "err-profile-password", "");
    const user = getCurrentUser();
    const currentPassword = document.getElementById("profile-current-password").value;
    const newPassword = document.getElementById("profile-new-password").value;
    const confirmPassword = document.getElementById("profile-confirm-password").value;

    if (!currentPassword) {
      setFieldError("profile-current-password", "err-profile-password", "Enter your current password.");
      return;
    }
    if (newPassword.length < 6) {
      setFieldError("profile-new-password", "err-profile-password", "New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setFieldError("profile-confirm-password", "err-profile-password", "New passwords do not match.");
      return;
    }

    openConfirmModal({
      title: "Update Account Password?",
      message: "Are you sure you want to change your FindIt account password?",
      confirmLabel: "Update Password",
      danger: false,
      onConfirm: async () => {
        const api = getApiClient();
        const btn = document.getElementById("btn-change-password");
        if (btn) btn.disabled = true;
        try {
          if (backendConnected && api && api.updateUser) {
            await api.updateUser(user.id, { currentPassword, newPassword });
          } else {
            user.localPassword = newPassword;
            persistState();
          }
          const form = document.getElementById("profile-password-form");
          if (form) form.reset();
          resetPasswordToggles();
          showToast("Password updated successfully.", "success");
        } catch (err) {
          setFieldError(null, "err-profile-password", err.message || "Failed to update password.");
          showToast(err.message || "Failed to update password.", "error");
        } finally {
          if (btn) btn.disabled = false;
        }
      }
    });
  }

  function handleWithdrawClaim(claimId) {
    const claim = getClaimById(claimId);
    const user = getCurrentUser();
    if (!claim || (claim.claimantId !== user.id && !canRemoveListings(user))) {
      showToast("You cannot withdraw this claim.", "warning");
      return;
    }
    if (claim.status === "approved" && !canRemoveListings(user)) {
      showToast("Approved claims cannot be withdrawn.", "warning");
      return;
    }

    const item = getItemById(claim.itemId);
    openConfirmModal({
      title: "Withdraw Ownership Claim?",
      message: `Are you sure you want to withdraw your claim (${claim.id}) for "${item ? item.title : claim.itemId}"?`,
      confirmLabel: "Withdraw Claim",
      danger: true,
      onConfirm: async () => {
        const api = getApiClient();
        if (backendConnected && api && api.withdrawClaim) {
          try {
            await api.withdrawClaim(claim.id);
          } catch (err) {
            showToast(err.message || "Failed to withdraw claim.", "error");
            return;
          }
        }
        state.claims = state.claims.filter((c) => c.id !== claim.id);
        state.notifications = state.notifications.filter((n) => n.targetId !== claim.id);
        persistState();
        renderGlobalChrome();
        renderActiveView();
        showToast(`Claim ${claim.id} withdrawn.`, "info");
      }
    });
  }

  function openEditItemModal(itemId) {
    const item = getItemById(itemId);
    const user = getCurrentUser();
    if (!item || !user) return;

    if (item.finderId !== user.id && !canRemoveListings(user)) {
      showToast("Only the reporter or moderator can edit this listing.", "warning");
      return;
    }
    if (item.status === "recovered") {
      showToast("Recovered items cannot be edited.", "warning");
      return;
    }

    ui.editingItemId = item.id;
    document.getElementById("edit-item-title").value = item.title || "";
    document.getElementById("edit-item-location").value = item.locationDetail || "";
    document.getElementById("edit-item-description").value = item.description || "";
    document.getElementById("edit-item-handover-note").value = item.handoverNote || "";

    const custodySelect = document.getElementById("edit-item-custody");
    if (custodySelect) {
      const targetCustody = item.custodyStatus || (item.listingType === "lost" ? "Lost Item Alert" : "Held by Finder");
      if (!Array.from(custodySelect.options).some((opt) => opt.value === targetCustody)) {
        const opt = document.createElement("option");
        opt.value = targetCustody;
        opt.textContent = targetCustody;
        custodySelect.appendChild(opt);
      }
      custodySelect.value = targetCustody;
    }

    const zoneSelect = document.getElementById("edit-item-zone");
    if (zoneSelect) {
      const targetZone = item.zone || "Library";
      if (!Array.from(zoneSelect.options).some((opt) => opt.value === targetZone)) {
        const opt = document.createElement("option");
        opt.value = targetZone;
        opt.textContent = targetZone;
        zoneSelect.appendChild(opt);
      }
      zoneSelect.value = targetZone;
    }

    setFieldError(null, "err-edit-item", "");
    document.getElementById("edit-item-modal").hidden = false;
    document.getElementById("edit-item-title").focus();
  }

  function closeEditItemModal() {
    const modal = document.getElementById("edit-item-modal");
    if (modal) modal.hidden = true;
    ui.editingItemId = null;
  }

  async function handleSaveItemEdits(event) {
    event.preventDefault();
    setFieldError(null, "err-edit-item", "");
    const item = getItemById(ui.editingItemId);
    if (!item) {
      closeEditItemModal();
      return;
    }

    const title = document.getElementById("edit-item-title").value.trim();
    const custodyStatus = document.getElementById("edit-item-custody").value;
    const zone = document.getElementById("edit-item-zone").value;
    const locationDetail = document.getElementById("edit-item-location").value.trim();
    const description = document.getElementById("edit-item-description").value.trim();
    const handoverNote = document.getElementById("edit-item-handover-note").value.trim();

    if (title.length < 3) {
      setFieldError("edit-item-title", "err-edit-item", "Title must be at least 3 characters.");
      return;
    }
    if (description.length < 5) {
      setFieldError("edit-item-description", "err-edit-item", "Description must be at least 5 characters.");
      return;
    }

    const updates = {
      title,
      custodyStatus,
      zone,
      locationDetail,
      description,
      handoverNote
    };

    const saveBtn = document.getElementById("btn-edit-item-save");
    if (saveBtn) saveBtn.disabled = true;

    try {
      const api = getApiClient();
      if (backendConnected && api && api.updateItem) {
        const res = await api.updateItem(item.id, updates);
        if (res && res.data) {
          Object.assign(item, res.data);
        } else {
          Object.assign(item, updates);
        }
      } else {
        Object.assign(item, updates);
      }

      persistState();
      closeEditItemModal();
      renderGlobalChrome();
      renderActiveView();
      showToast(`Updated listing "${item.title}".`, "success");
    } catch (err) {
      setFieldError(null, "err-edit-item", err.message || "Could not update listing.");
      showToast(err.message || "Could not update listing.", "error");
    } finally {
      if (saveBtn) saveBtn.disabled = false;
    }
  }

  function handleResetDemoData() {
    if (backendConnected) {
      openConfirmModal({
        title: "Refresh Live Database State?",
        message:
          "This will clear the local browser cache and reload the latest items, claims, and notifications directly from PostgreSQL.",
        confirmLabel: "Sync from Database",
        danger: false,
        onConfirm: async () => {
          window.localStorage.removeItem(STORAGE_KEY);
          ui.reportsTab = "all";
          ui.claimsTab = "all";
          resetReportForm();
          clearBrowseFilters();
          await hydrateFromBackend();
          showToast("Synced latest records from the database.", "success");
          navigateTo("home");
        }
      });
      return;
    }

    openConfirmModal({
      title: "Reset Demonstration Data?",
      message:
        "This will erase any reports, claims, and notifications you created in this browser and restore the original sample campus items.",
      confirmLabel: "Reset Demo Data",
      danger: true,
      onConfirm: () => {
        const session = loadAuthSession();
        const activeUserId = (session && session.userId) || state.currentUserId;
        state = {
          ...createSeedState(),
          currentUserId: activeUserId,
          users: getUsersList(),
        };
        persistState();
        ui.reportsTab = "all";
        ui.claimsTab = "all";
        resetReportForm();
        clearBrowseFilters();
        showToast("Demonstration data restored to default sample records.", "success");
        navigateTo("home");
      }
    });
  }

  /* ------------------------------------------------------------------------
     VIEW 10: Traffic Dashboard
     ------------------------------------------------------------------------ */
  async function renderTrafficDashboard() {
    const api = getApiClient();
    let stats = {
      totalReports: state.items.length,
      activeListings: state.items.filter((i) => i.status === "active").length,
      todayViews: 0,
      currentVisitors: 0,
      monthlyViews: 0,
      topPages: [],
      hourlyTraffic: [],
      todayClaims: 0,
      todayRecovered: 0,
      recoveredMonth: state.items.filter((i) => i.status === "recovered").length
    };

    if (api && api.fetchTrafficStats) {
      try {
        const response = await api.fetchTrafficStats();
        if (response && response.success && response.data) {
          stats = {
            ...stats,
            ...response.data
          };
        }
      } catch (e) {
        console.log("Traffic API fetch failed, using local stats:", e);
      }
    }

    document.getElementById("stat-today-views").textContent = formatNumber(stats.todayViews);
    document.getElementById("traffic-active-reports").textContent = formatNumber(stats.activeListings);
    document.getElementById("traffic-recovered-today").textContent = formatNumber(stats.todayRecovered);
    document.getElementById("traffic-current-visitors").textContent = formatNumber(stats.currentVisitors);
    document.getElementById("traffic-monthly-views").textContent = formatNumber(stats.monthlyViews);
    document.getElementById("traffic-claims-today").textContent = formatNumber(stats.todayClaims);
    document.getElementById("traffic-recovered-month").textContent = formatNumber(stats.recoveredMonth);

    const topPagesBody = document.getElementById("traffic-top-pages-body");
    if (stats.topPages && stats.topPages.length > 0) {
      topPagesBody.innerHTML = stats.topPages
        .map((page) => {
          const views = Number(page.views) || 0;
          const percentage =
            stats.todayViews > 0 ? ((views / stats.todayViews) * 100).toFixed(1) : "0.0";
          return `
            <tr>
              <td>${escapeHtml(page.page)}</td>
              <td>${formatNumber(views)}</td>
              <td>${percentage}%</td>
            </tr>
          `;
        })
        .join("");
    } else {
      topPagesBody.innerHTML = '<tr><td colspan="3">No traffic data recorded today yet.</td></tr>';
    }

    const chartEl = document.getElementById("traffic-chart");
    if (chartEl) {
      if (stats.hourlyTraffic && stats.hourlyTraffic.length > 0) {
        const maxViews = Math.max(...stats.hourlyTraffic.map((h) => Number(h.views) || 0), 1);
        chartEl.innerHTML = `
          <div class="traffic-bars">
            ${stats.hourlyTraffic
              .map((entry) => {
                const count = Number(entry.views) || 0;
                const heightPct = Math.max(Math.round((count / maxViews) * 100), 6);
                const hourLabel = `${String(entry.hour).padStart(2, "0")}:00`;
                return `
                  <div class="traffic-bar-col" title="${escapeHtml(hourLabel)} — ${count} views">
                    <span class="traffic-bar-count">${count}</span>
                    <div class="traffic-bar-track">
                      <div class="traffic-bar-fill" style="height: ${heightPct}%"></div>
                    </div>
                    <span class="traffic-bar-label">${escapeHtml(hourLabel)}</span>
                  </div>
                `;
              })
              .join("")}
          </div>
        `;
      } else {
        chartEl.innerHTML = '<div class="chart-placeholder">No hourly traffic data in the last 24 hours.</div>';
      }
    }
  }

  function formatNumber(num) {
    if (num === null || num === undefined) return "--";
    return num.toLocaleString();
  }

  /* ------------------------------------------------------------------------
     VIEW 11: Moderator Users Directory
     ------------------------------------------------------------------------ */
  function buildLocalUsersDirectory() {
    const users = getUsersList();
    const reportsByUser = new Map();
    const recoveredByUser = new Map();
    const claimsByUser = new Map();

    state.items.forEach((item) => {
      if (!item || !item.finderId) return;
      reportsByUser.set(item.finderId, (reportsByUser.get(item.finderId) || 0) + 1);
      if (item.status === "recovered") {
        recoveredByUser.set(item.finderId, (recoveredByUser.get(item.finderId) || 0) + 1);
      }
    });

    state.claims.forEach((claim) => {
      if (!claim || !claim.claimantId) return;
      claimsByUser.set(claim.claimantId, (claimsByUser.get(claim.claimantId) || 0) + 1);
    });

    return users.map((entry) => ({
      ...entry,
      reportsCount:
        typeof entry.reportsCount === "number"
          ? entry.reportsCount
          : reportsByUser.get(entry.id) || 0,
      recoveredCount:
        typeof entry.recoveredCount === "number"
          ? entry.recoveredCount
          : recoveredByUser.get(entry.id) || 0,
      claimsCount:
        typeof entry.claimsCount === "number"
          ? entry.claimsCount
          : claimsByUser.get(entry.id) || 0,
      isModerator: Boolean(entry.isModerator || canRemoveListings(entry))
    }));
  }

  function renderModUsersTable(directoryList) {
    const searchInput = document.getElementById("mod-users-search");
    const filterSelect = document.getElementById("mod-users-activity-filter");
    const sortSelect = document.getElementById("mod-users-sort");
    const tableBody = document.getElementById("mod-users-table-body");
    const tableWrap = document.getElementById("mod-users-table-wrap");
    const emptyState = document.getElementById("mod-users-empty");
    const resultsCount = document.getElementById("mod-users-results-count");

    const totalUsersEl = document.getElementById("mod-stat-total-users");
    const contributorsEl = document.getElementById("mod-stat-contributors");
    const claimantsEl = document.getElementById("mod-stat-claimants");
    const navCountEl = document.getElementById("nav-users-count");

    const reportersTotal = directoryList.filter((u) => (u.reportsCount || 0) > 0).length;
    const claimantsTotal = directoryList.filter((u) => (u.claimsCount || 0) > 0).length;

    if (totalUsersEl) totalUsersEl.textContent = formatNumber(directoryList.length);
    if (contributorsEl) contributorsEl.textContent = formatNumber(reportersTotal);
    if (claimantsEl) claimantsEl.textContent = formatNumber(claimantsTotal);
    if (navCountEl) navCountEl.textContent = String(directoryList.length);

    const searchQuery = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const activityFilter = filterSelect ? filterSelect.value : "all";
    const sortMode = sortSelect ? sortSelect.value : "newest";

    let filtered = directoryList.filter((entry) => {
      if (activityFilter === "reporters" && !(entry.reportsCount > 0)) return false;
      if (activityFilter === "claimants" && !(entry.claimsCount > 0)) return false;
      if (activityFilter === "with-email" && !String(entry.email || "").trim()) return false;

      if (searchQuery) {
        const haystack = [
          entry.name,
          entry.shortName,
          entry.studentId,
          entry.department,
          entry.email,
          entry.id
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(searchQuery)) return false;
      }

      return true;
    });

    filtered = [...filtered].sort((a, b) => {
      if (sortMode === "oldest") {
        return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      }
      if (sortMode === "name") {
        return String(a.name || "").localeCompare(String(b.name || ""));
      }
      if (sortMode === "most-reports") {
        return (b.reportsCount || 0) - (a.reportsCount || 0) ||
          (b.claimsCount || 0) - (a.claimsCount || 0);
      }
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

    if (resultsCount) {
      resultsCount.textContent = `Showing ${filtered.length} of ${directoryList.length} ${
        directoryList.length === 1 ? "account" : "accounts"
      }`;
    }

    if (!tableBody) return;

    if (filtered.length === 0) {
      tableBody.innerHTML = "";
      if (tableWrap) tableWrap.hidden = true;
      if (emptyState) emptyState.hidden = false;
      return;
    }

    if (tableWrap) tableWrap.hidden = false;
    if (emptyState) emptyState.hidden = true;

    tableBody.innerHTML = filtered
      .map((entry) => {
        const initials = escapeHtml(entry.initials || "ST");
        const dept = entry.department ? escapeHtml(entry.department) : "—";
        const email = entry.email ? escapeHtml(entry.email) : "—";
        const joined = entry.createdAt ? escapeHtml(formatDisplayDate(String(entry.createdAt))) : "—";
        const reportsLabel = `${entry.reportsCount || 0} ${entry.reportsCount === 1 ? "report" : "reports"}`;
        const claimsLabel = `${entry.claimsCount || 0} ${entry.claimsCount === 1 ? "claim" : "claims"}`;

        return `
          <tr>
            <td>
              <div class="mod-user-cell">
                <div class="mod-user-avatar" aria-hidden="true">${initials}</div>
                <div class="mod-user-meta">
                  <div class="mod-user-name-row">
                    <strong>${escapeHtml(entry.name || "Unnamed Student")}</strong>
                    ${entry.isModerator ? '<span class="mod-role-pill">Moderator</span>' : ""}
                  </div>
                  <span class="mod-user-id">${escapeHtml(entry.id || "")}</span>
                </div>
              </div>
            </td>
            <td><code>${escapeHtml(entry.studentId || "—")}</code></td>
            <td>${dept}</td>
            <td>${email}</td>
            <td class="mod-activity-cell">${reportsLabel} &middot; ${claimsLabel}</td>
            <td class="mod-date-cell">${joined}</td>
            <td class="mod-actions-col">
              ${
                entry.isModerator
                  ? '<span class="mod-protected-label">Protected</span>'
                  : `<div class="mod-actions-group">
                      <button type="button" class="btn btn-secondary btn-sm" data-action="mod-reset-password" data-user-id="${escapeHtml(entry.id || "")}">Reset Password</button>
                      <button type="button" class="btn btn-danger btn-sm" data-action="delete-user" data-user-id="${escapeHtml(entry.id || "")}">Delete</button>
                    </div>`
              }
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function handleDeleteUser(targetUserId) {
    const moderator = getCurrentUser();
    if (!canRemoveListings(moderator)) {
      showToast("Only the mod account can delete users.", "warning");
      return;
    }

    const directory = Array.isArray(ui.modUsersDirectory)
      ? ui.modUsersDirectory
      : buildLocalUsersDirectory();
    const targetUser = directory.find((u) => u.id === targetUserId) ||
      getUsersList().find((u) => u.id === targetUserId);

    if (!targetUser) {
      showToast("User account not found.", "warning");
      return;
    }

    if (canRemoveListings(targetUser) || targetUser.id === moderator.id) {
      showToast("The moderator account cannot be deleted.", "warning");
      return;
    }

    if (isDemoAccount(targetUser)) {
      showToast("The demo account cannot be deleted.", "warning");
      return;
    }

    const userItemIds = new Set(
      state.items.filter((item) => item.finderId === targetUser.id).map((item) => item.id)
    );
    const relatedClaimIds = new Set(
      state.claims
        .filter((claim) => claim.claimantId === targetUser.id || userItemIds.has(claim.itemId))
        .map((claim) => claim.id)
    );

    const reportsCount =
      typeof targetUser.reportsCount === "number" ? targetUser.reportsCount : userItemIds.size;
    const claimsCount =
      typeof targetUser.claimsCount === "number" ? targetUser.claimsCount : relatedClaimIds.size;

    openConfirmModal({
      title: "Delete User Account?",
      message: `Permanently delete "${targetUser.name}" (${targetUser.studentId}) along with ${reportsCount} reported ${reportsCount === 1 ? "item" : "items"} and ${claimsCount} related ${claimsCount === 1 ? "claim" : "claims"}? This cannot be undone.`,
      confirmLabel: "Delete User",
      danger: true,
      onConfirm: async () => {
        const api = getApiClient();
        if (backendConnected && api && api.deleteUser) {
          try {
            await api.deleteUser(targetUser.id, moderator.id);
          } catch (err) {
            showToast(err.message || "Failed to delete user from server.", "error");
            return;
          }
        }

        state.users = getUsersList().filter((u) => u.id !== targetUser.id);
        state.items = state.items.filter((item) => item.finderId !== targetUser.id);
        state.claims = state.claims.filter(
          (claim) => claim.claimantId !== targetUser.id && !userItemIds.has(claim.itemId)
        );
        state.notifications = state.notifications.filter((notif) => {
          if (notif.audienceUserId === targetUser.id) return false;
          if (notif.targetId && userItemIds.has(notif.targetId)) return false;
          if (notif.targetId && relatedClaimIds.has(notif.targetId)) return false;
          return true;
        });

        if (Array.isArray(ui.modUsersDirectory)) {
          ui.modUsersDirectory = ui.modUsersDirectory.filter((u) => u.id !== targetUser.id);
        }

        if (ui.selectedItemId && userItemIds.has(ui.selectedItemId)) {
          ui.selectedItemId = null;
        }
        if (ui.selectedClaimId && relatedClaimIds.has(ui.selectedClaimId)) {
          ui.selectedClaimId = null;
        }

        persistState();
        renderGlobalChrome();
        if (backendConnected) {
          await refreshNotificationsFromBackend();
        }
        renderModUsersTable(ui.modUsersDirectory || buildLocalUsersDirectory());
        showToast(
          `Deleted account "${targetUser.name}" (${targetUser.studentId}).`,
          "success"
        );
      }
    });
  }

  async function renderModUsersView(forceRefresh = false) {
    const user = getCurrentUser();
    if (!canRemoveListings(user)) {
      navigateTo("home");
      return;
    }

    const baseList =
      Array.isArray(ui.modUsersDirectory) && !forceRefresh
        ? ui.modUsersDirectory
        : buildLocalUsersDirectory();
    renderModUsersTable(baseList);

    const api = getApiClient();
    if (
      backendConnected &&
      api &&
      api.getModeratorUsers &&
      (forceRefresh || !ui.modUsersLoadedOnce)
    ) {
      const refreshBtn = document.getElementById("btn-refresh-users");
      if (refreshBtn) refreshBtn.disabled = true;
      try {
        const remoteUsers = await api.getModeratorUsers(user.id);
        if (Array.isArray(remoteUsers)) {
          ui.modUsersDirectory = remoteUsers;
          ui.modUsersLoadedOnce = true;
          state.users = remoteUsers.map(({ reportsCount, recoveredCount, claimsCount, isModerator, ...cleanUser }) => cleanUser);
          persistState();
          if (ui.activeView === "mod-users") {
            renderModUsersTable(ui.modUsersDirectory);
          }
          if (forceRefresh) {
            showToast(`Loaded ${remoteUsers.length} registered accounts.`, "success");
          }
        }
      } catch (err) {
        if (forceRefresh) {
          showToast(err.message || "Could not refresh users from server.", "error");
        }
      } finally {
        if (refreshBtn) refreshBtn.disabled = false;
      }
    }
  }

  function exportUsersCsv() {
    if (!canRemoveListings()) {
      showToast("Only the mod account can export the users directory.", "warning");
      return;
    }

    const directory = Array.isArray(ui.modUsersDirectory)
      ? ui.modUsersDirectory
      : buildLocalUsersDirectory();

    if (!directory.length) {
      showToast("No user records available to export.", "info");
      return;
    }

    const headers = [
      "ID",
      "Name",
      "Student ID",
      "Department",
      "Campus Email",
      "Role",
      "Reports",
      "Recovered",
      "Claims",
      "Joined"
    ];

    const rows = directory.map((entry) => [
      entry.id || "",
      entry.name || "",
      entry.studentId || "",
      entry.department || "",
      entry.email || "",
      entry.isModerator ? "Moderator" : "Student",
      entry.reportsCount || 0,
      entry.recoveredCount || 0,
      entry.claimsCount || 0,
      formatDisplayDate(entry.createdAt)
    ]);

    downloadCsv(`findit-users-${getTodayIsoDate()}.csv`, headers, rows);
    showToast(`Exported ${directory.length} ${directory.length === 1 ? "user" : "users"} to CSV.`, "success");
  }

  function openModPasswordModal(targetUserId) {
    const moderator = getCurrentUser();
    if (!canRemoveListings(moderator)) {
      showToast("Only the mod account can reset student passwords.", "warning");
      return;
    }

    const directory = Array.isArray(ui.modUsersDirectory)
      ? ui.modUsersDirectory
      : buildLocalUsersDirectory();
    const targetUser = directory.find((u) => u.id === targetUserId) ||
      getUsersList().find((u) => u.id === targetUserId);

    if (!targetUser) {
      showToast("User account not found.", "warning");
      return;
    }

    if (canRemoveListings(targetUser) || targetUser.id === moderator.id) {
      showToast("The moderator account password must be updated from Profile & Settings.", "warning");
      return;
    }

    ui.modResetUserId = targetUser.id;
    const label = document.getElementById("mod-password-target-label");
    if (label) {
      label.textContent = `Assign a new temporary password for ${targetUser.name} (${targetUser.studentId}).`;
    }

    const form = document.getElementById("mod-password-form");
    if (form) form.reset();
    resetPasswordToggles();
    setFieldError(null, "err-mod-password", "");
    document.getElementById("mod-password-modal").hidden = false;
    document.getElementById("mod-reset-new-password").focus();
  }

  function closeModPasswordModal() {
    const modal = document.getElementById("mod-password-modal");
    if (modal) modal.hidden = true;
    const form = document.getElementById("mod-password-form");
    if (form) form.reset();
    resetPasswordToggles();
    ui.modResetUserId = null;
  }

  async function handleModResetPassword(event) {
    event.preventDefault();
    setFieldError(null, "err-mod-password", "");

    const moderator = getCurrentUser();
    if (!canRemoveListings(moderator) || !ui.modResetUserId) {
      closeModPasswordModal();
      return;
    }

    const newPassword = document.getElementById("mod-reset-new-password").value;
    const confirmPassword = document.getElementById("mod-reset-confirm-password").value;

    if (newPassword.length < 6) {
      setFieldError("mod-reset-new-password", "err-mod-password", "New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setFieldError("mod-reset-confirm-password", "err-mod-password", "Passwords do not match.");
      return;
    }

    const targetId = ui.modResetUserId;
    const targetUser = getUsersList().find((u) => u.id === targetId) ||
      (Array.isArray(ui.modUsersDirectory) ? ui.modUsersDirectory.find((u) => u.id === targetId) : null);

    const saveBtn = document.getElementById("btn-mod-password-save");
    if (saveBtn) saveBtn.disabled = true;

    try {
      const api = getApiClient();
      if (backendConnected && api && api.updateUser) {
        await api.updateUser(targetId, { newPassword });
      } else {
        state.users = getUsersList().map((u) =>
          u.id === targetId ? { ...u, localPassword: newPassword } : u
        );
        persistState();
      }

      closeModPasswordModal();
      showToast(
        `Password updated for ${targetUser ? `${targetUser.name} (${targetUser.studentId})` : targetId}.`,
        "success"
      );
    } catch (err) {
      setFieldError(null, "err-mod-password", err.message || "Could not update password.");
      showToast(err.message || "Could not update password.", "error");
    } finally {
      if (saveBtn) saveBtn.disabled = false;
    }
  }

  /* ------------------------------------------------------------------------
     Landing Page Helpers
     ------------------------------------------------------------------------ */
  function showLandingScreen() {
    closeSidebar();
    closeLandingMenu();
    closeNotificationsPanel();
    closeConfirmModal();
    closeEditItemModal();
    closeModPasswordModal();

    const appShell = document.getElementById("app-shell");
    const mobileNav = document.getElementById("mobile-bottom-nav");
    const authScreen = document.getElementById("auth-screen");
    const landingScreen = document.getElementById("landing-screen");

    if (appShell) appShell.hidden = true;
    if (mobileNav) mobileNav.hidden = true;
    if (authScreen) authScreen.hidden = true;
    if (landingScreen) landingScreen.hidden = false;

    renderLandingStats();
    renderLandingPreview();
  }

  function renderLandingStats() {
    const items = getItemsList();
    const users = getUsersList();
    const activeItems = items.filter(i => i.status === 'active');
    const recoveredItems = items.filter(i => i.status === 'recovered');

    const statElements = {
      'landing-stat-total': items.length,
      'landing-stat-active': activeItems.length,
      'landing-stat-recovered': recoveredItems.length,
      'landing-stat-users': users.length
    };

    Object.entries(statElements).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = formatNumber(value);
    });
  }

  function renderLandingPreview() {
    const items = getItemsList().filter(i => i.status === 'active');
    
    // Categories
    const categories = [...new Set(items.map(i => i.category).filter(Boolean))];
    const categoryChips = document.getElementById('landing-categories-list');
    if (categoryChips) {
      categoryChips.innerHTML = categories.map(cat => 
        `<span class="badge" style="background: var(--bg-surface); border-color: var(--border-light);">${escapeHtml(cat)}</span>`
      ).join('');
    }

    // Zones
    const zones = [...new Set(items.map(i => i.zone).filter(Boolean))];
    const zoneChips = document.getElementById('landing-zones-list');
    if (zoneChips) {
      zoneChips.innerHTML = zones.map(zone => 
        `<span class="badge" style="background: var(--bg-surface); border-color: var(--border-light);">${escapeHtml(zone)}</span>`
      ).join('');
    }
  }

  /* ------------------------------------------------------------------------
     Password Reset Helpers (No OTP)
     ------------------------------------------------------------------------ */
  function showResetPanel() {
    const authScreen = document.getElementById("auth-screen");
    const signInPanel = document.getElementById("auth-panel-signin");
    const signUpPanel = document.getElementById("auth-panel-signup");
    const resetPanel = document.getElementById("auth-panel-reset");

    if (signInPanel) signInPanel.hidden = true;
    if (signUpPanel) signUpPanel.hidden = true;
    if (resetPanel) resetPanel.hidden = false;
    if (authScreen) authScreen.hidden = false;

    const resetForm = document.getElementById("reset-form");
    if (resetForm) resetForm.reset();
    setAuthError("auth-reset-error", "");
    setOtpStatusHint("reset-otp-status", "OTP will be sent automatically to your registered email", "neutral");
    const successEl = document.getElementById("auth-reset-success");
    if (successEl) {
      successEl.textContent = "";
      successEl.hidden = true;
    }
    const studentIdInput = document.getElementById("reset-student-id");
    resetPasswordToggles();
    if (studentIdInput) studentIdInput.focus();
  }

  async function handleResetPasswordSubmit(event) {
    event.preventDefault();
    setAuthError("auth-reset-error", "");
    const successEl = document.getElementById("auth-reset-success");
    if (successEl) successEl.hidden = true;

    const studentId = document.getElementById("reset-student-id").value.trim();
    const otp = document.getElementById("reset-otp").value.trim();
    const newPassword = document.getElementById("reset-new-password").value;
    const confirmPassword = document.getElementById("reset-confirm-password").value;

    if (studentId.length < 3) {
      setAuthError("auth-reset-error", "Please enter your MAINS ID.");
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setAuthError("auth-reset-error", "Please enter the 6-digit OTP sent to your registered email.");
      return;
    }
    if (newPassword.length < 6) {
      setAuthError("auth-reset-error", "New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setAuthError("auth-reset-error", "Passwords do not match.");
      return;
    }

    openConfirmModal({
      title: "Reset Account Password?",
      message: `Are you sure you want to update the password for MAINS ID ${studentId}?`,
      confirmLabel: "Reset Password",
      danger: false,
      onConfirm: async () => {
        const submitBtn = document.getElementById("btn-reset-password");
        if (submitBtn) submitBtn.disabled = true;

        try {
          const isHttp =
            window.location &&
            (window.location.protocol === "http:" || window.location.protocol === "https:");
          const api = getApiClient();

          if (isHttp && api && api.resetPassword) {
            const result = await api.resetPassword({
              studentId,
              otp,
              newPassword
            });
            if (!result || !result.data) {
              throw new Error("Password reset failed.");
            }
            backendConnected = true;
          } else {
            // Offline fallback
            const users = getUsersList();
            const user = users.find(
              (u) => String(u.studentId || "").toLowerCase() === studentId.toLowerCase()
            );
            if (!user) {
              throw new Error("No account found for this MAINS ID.");
            }
            user.localPassword = newPassword;
            persistState();
          }

          document.getElementById("reset-form").reset();
          setOtpStatusHint("reset-otp-status", "OTP will be sent automatically to your registered email", "neutral");
          resetPasswordToggles();
          if (successEl) {
            successEl.textContent = "Password reset successfully! Redirecting to Sign In...";
            successEl.hidden = false;
          }
          showToast("Password has been reset successfully. You can now sign in.", "success");

          setTimeout(() => {
            showAuthScreen("signin");
            const signInId = document.getElementById("signin-student-id");
            if (signInId) signInId.value = studentId;
          }, 1200);
        } catch (err) {
          setAuthError("auth-reset-error", err.message || "Password reset failed. Please try again.");
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     Event Binding (Event Delegation + Dedicated Form Listeners)
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Global click delegation for navigation and dynamic action buttons
    document.addEventListener("click", (event) => {
      const authTab = event.target.closest("[data-auth-tab]");
      if (authTab) {
        const authScreen = document.getElementById("auth-screen");
        if (authScreen && authScreen.hidden) {
          showAuthScreen(authTab.dataset.authTab);
        } else {
          setAuthTab(authTab.dataset.authTab);
        }
        return;
      }

      const scrollTarget = event.target.closest("[data-scroll-to]");
      if (scrollTarget) {
        closeLandingMenu();
        const sectionEl = document.getElementById(scrollTarget.dataset.scrollTo);
        if (sectionEl) {
          sectionEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        return;
      }

      const navTrigger = event.target.closest("[data-nav]");
      if (navTrigger) {
        const destination = navTrigger.dataset.nav;
        if (destination === "landing") {
          event.preventDefault();
          showLandingScreen();
          return;
        }
        navigateTo(destination);
        return;
      }

      const reportsTab = event.target.closest("[data-reports-tab]");
      if (reportsTab) {
        ui.reportsTab = reportsTab.dataset.reportsTab;
        renderMyReportsView();
        return;
      }

      const claimsTab = event.target.closest("[data-claims-tab]");
      if (claimsTab) {
        ui.claimsTab = claimsTab.dataset.claimsTab;
        renderMyClaimsView();
        return;
      }

      const reportTypeTab = event.target.closest("[data-report-type]");
      if (reportTypeTab) {
        setReportListingType(reportTypeTab.dataset.reportType);
        return;
      }

      const actionBtn = event.target.closest("[data-action]");
      if (!actionBtn) return;

      const action = actionBtn.dataset.action;
      if (action === "view-item") {
        navigateTo("item-detail", { itemId: actionBtn.dataset.itemId, returnTo: ui.activeView });
      } else if (action === "edit-item") {
        openEditItemModal(actionBtn.dataset.itemId);
      } else if (action === "delete-item") {
        handleDeleteItem(actionBtn.dataset.itemId);
      } else if (action === "verify-handover") {
        const box = actionBtn.closest(".handover-verify-box");
        const inputEl = box ? box.querySelector("[data-handover-input]") : null;
        completeHandoverWithCode(actionBtn.dataset.itemId, inputEl ? inputEl.value : "", null);
      } else if (action === "resolve-lost") {
        handleResolveLostAlert(actionBtn.dataset.itemId);
      } else if (action === "withdraw-claim") {
        handleWithdrawClaim(actionBtn.dataset.claimId);
      } else if (action === "mod-reset-password") {
        openModPasswordModal(actionBtn.dataset.userId);
      } else if (action === "delete-user") {
        handleDeleteUser(actionBtn.dataset.userId);
      } else if (action === "review-claim") {
        navigateTo("review-claim", { claimId: actionBtn.dataset.claimId, returnTo: "my-reports" });
      } else if (action === "open-handover") {
        navigateTo("handover", { claimId: actionBtn.dataset.claimId, returnTo: ui.activeView });
      } else if (action === "copy-text") {
        copyTextToClipboard(actionBtn.dataset.copyText || "", "Code copied to clipboard.");
      } else if (action === "toggle-theme") {
        toggleTheme(actionBtn, event);
      } else if (action === "toggle-password") {
        togglePasswordVisibility(actionBtn);
      } else if (action === "logout") {
        handleLogout();
      } else if (action === "open-notification") {
        const notif = state.notifications.find((n) => n.id === actionBtn.dataset.notifId);
        if (notif) {
          if (!notif.read) {
            notif.read = true;
            persistState();
            renderNotifications();
            const api = getApiClient();
            if (backendConnected && api && api.markNotificationRead) {
              api.markNotificationRead(notif.id, true).catch((err) => {
                console.warn("Failed to mark notification read:", err);
              });
            }
          }
          if (notif.targetView === "review-claim" && notif.targetId) {
            navigateTo("review-claim", { claimId: notif.targetId, returnTo: "my-reports" });
          } else if (notif.targetView === "handover" && notif.targetId) {
            navigateTo("handover", { claimId: notif.targetId, returnTo: "my-claims" });
          } else if (notif.targetView) {
            navigateTo(notif.targetView);
          }
        }
      }
    });

    // Sidebar mobile drawer & landing mobile menu
    document.getElementById("btn-open-sidebar").addEventListener("click", toggleSidebar);
    document.getElementById("btn-close-sidebar").addEventListener("click", closeSidebar);
    document.getElementById("sidebar-overlay").addEventListener("click", closeSidebar);

    const landingMenuBtn = document.getElementById("btn-landing-menu");
    if (landingMenuBtn) {
      landingMenuBtn.addEventListener("click", toggleLandingMenu);
    }

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1024) closeSidebar();
      if (window.innerWidth > 640) closeLandingMenu();
    });

    // Notifications drawer
    document.getElementById("btn-notifications").addEventListener("click", () => {
      const panel = document.getElementById("notifications-panel");
      if (panel.hidden) {
        openNotificationsPanel();
      } else {
        closeNotificationsPanel();
      }
    });
    document.getElementById("btn-close-notifications").addEventListener("click", closeNotificationsPanel);
    document.getElementById("notif-overlay").addEventListener("click", closeNotificationsPanel);
    document.getElementById("btn-mark-all-read").addEventListener("click", () => {
      const userId = getCurrentUser().id;
      let changed = false;
      state.notifications.forEach((n) => {
        if ((n.audienceUserId === "ALL" || n.audienceUserId === userId) && !n.read) {
          n.read = true;
          changed = true;
        }
      });
      if (changed) {
        persistState();
        renderNotifications();
        const api = getApiClient();
        if (backendConnected && api && api.markAllNotificationsRead) {
          api.markAllNotificationsRead(userId).catch((err) => {
            console.warn("Failed to mark all notifications read:", err);
          });
        }
        showToast("All notifications marked as read.", "info");
      }
    });

    // Auth forms
    const signInForm = document.getElementById("signin-form");
    if (signInForm) signInForm.addEventListener("submit", handleSignInSubmit);
    const signInOtpForm = document.getElementById("signin-otp-form");
    if (signInOtpForm) signInOtpForm.addEventListener("submit", handleSignInOtpSubmit);
    const demoLoginBtn = document.getElementById("btn-demo-login");
    if (demoLoginBtn) demoLoginBtn.addEventListener("click", handleDemoLogin);
    const replayTourBtn = document.getElementById("btn-replay-tour");
    if (replayTourBtn) {
      replayTourBtn.addEventListener("click", () => {
        if (!isDemoAccount(getCurrentUser())) return;
        startDemoTour({ force: true });
      });
    }
    bindDemoTourEvents();
    const signUpForm = document.getElementById("signup-form");
    if (signUpForm) signUpForm.addEventListener("submit", handleSignUpSubmit);
    const signUpStudentIdInput = document.getElementById("signup-student-id");
    if (signUpStudentIdInput) {
      signUpStudentIdInput.addEventListener("input", scheduleSignupRosterLookup);
      signUpStudentIdInput.addEventListener("blur", () => lookupSignupRosterName(true));
    }
    const resetForm = document.getElementById("reset-form");
    if (resetForm) resetForm.addEventListener("submit", handleResetPasswordSubmit);

    // OTP buttons & Sign-In mode toggles
    const signInModeOtpBtn = document.getElementById("btn-signin-mode-otp");
    if (signInModeOtpBtn) {
      signInModeOtpBtn.addEventListener("click", (e) => {
        e.preventDefault();
        setSignInMode("otp");
      });
    }
    const signInModePwdBtn = document.getElementById("btn-signin-mode-password");
    if (signInModePwdBtn) {
      signInModePwdBtn.addEventListener("click", (e) => {
        e.preventDefault();
        setSignInMode("password");
      });
    }
    const signUpSendOtpBtn = document.getElementById("btn-signup-send-otp");
    if (signUpSendOtpBtn) {
      signUpSendOtpBtn.addEventListener("click", () =>
        handleSendOtpRequest({
          purpose: "signup",
          studentIdInputId: "signup-student-id",
          emailInputId: "signup-email",
          statusId: "signup-otp-status",
          errorId: "auth-signup-error",
          buttonId: "btn-signup-send-otp",
          otpInputId: "signup-otp"
        })
      );
    }
    const signInSendOtpBtn = document.getElementById("btn-signin-send-otp");
    if (signInSendOtpBtn) {
      signInSendOtpBtn.addEventListener("click", () =>
        handleSendOtpRequest({
          purpose: "login",
          studentIdInputId: "signin-otp-student-id",
          emailInputId: null,
          statusId: "signin-otp-status",
          errorId: "auth-signin-otp-error",
          buttonId: "btn-signin-send-otp",
          otpInputId: "signin-otp-code"
        })
      );
    }
    const resetSendOtpBtn = document.getElementById("btn-reset-send-otp");
    if (resetSendOtpBtn) {
      resetSendOtpBtn.addEventListener("click", () =>
        handleSendOtpRequest({
          purpose: "reset",
          studentIdInputId: "reset-student-id",
          emailInputId: null,
          statusId: "reset-otp-status",
          errorId: "auth-reset-error",
          buttonId: "btn-reset-send-otp",
          otpInputId: "reset-otp"
        })
      );
    }

    // Forgot password link & back to sign in
    const forgotPasswordLink = document.getElementById("btn-forgot-password");
    if (forgotPasswordLink) {
      forgotPasswordLink.addEventListener("click", (e) => {
        e.preventDefault();
        showResetPanel();
      });
    }
    const backToSigninBtn = document.getElementById("btn-back-to-signin");
    if (backToSigninBtn) backToSigninBtn.addEventListener("click", () => setAuthTab("signin"));

    // Respect OS theme changes unless user explicitly saved a preference
    if (window.matchMedia) {
      const darkMedia = window.matchMedia("(prefers-color-scheme: dark)");
      if (typeof darkMedia.addEventListener === "function") {
        darkMedia.addEventListener("change", (event) => {
          try {
            const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
            if (!saved) {
              applyTheme(event.matches ? "dark" : "light", false);
            }
          } catch {
            // Ignore storage errors
          }
        });
      }
    }

    // Home quick search -> transfers values to Browse Items
    document.getElementById("home-search-form").addEventListener("submit", (event) => {
      event.preventDefault();
      document.getElementById("browse-search").value =
        document.getElementById("home-search-input").value.trim();
      document.getElementById("browse-category").value =
        document.getElementById("home-category-filter").value;
      document.getElementById("browse-zone").value =
        document.getElementById("home-zone-filter").value;
      document.getElementById("browse-custody").value = "";
      document.getElementById("browse-status").value = "active";
      navigateTo("browse");
    });

    // Browse live filters & CSV export
    document.getElementById("browse-search").addEventListener("input", renderBrowseItems);
    document.getElementById("browse-category").addEventListener("change", renderBrowseItems);
    document.getElementById("browse-zone").addEventListener("change", renderBrowseItems);
    document.getElementById("browse-custody").addEventListener("change", renderBrowseItems);
    const browseTypeSelect = document.getElementById("browse-type");
    if (browseTypeSelect) {
      browseTypeSelect.addEventListener("change", renderBrowseItems);
    }
    document.getElementById("browse-status").addEventListener("change", renderBrowseItems);
    document.getElementById("btn-clear-filters").addEventListener("click", clearBrowseFilters);
    document.getElementById("btn-empty-clear-filters").addEventListener("click", clearBrowseFilters);
    const exportItemsBtn = document.getElementById("btn-export-items-csv");
    if (exportItemsBtn) {
      exportItemsBtn.addEventListener("click", exportItemsCsv);
    }

    // Report Found Item form
    document.getElementById("report-form").addEventListener("submit", handleReportSubmit);
    document.getElementById("btn-reset-report-form").addEventListener("click", () => {
      if (!hasReportFormDraft()) {
        resetReportForm();
        showToast("Form is already blank.", "info");
        return;
      }
      openConfirmModal({
        title: "Clear Report Form?",
        message: "Are you sure you want to clear everything you entered in the report form?",
        confirmLabel: "Clear Form",
        danger: true,
        onConfirm: () => {
          resetReportForm();
          showToast("Form cleared.", "info");
        }
      });
    });
    document.getElementById("report-photo").addEventListener("change", (event) => {
      const file = event.target.files && event.target.files[0];
      handlePhotoSelection(file);
    });
    document.getElementById("btn-remove-photo").addEventListener("click", () => {
      openConfirmModal({
        title: "Remove Evidence Photo?",
        message: "Are you sure you want to remove the attached private evidence photo?",
        confirmLabel: "Remove Photo",
        danger: true,
        onConfirm: () => {
          clearPendingPhoto();
          showToast("Private photo removed.", "info");
        }
      });
    });
    
    // Custom zone toggle
    const reportZoneSelect = document.getElementById("report-zone");
    if (reportZoneSelect) {
      reportZoneSelect.addEventListener("change", () => {
        const customZoneGroup = document.getElementById("report-custom-zone-group");
        if (customZoneGroup) {
          customZoneGroup.hidden = reportZoneSelect.value !== "__other__";
          if (!customZoneGroup.hidden) {
            document.getElementById("report-custom-zone").focus();
          } else {
            setFieldError("report-custom-zone", "err-report-custom-zone", "");
          }
        }
      });
    }

    // Clear individual validation errors on input
    [
      ["report-title", "err-report-title"],
      ["report-category", "err-report-category"],
      ["report-zone", "err-report-zone"],
      ["report-custom-zone", "err-report-custom-zone"],
      ["report-description", "err-report-description"],
      ["report-date", "err-report-date"],
      ["report-secret-question", "err-report-question"],
      ["report-secret-answer", "err-report-answer"],
      ["claim-answer-input", "err-claim-answer"],
      ["review-pickup-location", "err-review-pickup"],
      ["review-handover-date", "err-review-date"],
      ["review-handover-time", "err-review-time"],
      ["review-handover-instructions", "err-review-instructions"],
      ["detail-handover-code-input", "err-detail-handover-code"],
      ["handover-code-input", "err-handover-code"],
      ["edit-item-title", "err-edit-item"],
      ["edit-item-description", "err-edit-item"],
      ["mod-reset-new-password", "err-mod-password"],
      ["mod-reset-confirm-password", "err-mod-password"],
      ["profile-edit-name", "err-profile-edit"],
      ["profile-edit-email", "err-profile-edit"],
      ["profile-current-password", "err-profile-password"],
      ["profile-new-password", "err-profile-password"],
      ["profile-confirm-password", "err-profile-password"]
    ].forEach(([inputId, errorId]) => {
      const el = document.getElementById(inputId);
      if (el) {
        el.addEventListener("input", () => setFieldError(inputId, errorId, ""));
        el.addEventListener("change", () => setFieldError(inputId, errorId, ""));
      }
    });

    // Item Details & Claim Form
    document.getElementById("btn-detail-back").addEventListener("click", () => {
      navigateTo(ui.previousView || "browse");
    });
    const detailCopyLinkBtn = document.getElementById("btn-detail-copy-link");
    if (detailCopyLinkBtn) {
      detailCopyLinkBtn.addEventListener("click", () => {
        const targetId = detailCopyLinkBtn.dataset.itemId || ui.selectedItemId;
        if (!targetId) return;
        const shareUrl = `${window.location.origin}${window.location.pathname}#item-detail/${encodeURIComponent(targetId)}`;
        copyTextToClipboard(shareUrl, "Shareable item link copied to clipboard.");
      });
    }
    const detailEditBtn = document.getElementById("btn-detail-edit-item");
    if (detailEditBtn) {
      detailEditBtn.addEventListener("click", () => {
        openEditItemModal(detailEditBtn.dataset.itemId || ui.selectedItemId);
      });
    }
    const detailCopyCodeBtn = document.getElementById("btn-detail-copy-code");
    if (detailCopyCodeBtn) {
      detailCopyCodeBtn.addEventListener("click", () => {
        copyTextToClipboard(detailCopyCodeBtn.dataset.copyText || "", "Handover verification code copied!");
      });
    }
    const detailHandoverForm = document.getElementById("detail-finder-handover-form");
    if (detailHandoverForm) {
      detailHandoverForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const inputEl = document.getElementById("detail-handover-code-input");
        completeHandoverWithCode(
          detailHandoverForm.dataset.itemId || ui.selectedItemId,
          inputEl ? inputEl.value : "",
          "err-detail-handover-code",
          "detail-handover-code-input"
        );
      });
    }
    document.getElementById("btn-open-claim-form").addEventListener("click", () => {
      document.getElementById("detail-claim-intro").hidden = true;
      document.getElementById("claim-form").hidden = false;
      document.getElementById("claim-answer-input").focus();
    });
    document.getElementById("btn-cancel-claim-form").addEventListener("click", () => {
      document.getElementById("claim-form").hidden = true;
      document.getElementById("detail-claim-intro").hidden = false;
      setFieldError("claim-answer-input", "err-claim-answer", "");
    });
    document.getElementById("claim-form").addEventListener("submit", handleClaimSubmit);

    // Review Claim Actions
    document.getElementById("btn-approve-claim").addEventListener("click", handleApproveClaim);
    document.getElementById("btn-reject-claim").addEventListener("click", handleRejectClaim);
    document.getElementById("review-decision-form").addEventListener("submit", (event) => {
      event.preventDefault();
      handleApproveClaim();
    });

    // Verified Handover Actions
    document.getElementById("btn-handover-back").addEventListener("click", () => {
      navigateTo(ui.previousView === "my-reports" ? "my-reports" : "my-claims");
    });
    const handoverCopyCodeBtn = document.getElementById("btn-handover-copy-code");
    if (handoverCopyCodeBtn) {
      handoverCopyCodeBtn.addEventListener("click", () => {
        copyTextToClipboard(handoverCopyCodeBtn.dataset.copyText || "", "Handover verification code copied!");
      });
    }
    const handoverVerifyForm = document.getElementById("handover-finder-verify-form");
    if (handoverVerifyForm) {
      handoverVerifyForm.addEventListener("submit", handleMarkAsRecovered);
    }

    // Profile Settings & Demo Data
    const profileEditForm = document.getElementById("profile-edit-form");
    if (profileEditForm) {
      profileEditForm.addEventListener("submit", handleSaveProfile);
    }
    const profilePasswordForm = document.getElementById("profile-password-form");
    if (profilePasswordForm) {
      profilePasswordForm.addEventListener("submit", handleChangePassword);
    }
    document.getElementById("btn-reset-demo").addEventListener("click", handleResetDemoData);

    // Confirmation Modal
    document.getElementById("btn-modal-cancel").addEventListener("click", closeConfirmModal);
    document.getElementById("btn-modal-confirm").addEventListener("click", () => {
      const callback = ui.confirmCallback;
      closeConfirmModal();
      if (callback) callback();
    });
    document.getElementById("confirm-modal").addEventListener("click", (event) => {
      if (event.target.id === "confirm-modal") {
        closeConfirmModal();
      }
    });

    // Edit Item Modal
    const editItemForm = document.getElementById("edit-item-form");
    if (editItemForm) {
      editItemForm.addEventListener("submit", handleSaveItemEdits);
    }
    const editItemCancel = document.getElementById("btn-edit-item-cancel");
    if (editItemCancel) {
      editItemCancel.addEventListener("click", closeEditItemModal);
    }
    const editItemModal = document.getElementById("edit-item-modal");
    if (editItemModal) {
      editItemModal.addEventListener("click", (event) => {
        if (event.target.id === "edit-item-modal") {
          closeEditItemModal();
        }
      });
    }

    // Moderator User Password Reset Modal
    const modPasswordForm = document.getElementById("mod-password-form");
    if (modPasswordForm) {
      modPasswordForm.addEventListener("submit", handleModResetPassword);
    }
    const modPasswordCancel = document.getElementById("btn-mod-password-cancel");
    if (modPasswordCancel) {
      modPasswordCancel.addEventListener("click", closeModPasswordModal);
    }
    const modPasswordModal = document.getElementById("mod-password-modal");
    if (modPasswordModal) {
      modPasswordModal.addEventListener("click", (event) => {
        if (event.target.id === "mod-password-modal") {
          closeModPasswordModal();
        }
      });
    }

    // Moderator Users Directory controls
    const modSearch = document.getElementById("mod-users-search");
    const modActivity = document.getElementById("mod-users-activity-filter");
    const modSort = document.getElementById("mod-users-sort");
    const modRefresh = document.getElementById("btn-refresh-users");
    const modClear = document.getElementById("btn-mod-users-clear");
    const exportUsersBtn = document.getElementById("btn-export-users-csv");
    if (modSearch) {
      modSearch.addEventListener("input", () => {
        renderModUsersTable(ui.modUsersDirectory || buildLocalUsersDirectory());
      });
    }
    if (modActivity) {
      modActivity.addEventListener("change", () => {
        renderModUsersTable(ui.modUsersDirectory || buildLocalUsersDirectory());
      });
    }
    if (modSort) {
      modSort.addEventListener("change", () => {
        renderModUsersTable(ui.modUsersDirectory || buildLocalUsersDirectory());
      });
    }
    if (modRefresh) {
      modRefresh.addEventListener("click", () => renderModUsersView(true));
    }
    if (exportUsersBtn) {
      exportUsersBtn.addEventListener("click", exportUsersCsv);
    }
    if (modClear) {
      modClear.addEventListener("click", () => {
        if (modSearch) modSearch.value = "";
        if (modActivity) modActivity.value = "all";
        if (modSort) modSort.value = "newest";
        renderModUsersTable(ui.modUsersDirectory || buildLocalUsersDirectory());
      });
    }

    // Escape key closes overlays/modals
    document.addEventListener("keydown", (event) => {
      if (tourState.active) {
        handleDemoTourKeydown(event);
        return;
      }
      if (event.key !== "Escape") return;
      const landingMenu = document.getElementById("landing-mobile-menu");
      const editModal = document.getElementById("edit-item-modal");
      const modPassModal = document.getElementById("mod-password-modal");
      if (!document.getElementById("confirm-modal").hidden) {
        closeConfirmModal();
      } else if (editModal && !editModal.hidden) {
        closeEditItemModal();
      } else if (modPassModal && !modPassModal.hidden) {
        closeModPasswordModal();
      } else if (!document.getElementById("notifications-panel").hidden) {
        closeNotificationsPanel();
      } else if (document.getElementById("app-sidebar").classList.contains("is-open")) {
        closeSidebar();
      } else if (landingMenu && !landingMenu.hidden) {
        closeLandingMenu();
      }
    });

    // Browser Back/Forward hash navigation
    window.addEventListener("hashchange", () => {
      const parsed = parseHashTarget(window.location.hash);
      if (parsed && document.getElementById(`view-${parsed.viewName}`)) {
        const navOptions = { fromHash: true };
        if (parsed.viewName === "item-detail" && parsed.targetId) {
          navOptions.itemId = parsed.targetId;
        } else if ((parsed.viewName === "review-claim" || parsed.viewName === "handover") && parsed.targetId) {
          navOptions.claimId = parsed.targetId;
        }
        navigateTo(parsed.viewName, navOptions);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap Application
     ------------------------------------------------------------------------ */
  async function init() {
    applyTheme(getResolvedTheme(), false);
    resetPasswordToggles();
    bindEvents();
    prepareReportFormDefaults();
    updateConnectionIndicators();

    const session = loadAuthSession();
    if (!session || !session.userId) {
      showLandingScreen();
      return;
    }

    const initialHashTarget = parseHashTarget(window.location.hash);

    state.currentUserId = session.userId;
    if (session.user) {
      const existingUsers = getUsersList();
      if (!existingUsers.some((u) => u.id === session.user.id)) {
        state.users = [...existingUsers, session.user];
      }
    }
    const api = getApiClient();
    if (api && api.setCurrentUser) {
      api.setCurrentUser(session.userId);
    }
    if (api && api.setAuthToken) {
      api.setAuthToken(session.token || "");
    }

    showAppShell();
    renderGlobalChrome();
    renderHomeDashboard();
    await hydrateFromBackend();

    const activeSession = loadAuthSession();
    if (!activeSession || !activeSession.userId) {
      return;
    }

    if (initialHashTarget && document.getElementById(`view-${initialHashTarget.viewName}`)) {
      const navOptions = { fromHash: true };
      if (initialHashTarget.viewName === "item-detail" && initialHashTarget.targetId) {
        navOptions.itemId = initialHashTarget.targetId;
      } else if (
        (initialHashTarget.viewName === "review-claim" || initialHashTarget.viewName === "handover") &&
        initialHashTarget.targetId
      ) {
        navOptions.claimId = initialHashTarget.targetId;
      }
      navigateTo(initialHashTarget.viewName, navOptions);
    } else {
      recordPageView("home");
    }

    maybeStartDemoTour(getCurrentUser());
  }

  /* ------------------------------------------------------------------------
     Interactive Spotlight Walkthrough Tour (Demo Account Only)
     ------------------------------------------------------------------------ */
  const DEMO_TOUR_STEPS = [
    {
      title: "Dark / Light Theme",
      body: "Switch between FindIt's aged vellum light mode and obsidian dark mode anytime from the top bar.",
      selectors: ["#btn-topbar-theme-toggle"],
      sidebar: false,
      interactive: true,
      hint: "Try clicking the theme button above right now to preview both modes."
    },
    {
      title: "Browse Items & Lost Alerts",
      body: "Filter active found listings and lost alerts by category, campus zone, custody status, and keyword search.",
      selectors: ["#app-sidebar [data-nav='browse']", "[data-nav='browse']"],
      sidebar: true
    },
    {
      title: "Report Found or Lost Item",
      body: "Log a found item with a secret ownership verification question, or post a lost alert for automatic matching.",
      selectors: [".topbar-report-btn", "#app-sidebar [data-nav='report']"],
      sidebar: false
    },
    {
      title: "My Reports & Handover Code Check",
      body: "Review incoming claims, update custody details, and enter the owner's 6-digit handover code to mark an item recovered.",
      selectors: ["#app-sidebar [data-nav='my-reports']"],
      sidebar: true
    },
    {
      title: "My Claims & Your Handover Code",
      body: "Track claim status, withdraw pending claims, and view your secret 6-digit code once a finder approves your claim.",
      selectors: ["#app-sidebar [data-nav='my-claims']", "[data-nav='my-claims']"],
      sidebar: true
    },
    {
      title: "Notifications",
      body: "Check real-time alerts for new claims, approvals, rejections, and lost-and-found matches.",
      selectors: ["#btn-notifications"],
      sidebar: false
    },
    {
      title: "Profile & Account Settings",
      body: "Update your profile details, change your password, switch themes, or replay this walkthrough anytime.",
      selectors: [".topbar-user-btn", "#app-sidebar [data-nav='profile']"],
      sidebar: false
    },
    {
      title: "Log Out",
      body: "Sign out cleanly with a confirmation prompt whenever you want to return to the Student Portal.",
      selectors: ["#btn-topbar-logout", "#btn-sidebar-logout"],
      sidebar: false
    }
  ];

  const tourState = {
    active: false,
    stepIndex: 0,
    lastFocused: null,
    repositionRaf: null,
    repositionTimer: null,
    sidebarOpenedByTour: false
  };

  function isDemoTourDismissed() {
    try {
      return window.sessionStorage.getItem(DEMO_TOUR_STORAGE_KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  function markDemoTourDismissed() {
    try {
      window.sessionStorage.setItem(DEMO_TOUR_STORAGE_KEY, "1");
    } catch (e) {}
  }

  function clearDemoTourDismissed() {
    try {
      window.sessionStorage.removeItem(DEMO_TOUR_STORAGE_KEY);
    } catch (e) {}
  }

  function isCompactViewport() {
    return window.innerWidth <= 1024;
  }

  function isTourElementVisible(el) {
    if (!el || el.hidden) return false;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function findVisibleTourTarget(step) {
    if (!step || !Array.isArray(step.selectors)) return null;
    for (let i = 0; i < step.selectors.length; i++) {
      const el = document.querySelector(step.selectors[i]);
      if (isTourElementVisible(el)) return el;
    }
    return null;
  }

  function setTourSidebarForStep(needsSidebar) {
    const sidebar = document.getElementById("app-sidebar");
    if (!sidebar) return;
    if (!isCompactViewport()) return;

    if (needsSidebar && !sidebar.classList.contains("is-open")) {
      openSidebar();
      tourState.sidebarOpenedByTour = true;
    } else if (!needsSidebar && tourState.sidebarOpenedByTour && sidebar.classList.contains("is-open")) {
      closeSidebar();
      tourState.sidebarOpenedByTour = false;
    }
  }

  function positionDemoTour(targetEl) {
    const overlay = document.getElementById("tour-overlay");
    const topPane = document.getElementById("tour-backdrop-top");
    const rightPane = document.getElementById("tour-backdrop-right");
    const bottomPane = document.getElementById("tour-backdrop-bottom");
    const leftPane = document.getElementById("tour-backdrop-left");
    const spotlight = document.getElementById("tour-spotlight");
    const popover = document.getElementById("tour-popover");
    if (!overlay || overlay.hidden || !popover || !spotlight) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 6;

    if (!targetEl || !isTourElementVisible(targetEl)) {
      spotlight.style.display = "none";
      topPane.style.cssText = "top:0;left:0;width:100vw;height:100vh;";
      rightPane.style.cssText = "display:none;";
      bottomPane.style.cssText = "display:none;";
      leftPane.style.cssText = "display:none;";
      const popRect = popover.getBoundingClientRect();
      popover.style.left = `${Math.max(12, Math.round((vw - popRect.width) / 2))}px`;
      popover.style.top = `${Math.max(12, Math.round((vh - popRect.height) / 2))}px`;
      return;
    }

    const r = targetEl.getBoundingClientRect();
    const x1 = Math.max(0, Math.round(r.left - pad));
    const y1 = Math.max(0, Math.round(r.top - pad));
    const x2 = Math.min(vw, Math.round(r.right + pad));
    const y2 = Math.min(vh, Math.round(r.bottom + pad));
    const cutW = Math.max(0, x2 - x1);
    const cutH = Math.max(0, y2 - y1);

    spotlight.style.display = "block";
    spotlight.style.top = `${y1}px`;
    spotlight.style.left = `${x1}px`;
    spotlight.style.width = `${cutW}px`;
    spotlight.style.height = `${cutH}px`;

    topPane.style.display = "block";
    topPane.style.top = "0px";
    topPane.style.left = "0px";
    topPane.style.width = `${vw}px`;
    topPane.style.height = `${y1}px`;

    bottomPane.style.display = "block";
    bottomPane.style.top = `${y2}px`;
    bottomPane.style.left = "0px";
    bottomPane.style.width = `${vw}px`;
    bottomPane.style.height = `${Math.max(0, vh - y2)}px`;

    leftPane.style.display = "block";
    leftPane.style.top = `${y1}px`;
    leftPane.style.left = "0px";
    leftPane.style.width = `${x1}px`;
    leftPane.style.height = `${cutH}px`;

    rightPane.style.display = "block";
    rightPane.style.top = `${y1}px`;
    rightPane.style.left = `${x2}px`;
    rightPane.style.width = `${Math.max(0, vw - x2)}px`;
    rightPane.style.height = `${cutH}px`;

    const gap = 14;
    const margin = 12;
    const popRect = popover.getBoundingClientRect();
    const popW = popRect.width || 320;
    const popH = popRect.height || 180;

    let top = y2 + gap;
    let left = x1;

    if (isCompactViewport() && y1 > 100 && r.left < 280 && r.width > 120) {
      top = y2 + gap;
      if (top + popH + margin > vh) {
        top = y1 - popH - gap;
      }
      left = Math.round((vw - popW) / 2);
    } else if (x1 < 280 && x2 + gap + popW + margin <= vw) {
      left = x2 + gap;
      top = y1 - 6;
    } else if (y2 + gap + popH + margin <= vh) {
      top = y2 + gap;
      left = x1 + cutW / 2 - popW / 2;
    } else if (y1 - gap - popH >= margin) {
      top = y1 - gap - popH;
      left = x1 + cutW / 2 - popW / 2;
    } else {
      top = Math.round((vh - popH) / 2);
      left = Math.round((vw - popW) / 2);
    }

    left = Math.max(margin, Math.min(vw - popW - margin, Math.round(left)));
    top = Math.max(margin, Math.min(vh - popH - margin, Math.round(top)));

    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
  }

  function scheduleTourReposition() {
    if (!tourState.active) return;
    if (tourState.repositionRaf) {
      window.cancelAnimationFrame(tourState.repositionRaf);
    }
    tourState.repositionRaf = window.requestAnimationFrame(() => {
      tourState.repositionRaf = null;
      const step = DEMO_TOUR_STEPS[tourState.stepIndex];
      const targetEl = findVisibleTourTarget(step);
      positionDemoTour(targetEl);
    });
  }

  function renderDemoTourStep(direction = 1) {
    if (!tourState.active) return;
    const overlay = document.getElementById("tour-overlay");
    const progressEl = document.getElementById("tour-progress");
    const titleEl = document.getElementById("tour-title");
    const bodyEl = document.getElementById("tour-body");
    const hintEl = document.getElementById("tour-interactive-hint");
    const backBtn = document.getElementById("btn-tour-back");
    const nextBtn = document.getElementById("btn-tour-next");
    if (!overlay || !progressEl || !titleEl || !bodyEl || !backBtn || !nextBtn) return;

    const total = DEMO_TOUR_STEPS.length;
    if (tourState.stepIndex < 0) tourState.stepIndex = 0;
    if (tourState.stepIndex >= total) {
      endDemoTour({ persistDismiss: true });
      return;
    }

    const step = DEMO_TOUR_STEPS[tourState.stepIndex];
    setTourSidebarForStep(Boolean(step.sidebar));

    const tryPosition = () => {
      if (!tourState.active) return;
      const targetEl = findVisibleTourTarget(step);
      if (!targetEl) {
        const nextIdx = tourState.stepIndex + (direction >= 0 ? 1 : -1);
        if (nextIdx >= 0 && nextIdx < total) {
          tourState.stepIndex = nextIdx;
          renderDemoTourStep(direction);
          return;
        }
      }

      progressEl.textContent = `Step ${tourState.stepIndex + 1} of ${total}`;
      titleEl.textContent = step.title;
      bodyEl.textContent = step.body;
      if (hintEl) {
        if (step.interactive && step.hint) {
          hintEl.textContent = step.hint;
          hintEl.hidden = false;
        } else {
          hintEl.hidden = true;
        }
      }

      backBtn.disabled = tourState.stepIndex === 0;
      nextBtn.textContent = tourState.stepIndex === total - 1 ? "Finish" : "Next";

      if (targetEl && typeof targetEl.scrollIntoView === "function") {
        const rect = targetEl.getBoundingClientRect();
        if (rect.top < 0 || rect.bottom > window.innerHeight) {
          targetEl.scrollIntoView({ behavior: "auto", block: "nearest", inline: "nearest" });
        }
      }

      overlay.hidden = false;
      positionDemoTour(targetEl);
    };

    if (tourState.repositionTimer) {
      window.clearTimeout(tourState.repositionTimer);
      tourState.repositionTimer = null;
    }

    if (isCompactViewport() && step.sidebar) {
      tourState.repositionTimer = window.setTimeout(tryPosition, 240);
    } else {
      tryPosition();
    }
  }

  function startDemoTour(options = {}) {
    const { force = false } = options;
    const appShell = document.getElementById("app-shell");
    const overlay = document.getElementById("tour-overlay");
    const popover = document.getElementById("tour-popover");
    if (!overlay || !appShell || appShell.hidden) return;
    if (!force && isDemoTourDismissed()) return;

    tourState.lastFocused = document.activeElement;
    tourState.active = true;
    tourState.stepIndex = 0;
    tourState.sidebarOpenedByTour = false;
    overlay.hidden = false;

    renderDemoTourStep(1);

    if (popover) {
      window.setTimeout(() => {
        if (tourState.active) popover.focus({ preventScroll: true });
      }, 60);
    }
  }

  function endDemoTour(options = {}) {
    const { persistDismiss = true } = options;
    const overlay = document.getElementById("tour-overlay");
    if (tourState.repositionRaf) {
      window.cancelAnimationFrame(tourState.repositionRaf);
      tourState.repositionRaf = null;
    }
    if (tourState.repositionTimer) {
      window.clearTimeout(tourState.repositionTimer);
      tourState.repositionTimer = null;
    }

    const wasActive = tourState.active;
    tourState.active = false;

    if (overlay) overlay.hidden = true;
    if (persistDismiss) {
      markDemoTourDismissed();
    }

    if (tourState.sidebarOpenedByTour) {
      const sidebar = document.getElementById("app-sidebar");
      if (sidebar && sidebar.classList.contains("is-open")) {
        closeSidebar();
      }
      tourState.sidebarOpenedByTour = false;
    }

    if (wasActive && tourState.lastFocused && typeof tourState.lastFocused.focus === "function") {
      try {
        tourState.lastFocused.focus({ preventScroll: true });
      } catch (e) {}
    }
    tourState.lastFocused = null;
  }

  function maybeStartDemoTour(user) {
    if (!isDemoAccount(user)) return;
    if (isDemoTourDismissed()) return;
    window.setTimeout(() => {
      if (!tourState.active && isDemoAccount(getCurrentUser()) && !isDemoTourDismissed()) {
        startDemoTour({ force: false });
      }
    }, 180);
  }

  function handleDemoTourKeydown(event) {
    if (!tourState.active) return;
    if (event.key === "Escape") {
      event.preventDefault();
      endDemoTour({ persistDismiss: true });
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      if (tourState.stepIndex >= DEMO_TOUR_STEPS.length - 1) {
        endDemoTour({ persistDismiss: true });
      } else {
        tourState.stepIndex += 1;
        renderDemoTourStep(1);
      }
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (tourState.stepIndex > 0) {
        tourState.stepIndex -= 1;
        renderDemoTourStep(-1);
      }
    } else if (event.key === "Enter") {
      const active = document.activeElement;
      const isControl =
        active &&
        (active.tagName === "BUTTON" || active.tagName === "A" || active.tagName === "INPUT");
      if (!isControl) {
        event.preventDefault();
        if (tourState.stepIndex >= DEMO_TOUR_STEPS.length - 1) {
          endDemoTour({ persistDismiss: true });
        } else {
          tourState.stepIndex += 1;
          renderDemoTourStep(1);
        }
      }
    }
  }

  function bindDemoTourEvents() {
    const skipBtn = document.getElementById("btn-tour-skip");
    const backBtn = document.getElementById("btn-tour-back");
    const nextBtn = document.getElementById("btn-tour-next");

    if (skipBtn) {
      skipBtn.addEventListener("click", () => endDemoTour({ persistDismiss: true }));
    }
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        if (tourState.stepIndex > 0) {
          tourState.stepIndex -= 1;
          renderDemoTourStep(-1);
        }
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (tourState.stepIndex >= DEMO_TOUR_STEPS.length - 1) {
          endDemoTour({ persistDismiss: true });
        } else {
          tourState.stepIndex += 1;
          renderDemoTourStep(1);
        }
      });
    }

    window.addEventListener("resize", scheduleTourReposition);
    window.addEventListener("scroll", scheduleTourReposition, { passive: true, capture: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/* ==========================================================================
   FindIt — Liquid Glass & Scroll-Linked Landing Experience Engine
   Pure Vanilla ES6+ | 60fps rAF Scroll Scrubbing, 3D Tilt, Count-Up & Canvas
   ========================================================================== */

function initLandingExperience() {
  const landing = document.getElementById("landing-screen");
  if (!landing || landing.dataset.experienceInit === "true") return;
  landing.dataset.experienceInit = "true";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let prefersReducedMotion = reducedMotionQuery.matches;

  const header = document.getElementById("landing-header");
  const heroPhone = document.getElementById("hero-phone-mockup");
  const workflowSection = document.getElementById("landing-workflow");
  const statsSection = document.getElementById("landing-stats");
  const canvas = document.getElementById("landing-ambient-canvas");

  /* ------------------------------------------------------------------------
     1. Scroll-Scrubbed Progress, Hero Parallax & Workflow Timeline (60fps rAF)
     ------------------------------------------------------------------------ */
  let targetScrollTop = 0;
  let currentScrollTop = 0;
  let scrollRafId = null;

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function updateScrollDrivenStyles(scrollTop) {
    const maxScroll = Math.max(landing.scrollHeight - landing.clientHeight, 1);
    const progress = clamp(scrollTop / maxScroll, 0, 1);

    landing.style.setProperty("--scroll-progress", progress.toFixed(4));
    landing.style.setProperty("--scroll-px", `${scrollTop.toFixed(1)}px`);

    if (header) {
      header.classList.toggle("is-scrolled", scrollTop > 24);
    }

    if (!prefersReducedMotion) {
      const heroProgress = clamp(scrollTop / Math.max(landing.clientHeight, 600), 0, 1.35);
      landing.style.setProperty("--hero-parallax", heroProgress.toFixed(4));

      if (workflowSection) {
        const rect = workflowSection.getBoundingClientRect();
        const viewH = landing.clientHeight || window.innerHeight;
        const raw = (viewH * 0.82 - rect.top) / (rect.height + viewH * 0.25);
        const wfProgress = clamp(raw, 0.08, 1);
        workflowSection.style.setProperty("--workflow-progress", wfProgress.toFixed(4));
      }
    }
  }

  function animateScrollFrame() {
    if (prefersReducedMotion) {
      currentScrollTop = targetScrollTop;
      updateScrollDrivenStyles(currentScrollTop);
      scrollRafId = null;
      return;
    }

    const diff = targetScrollTop - currentScrollTop;
    currentScrollTop += diff * 0.14;

    if (Math.abs(diff) < 0.35) {
      currentScrollTop = targetScrollTop;
      updateScrollDrivenStyles(currentScrollTop);
      scrollRafId = null;
      return;
    }

    updateScrollDrivenStyles(currentScrollTop);
    scrollRafId = window.requestAnimationFrame(animateScrollFrame);
  }

  function onLandingScroll() {
    targetScrollTop = landing.scrollTop;
    if (!scrollRafId) {
      scrollRafId = window.requestAnimationFrame(animateScrollFrame);
    }
  }

  landing.addEventListener("scroll", onLandingScroll, { passive: true });
  updateScrollDrivenStyles(landing.scrollTop);

  /* ------------------------------------------------------------------------
     2. 3D Hero Phone Parallax & Cursor Specular Sheen
     ------------------------------------------------------------------------ */
  const heroSection = landing.querySelector(".landing-hero");
  if (heroSection && heroPhone) {
    heroSection.addEventListener("pointermove", (event) => {
      if (prefersReducedMotion || event.pointerType === "touch") return;
      const rect = heroSection.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;

      const tiltY = clamp(nx * 18, -12, 12);
      const tiltX = clamp(-ny * 14, -10, 10);

      heroPhone.style.setProperty("--tilt-x", `${tiltX.toFixed(2)}deg`);
      heroPhone.style.setProperty("--tilt-y", `${tiltY.toFixed(2)}deg`);
      heroPhone.style.setProperty("--sheen-x", `${((nx + 0.5) * 100).toFixed(1)}%`);
      heroPhone.style.setProperty("--sheen-y", `${((ny + 0.5) * 100).toFixed(1)}%`);
    });

    heroSection.addEventListener("pointerleave", () => {
      heroPhone.style.setProperty("--tilt-x", "5deg");
      heroPhone.style.setProperty("--tilt-y", "-8deg");
      heroPhone.style.setProperty("--sheen-x", "28%");
      heroPhone.style.setProperty("--sheen-y", "18%");
    });
  }

  /* ------------------------------------------------------------------------
     3. Interactive 3D Tilt Cards + Cursor-Tracking Radial Spotlight
     ------------------------------------------------------------------------ */
  landing.querySelectorAll(".tilt-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      if (prefersReducedMotion || event.pointerType === "touch") return;
      const rect = card.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const px = (x / rect.width) * 100;
      const py = (y / rect.height) * 100;

      const rotateY = ((x / rect.width) - 0.5) * 9;
      const rotateX = -((y / rect.height) - 0.5) * 9;

      card.style.setProperty("--mouse-x", `${px.toFixed(1)}%`);
      card.style.setProperty("--mouse-y", `${py.toFixed(1)}%`);
      card.style.setProperty("--spotlight-opacity", "1");
      card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
    });

    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--spotlight-opacity", "0");
      card.style.transform = "";
    });
  });

  /* ------------------------------------------------------------------------
     4. Magnetic Hover Buttons
     ------------------------------------------------------------------------ */
  landing.querySelectorAll(".magnetic-btn").forEach((btn) => {
    btn.addEventListener("pointermove", (event) => {
      if (prefersReducedMotion || event.pointerType === "touch") return;
      const rect = btn.getBoundingClientRect();
      const dx = (event.clientX - (rect.left + rect.width / 2)) * 0.22;
      const dy = (event.clientY - (rect.top + rect.height / 2)) * 0.22;
      btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });

    btn.addEventListener("pointerleave", () => {
      btn.style.transform = "";
    });
  });

  /* ------------------------------------------------------------------------
     5. Staggered Scroll Reveals & Animated Count-Up Stats
     ------------------------------------------------------------------------ */
  let statsAnimated = false;

  function animateStatValue(el) {
    const rawText = (el.textContent || "0").replace(/[^0-9]/g, "");
    const target = parseInt(rawText, 10);
    if (Number.isNaN(target) || target <= 0 || prefersReducedMotion) return;

    const duration = 950;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const t = clamp(elapsed / duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(eased * target).toLocaleString();
      if (t < 1) {
        window.requestAnimationFrame(step);
      } else {
        el.textContent = target.toLocaleString();
      }
    }

    el.textContent = "0";
    window.requestAnimationFrame(step);
  }

  function triggerStatsCountUp() {
    if (statsAnimated || !statsSection) return;
    statsAnimated = true;
    statsSection.querySelectorAll("[data-countup]").forEach(animateStatValue);
  }

  const revealTargets = landing.querySelectorAll(".reveal-on-scroll");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { root: landing, threshold: 0.14, rootMargin: "0px 0px -32px 0px" }
    );

    revealTargets.forEach((el) => {
      if (!el.classList.contains("is-visible")) {
        revealObserver.observe(el);
      }
    });

    if (statsSection) {
      const statsObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              triggerStatsCountUp();
              statsObserver.unobserve(entry.target);
            }
          });
        },
        { root: landing, threshold: 0.25 }
      );
      statsObserver.observe(statsSection);
    }
  } else {
    revealTargets.forEach((el) => el.classList.add("is-visible"));
  }

  /* ------------------------------------------------------------------------
     6. Subtle Interactive Ambient Particle Mesh Canvas
     ------------------------------------------------------------------------ */
  let canvasRafId = null;
  let particles = [];
  const pointer = { x: -9999, y: -9999 };

  function getCanvasPalette() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    return {
      node: isDark ? "rgba(226, 114, 125, 0.48)" : "rgba(139, 30, 43, 0.28)",
      nodeAlt: isDark ? "rgba(212, 163, 89, 0.45)" : "rgba(138, 90, 25, 0.26)",
      line: isDark ? "rgba(226, 114, 125, 0.14)" : "rgba(139, 30, 43, 0.09)"
    };
  }

  function resizeCanvas() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = width < 768 ? 22 : 40;
    particles = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: 1.4 + Math.random() * 1.8,
      alt: idx % 3 === 0
    }));
  }

  function drawAmbientCanvas() {
    if (!canvas || landing.hidden || prefersReducedMotion) {
      canvasRafId = null;
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = window.innerWidth;
    const height = window.innerHeight;
    const palette = getCanvasPalette();

    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0 || p.x > width) p.vx *= -1;
      if (p.y < 0 || p.y > height) p.vy *= -1;

      const dxMouse = pointer.x - p.x;
      const dyMouse = pointer.y - p.y;
      const distMouse = Math.hypot(dxMouse, dyMouse);
      if (distMouse > 0 && distMouse < 140) {
        p.x -= (dxMouse / distMouse) * 0.45;
        p.y -= (dyMouse / distMouse) * 0.45;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.alt ? palette.nodeAlt : palette.node;
      ctx.fill();

      for (let j = i + 1; j < particles.length; j += 1) {
        const q = particles[j];
        const dist = Math.hypot(p.x - q.x, p.y - q.y);
        if (dist < 130) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = palette.line;
          ctx.lineWidth = 1 - dist / 130;
          ctx.stroke();
        }
      }
    }

    canvasRafId = window.requestAnimationFrame(drawAmbientCanvas);
  }

  function startCanvasIfVisible() {
    if (!canvas || landing.hidden || prefersReducedMotion || canvasRafId) return;
    if (particles.length === 0) resizeCanvas();
    canvasRafId = window.requestAnimationFrame(drawAmbientCanvas);
  }

  landing.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });

  landing.addEventListener("pointerleave", () => {
    pointer.x = -9999;
    pointer.y = -9999;
  });

  window.addEventListener("resize", () => {
    if (!landing.hidden) {
      resizeCanvas();
      updateScrollDrivenStyles(landing.scrollTop);
    }
  });

  /* ------------------------------------------------------------------------
     7. Lifecycle Sync when #landing-screen toggles [hidden] or motion pref
     ------------------------------------------------------------------------ */
  const visibilityObserver = new MutationObserver(() => {
    if (!landing.hidden) {
      statsAnimated = false;
      landing.scrollTop = 0;
      targetScrollTop = 0;
      currentScrollTop = 0;
      updateScrollDrivenStyles(0);
      startCanvasIfVisible();
    } else if (canvasRafId) {
      window.cancelAnimationFrame(canvasRafId);
      canvasRafId = null;
    }
  });

  visibilityObserver.observe(landing, { attributes: true, attributeFilter: ["hidden"] });

  if (typeof reducedMotionQuery.addEventListener === "function") {
    reducedMotionQuery.addEventListener("change", (event) => {
      prefersReducedMotion = event.matches;
      if (prefersReducedMotion && canvasRafId) {
        window.cancelAnimationFrame(canvasRafId);
        canvasRafId = null;
      } else {
        startCanvasIfVisible();
      }
    });
  }

  startCanvasIfVisible();
}

window.initLandingExperience = initLandingExperience;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initLandingExperience);
} else {
  initLandingExperience();
}
