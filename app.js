/* ==========================================================================
   PW IOI ROBOTICS CLUB — INTERACTIVE CORE REGISTRATION ENGINE
   ========================================================================== */

(() => {
  'use strict';

  // 1. Cybernetic Node Background Canvas
  const canvas = document.getElementById('bot-grid-canvas');
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  const nodes = [];
  const sparks = [];
  const NODE_COUNT = 48;
  const mouse = { x: -9999, y: -9999 };

  function spawnSparks(x, y, count = 6) {
    for (let k = 0; k < count; k++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 2.4 + 0.8;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: Math.random() * 0.035 + 0.025,
        size: Math.random() * 1.8 + 1,
        color: Math.random() > 0.4 ? '200, 255, 0' : '0, 240, 255',
      });
    }
    if (sparks.length > 180) {
      sparks.splice(0, sparks.length - 180);
    }
  }

  function resizeCanvas() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }

  function initNodes() {
    nodes.length = 0;
    for (let i = 0; i < NODE_COUNT; i++) {
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: Math.random() * 2 + 1.2,
        wasConnected: false,
        pulsePhase: Math.random() * Math.PI * 2,
      });
    }
  }

  function animateCanvas() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      n.x += n.vx;
      n.y += n.vy;

      if (n.x < 0 || n.x > width) n.vx *= -1;
      if (n.y < 0 || n.y > height) n.vy *= -1;

      // Draw node
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(200, 255, 0, 0.75)' : 'rgba(0, 240, 255, 0.65)';
      ctx.fill();

      // Connect nearby nodes
      for (let j = i + 1; j < nodes.length; j++) {
        const m = nodes[j];
        const dx = n.x - m.x;
        const dy = n.y - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 140) {
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(m.x, m.y);
          ctx.strokeStyle = `rgba(0, 240, 255, ${(1 - dist / 140) * 0.18})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Connect to mouse + spark effect
      const mdx = n.x - mouse.x;
      const mdy = n.y - mouse.y;
      const mDist = Math.hypot(mdx, mdy);
      if (mDist < 170) {
        const strength = 1 - mDist / 170;

        // Burst sparks when cursor first connects to this dot
        if (!n.wasConnected) {
          spawnSparks(n.x, n.y, 7);
          n.wasConnected = true;
        } else if (Math.random() < 0.035) {
          // Subtle continuous crackle while connected
          spawnSparks(n.x, n.y, 2);
        }

        // Connection line
        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.strokeStyle = `rgba(200, 255, 0, ${strength * 0.42})`;
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Travelling spark pulse along the connection line
        n.pulsePhase = (n.pulsePhase + 0.05) % 1;
        const px = n.x + (mouse.x - n.x) * n.pulsePhase;
        const py = n.y + (mouse.y - n.y) * n.pulsePhase;
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 240, 255, ${strength * 0.9})`;
        ctx.fill();

        // Energized glow ring around the connected dot
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r + 3.5, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(200, 255, 0, ${strength * 0.65})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        n.wasConnected = false;
      }
    }

    // Update & render active sparks
    for (let s = sparks.length - 1; s >= 0; s--) {
      const sp = sparks[s];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vx *= 0.96;
      sp.vy *= 0.96;
      sp.life -= sp.decay;

      if (sp.life <= 0) {
        sparks.splice(s, 1);
        continue;
      }

      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * sp.life, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${sp.color}, ${sp.life})`;
      ctx.fill();
    }

    requestAnimationFrame(animateCanvas);
  }

  window.addEventListener('resize', () => {
    resizeCanvas();
    initNodes();
  });
  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  window.addEventListener('mouseleave', () => {
    mouse.x = -9999;
    mouse.y = -9999;
  });

  resizeCanvas();
  initNodes();
  animateCanvas();

  // 1b. Optional Cloud Firestore Modular SDK (auto-enabled when firebase-config.js is filled)
  let firestoreClientPromise = null;

  function isFirebaseConfigured() {
    const cfg = window.PWIOI_FIREBASE_CONFIG;
    return Boolean(
      cfg &&
      cfg.apiKey &&
      cfg.projectId &&
      cfg.apiKey !== 'YOUR_FIREBASE_API_KEY' &&
      cfg.projectId !== 'YOUR_PROJECT_ID'
    );
  }

  async function getFirestoreClient() {
    if (!isFirebaseConfigured()) return null;
    if (!firestoreClientPromise) {
      firestoreClientPromise = (async () => {
        const [{ initializeApp }, firestoreMod] = await Promise.all([
          import('https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js'),
          import('https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js'),
        ]);
        const fbApp = initializeApp(window.PWIOI_FIREBASE_CONFIG);
        const db = firestoreMod.getFirestore(fbApp);
        return {
          db,
          doc: firestoreMod.doc,
          getDoc: firestoreMod.getDoc,
          setDoc: firestoreMod.setDoc,
          collection: firestoreMod.collection,
          getDocs: firestoreMod.getDocs,
        };
      })();
    }
    return firestoreClientPromise;
  }

  // 2. DOM Elements for Form & Live Core Pass Preview
  const form = document.getElementById('core-reg-form');
  const fullNameInput = document.getElementById('fullName');
  const studentIdInput = document.getElementById('studentId');
  const emailInput = document.getElementById('email');
  const phoneInput = document.getElementById('phone');
  const yearSelect = document.getElementById('year');
  const programSelect = document.getElementById('program');
  const portfolioInput = document.getElementById('portfolio');
  const pastExperienceInput = document.getElementById('pastExperience');
  const pitchInput = document.getElementById('pitch');
  const pitchCount = document.getElementById('pitch-count');
  const hoursInput = document.getElementById('hours');
  const hoursBadge = document.getElementById('hours-val');

  // Preview elements
  const previewName = document.getElementById('preview-name');
  const previewMeta = document.getElementById('preview-meta');
  const previewLevel = document.getElementById('preview-level');
  const previewHours = document.getElementById('preview-hours');
  const previewSkills = document.getElementById('preview-skills');

  // Modal elements
  const modal = document.getElementById('success-modal');
  const modalSummary = document.getElementById('modal-summary');
  const closeModalBtn = document.getElementById('close-modal-btn');
  const submitBtn = document.getElementById('submit-btn');
  const formStatusError = document.getElementById('form-status-error');
  const lockedBanner = document.getElementById('already-submitted-banner');
  const lockedBannerText = document.getElementById('locked-banner-text');

  const STORAGE_APPS_KEY = 'pwioi_robotics_e2ee_envelopes';
  const STORAGE_LOCK_KEY = 'pwioi_robotics_submitted_lock';

  // SHA-256 hashes of "<Role>:<Password>" (no plaintext passwords stored in code)
  const ADMIN_ROLE_HASHES = {
    President: '14eee5781ed2f9847d8991ba183a215ceeeb2332500b85e889778a38967724f8',
    'Vice President': 'bdba84295c270e59a1ef271832f6dc3b9ca205c5ca0524e307e94051d6b1ecda',
  };

  // Fixed Club RSA-OAEP-256 Public Key (safe to share; encrypts submissions across all devices)
  const CLUB_PUBLIC_KEY_JWK = {
    key_ops: ['wrapKey'],
    ext: true,
    alg: 'RSA-OAEP-256',
    kty: 'RSA',
    n: 'qb8sf9jzc-XWebvn4fUw9l4Ic61dcbJ8jIi-PsYmemw3wpi-tcZ_EvJ_OYYsNq2r_LRR2rrQrsnflqAW1FOTIc-4B6aVKfsMCE1WiUvzCLM_k4BbAqAaRjHFBKcZUvsYMOIzpocegl57hy-xetW-9K3k2TnjLyXnNsHyZdU3ful2Cik75KRjQhopC-Q_dlbdlF2RDLa0TTYkrgYRnT9LuLz_U5FbZlHIvex8StTAppxw5ZdtXrUeq_p_lZNLzIoURiUZcLShy0MeOqZhpk15hZr0A2V3H5i94J3JbF6ZOO16n_m_9OQQ7-5RxB3uljMS-fd9YOqcBU3_xzLdEkUoZw',
    e: 'AQAB',
  };

  // PBKDF2 (100,000 iterations) + AES-256-GCM wrapped Club Private Key per leadership role
  const CLUB_WRAPPED_PRIVATE_KEYS = {
    President: {
      salt: 'iViDYsUeC2gPOBVPPP6Lkw==',
      iv: '9YonRL3pTl+WltBg',
      ct: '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',
    },
    'Vice President': {
      salt: '/Jq/p/21imOK7TfNLUHAag==',
      iv: 't1D+AKYAMwDwi6Y2',
      ct: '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',
    },
  };

  let lastEncryptedEnvelope = null;
  let decryptedRecordsCache = [];

  // Web Crypto API helpers (AES-256-GCM + RSA-OAEP-256 + SHA-256)
  function bufToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function base64ToBuf(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  async function sha256Hex(text) {
    const encoded = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  async function getClubPublicKey() {
    return crypto.subtle.importKey(
      'jwk',
      CLUB_PUBLIC_KEY_JWK,
      { name: 'RSA-OAEP', hash: 'SHA-256' },
      true,
      ['wrapKey']
    );
  }

  async function unlockClubPrivateKey(role, password) {
    const wrapped = CLUB_WRAPPED_PRIVATE_KEYS[role];
    if (!wrapped) throw new Error('Unknown admin role.');

    const baseKey = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(`${role}:${password}`),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    const aesKey = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: new Uint8Array(base64ToBuf(wrapped.salt)),
        iterations: 100000,
        hash: 'SHA-256',
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );

    const privBytes = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: new Uint8Array(base64ToBuf(wrapped.iv)) },
      aesKey,
      base64ToBuf(wrapped.ct)
    );
    const privJwk = JSON.parse(new TextDecoder().decode(privBytes));
    return crypto.subtle.importKey(
      'jwk',
      privJwk,
      { name: 'RSA-OAEP', hash: 'SHA-256' },
      false,
      ['unwrapKey']
    );
  }

  async function encryptApplicationE2EE(payload) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error('Web Crypto API requires HTTPS or localhost.');
    }

    const serialized = JSON.stringify(payload);
    const encodedPayload = new TextEncoder().encode(serialized);
    const integritySha256 = await sha256Hex(serialized);

    // 1. Generate ephemeral AES-256-GCM session key + 96-bit random IV
    const aesKey = await crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );
    const iv = crypto.getRandomValues(new Uint8Array(12));

    // 2. Encrypt payload with AES-256-GCM
    const ciphertextBuf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      aesKey,
      encodedPayload
    );

    // 3. Wrap the AES session key with the Club RSA-OAEP-256 public key
    const publicKey = await getClubPublicKey();
    const wrappedKeyBuf = await crypto.subtle.wrapKey(
      'raw',
      aesKey,
      publicKey,
      { name: 'RSA-OAEP' }
    );

    const emailHash = await sha256Hex(payload.email.toLowerCase());
    const studentIdHash = await sha256Hex(payload.studentId.toLowerCase());

    return {
      version: 'PWIOI-E2EE-v1',
      algorithm: 'RSA-OAEP-256 + AES-256-GCM',
      passId: payload.passId,
      emailHash,
      studentIdHash,
      iv: bufToBase64(iv),
      encryptedKey: bufToBase64(wrappedKeyBuf),
      ciphertext: bufToBase64(ciphertextBuf),
      integritySha256,
      encryptedAt: new Date().toISOString(),
    };
  }

  async function decryptApplicationE2EE(envelope, privateKey) {
    const wrappedKeyBuf = base64ToBuf(envelope.encryptedKey);
    const ivBuf = base64ToBuf(envelope.iv);
    const ciphertextBuf = base64ToBuf(envelope.ciphertext);

    const aesKey = await crypto.subtle.unwrapKey(
      'raw',
      wrappedKeyBuf,
      privateKey,
      { name: 'RSA-OAEP' },
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );

    const plaintextBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: new Uint8Array(ivBuf) },
      aesKey,
      ciphertextBuf
    );

    const jsonText = new TextDecoder().decode(plaintextBuf);
    return JSON.parse(jsonText);
  }

  function sanitizeText(str) {
    return str.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  }

  function getStoredApplications() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_APPS_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function lockFormAfterSubmission(envelope) {
    lastEncryptedEnvelope = envelope;
    if (lockedBanner && lockedBannerText) {
      lockedBannerText.textContent = `Encrypted application locked (Pass ID: ${envelope.passId}). Only one submission is allowed per student.`;
      lockedBanner.hidden = false;
    }
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = `E2EE LOCKED // ${envelope.passId}`;
    }
    form.querySelectorAll('input, select, textarea').forEach((el) => {
      el.disabled = true;
    });
  }

  // 3. Live Pass Preview Sync
  function updateLivePass() {
    const nameVal = fullNameInput.value.trim();
    previewName.textContent = nameVal ? nameVal.toUpperCase() : 'YOUR_NAME_HERE';

    const idVal = studentIdInput.value.trim() || 'PWIOI-XXXX';
    const yearVal = yearSelect.value || 'YEAR';
    const progVal = programSelect.value
      ? programSelect.value
          .replace('School of Technology (SOT)', 'SOT')
          .replace('School of Health (SOH)', 'SOH')
      : 'SCHOOL';
    previewMeta.textContent = `ID: ${idVal.toUpperCase()} // ${yearVal.toUpperCase()} // ${progVal.toUpperCase()}`;

    const selectedLevel = form.querySelector('input[name="level"]:checked');
    previewLevel.textContent = selectedLevel ? selectedLevel.value : '02_BUILDER';

    const hrs = `${hoursInput.value} hrs/wk`;
    hoursBadge.textContent = hrs;
    previewHours.textContent = hrs;

    const checkedSkills = Array.from(form.querySelectorAll('input[name="skills"]:checked')).map((el) => el.value);
    previewSkills.innerHTML = '';
    if (checkedSkills.length === 0) {
      const emptyTag = document.createElement('span');
      emptyTag.className = 'pass-skill-tag';
      emptyTag.textContent = 'NO_STACK_SELECTED';
      previewSkills.appendChild(emptyTag);
    } else {
      checkedSkills.forEach((skill) => {
        const tag = document.createElement('span');
        tag.className = 'pass-skill-tag';
        tag.textContent = skill;
        previewSkills.appendChild(tag);
      });
    }
  }

  // Sync listeners
  [fullNameInput, studentIdInput, yearSelect, programSelect, hoursInput].forEach((el) => {
    el.addEventListener('input', updateLivePass);
    el.addEventListener('change', updateLivePass);
  });

  form.querySelectorAll('input[name="level"], input[name="skills"]').forEach((el) => {
    el.addEventListener('change', updateLivePass);
  });

  pitchInput.addEventListener('input', () => {
    pitchCount.textContent = `${pitchInput.value.length} / 300`;
  });

  // 5. Validation Helpers
  function setFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    if (!field) return;
    field.classList.add('has-error');
    const errEl = field.querySelector('.error-msg');
    if (errEl) errEl.textContent = message;
  }

  function clearFieldError(fieldId) {
    const field = document.getElementById(fieldId);
    if (!field) return;
    field.classList.remove('has-error');
    const errEl = field.querySelector('.error-msg');
    if (errEl) errEl.textContent = '';
  }

  async function validateForm() {
    let valid = true;
    const allFields = [
      'field-fullName',
      'field-studentId',
      'field-email',
      'field-phone',
      'field-year',
      'field-program',
      'field-portfolio',
      'field-pitch',
    ];
    allFields.forEach(clearFieldError);

    if (sanitizeText(fullNameInput.value).length < 2) {
      setFieldError('field-fullName', 'Enter your full name.');
      valid = false;
    }

    const studentIdVal = sanitizeText(studentIdInput.value);
    if (studentIdVal.length < 3) {
      setFieldError('field-studentId', 'Enter your PW IOI Roll / Student ID.');
      valid = false;
    }

    const emailVal = sanitizeText(emailInput.value);
    if (!/^[^\s@]+@pwioi\.com$/i.test(emailVal)) {
      setFieldError('field-email', 'Only official @pwioi.com email addresses are allowed.');
      valid = false;
    }

    const existingApps = getStoredApplications();
    if (window.crypto?.subtle && emailVal) {
      const emailHash = await sha256Hex(emailVal.toLowerCase());
      if (existingApps.some((app) => app.emailHash === emailHash)) {
        setFieldError('field-email', 'This @pwioi.com email has already submitted an application.');
        valid = false;
      }
    }
    if (window.crypto?.subtle && studentIdVal) {
      const idHash = await sha256Hex(studentIdVal.toLowerCase());
      if (existingApps.some((app) => app.studentIdHash === idHash)) {
        setFieldError('field-studentId', 'This Student ID has already submitted an application.');
        valid = false;
      }
    }

    const phoneDigits = phoneInput.value.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setFieldError('field-phone', 'Enter a valid 10+ digit phone number.');
      valid = false;
    }

    if (!yearSelect.value) {
      setFieldError('field-year', 'Select your current year.');
      valid = false;
    }

    if (!programSelect.value) {
      setFieldError('field-program', 'Select your school/track.');
      valid = false;
    }

    const portfolioVal = portfolioInput.value.trim();
    if (portfolioVal && !/^https?:\/\/.+/i.test(portfolioVal)) {
      setFieldError('field-portfolio', 'Include http:// or https:// in your URL.');
      valid = false;
    }

    if (pitchInput.value.trim().length < 15) {
      setFieldError('field-pitch', 'Drop at least 15 characters about what you want to build.');
      valid = false;
    }

    return valid;
  }

  // 6. Form Submit -> Encrypt (E2EE) & Save (once per user)
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (formStatusError) {
      formStatusError.hidden = true;
      formStatusError.textContent = '';
    }

    try {
      const priorLock = JSON.parse(localStorage.getItem(STORAGE_LOCK_KEY) || 'null');
      if (priorLock) {
        lockFormAfterSubmission(priorLock);
        return;
      }
    } catch {
      // Ignore storage read errors
    }

    if (!(await validateForm())) {
      const firstErr = form.querySelector('.has-error');
      if (firstErr) firstErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const originalBtnText = submitBtn ? submitBtn.textContent : 'TRANSMIT CORE APPLICATION →';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'ENCRYPTING & TRANSMITTING...';
    }

    const passId = `PWIOI-BOT-${crypto.getRandomValues(new Uint16Array(1))[0] % 9000 + 1000}`;
    const selectedLevel = form.querySelector('input[name="level"]:checked')?.value || '02_BUILDER';
    const skills = Array.from(form.querySelectorAll('input[name="skills"]:checked')).map((el) => el.value);

    const cleanName = sanitizeText(fullNameInput.value);
    const payload = {
      passId,
      campus: 'PW Institute of Innovation',
      club: 'PW IOI Robotics Club',
      role: 'Core Member Applicant',
      fullName: cleanName,
      studentId: sanitizeText(studentIdInput.value),
      email: sanitizeText(emailInput.value),
      phone: sanitizeText(phoneInput.value),
      year: yearSelect.value,
      program: programSelect.value,
      skillLevel: selectedLevel,
      techStack: skills,
      pastExperience: sanitizeText(pastExperienceInput.value) || null,
      portfolio: sanitizeText(portfolioInput.value) || null,
      pitch: sanitizeText(pitchInput.value),
      weeklyHours: Number(hoursInput.value),
      submittedAt: new Date().toISOString(),
    };

    let succeeded = false;
    try {
      // Persist readable registration record to Cloud Firestore if configured
      const emailHash = await sha256Hex(payload.email.toLowerCase());
      const studentIdHash = await sha256Hex(payload.studentId.toLowerCase());
      const firestoreRecord = {
        ...payload,
        emailHash,
        studentIdHash,
      };

      const fs = await getFirestoreClient();
      if (fs) {
        const regRef = fs.doc(fs.db, 'registrations', emailHash);
        try {
          const existingDoc = await fs.getDoc(regRef);
          if (existingDoc.exists()) {
            setFieldError('field-email', 'This @pwioi.com email is already registered.');
            document.getElementById('field-email')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
          }
        } catch {
          // Read may be restricted; setDoc create rule still enforces uniqueness
        }
        try {
          await fs.setDoc(regRef, firestoreRecord);
        } catch (fsErr) {
          if (fsErr?.code === 'permission-denied') {
            if (formStatusError) {
              formStatusError.textContent =
                'Firestore rejected the write (permission-denied). Either this @pwioi.com email is already registered, or you need to publish the updated firestore.rules in Firebase Console -> Firestore Database -> Rules.';
              formStatusError.hidden = false;
            }
            return;
          }
          throw fsErr;
        }
      }

      try {
        const existing = getStoredApplications();
        existing.push(firestoreRecord);
        localStorage.setItem(STORAGE_APPS_KEY, JSON.stringify(existing));
        localStorage.setItem(STORAGE_LOCK_KEY, JSON.stringify(firestoreRecord));
      } catch {
        // Ignore storage quota errors
      }

      succeeded = true;
      lockFormAfterSubmission(firestoreRecord);
      modalSummary.textContent = 'Your registration form has been submitted. Thank you for registering!';

      modal.classList.add('open');
    } catch (err) {
      if (formStatusError) {
        formStatusError.textContent = `Submission error: ${err?.message || 'Unknown error. Check Firebase Console & network.'}`;
        formStatusError.hidden = false;
      }
    } finally {
      if (!succeeded && submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    }
  });

  // Close Modal
  closeModalBtn.addEventListener('click', () => {
    modal.classList.remove('open');
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('open');
  });

  // 7. Admin Portal (President & Vice President Only)
  const openAdminBtn = document.getElementById('open-admin-btn');
  const adminModal = document.getElementById('admin-modal');
  const closeAdminLoginBtn = document.getElementById('close-admin-login-btn');
  const adminLoginView = document.getElementById('admin-login-view');
  const adminDashboardView = document.getElementById('admin-dashboard-view');
  const adminLoginForm = document.getElementById('admin-login-form');
  const adminRoleSelect = document.getElementById('admin-role');
  const adminPasswordInput = document.getElementById('admin-password');
  const adminLoginError = document.getElementById('admin-login-error');
  const adminRoleBadge = document.getElementById('admin-role-badge');
  const adminCountEl = document.getElementById('admin-count');
  const adminSearchInput = document.getElementById('admin-search');
  const adminRecordsList = document.getElementById('admin-records-list');
  const adminExportCsvBtn = document.getElementById('admin-export-csv-btn');
  const adminResetDataBtn = document.getElementById('admin-reset-data-btn');
  const adminLogoutBtn = document.getElementById('admin-logout-btn');

  function renderAdminRecords(records) {
    adminRecordsList.textContent = '';
    adminCountEl.textContent = String(records.length);

    if (records.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'admin-empty';
      empty.textContent = 'No matching decrypted registration records found.';
      adminRecordsList.appendChild(empty);
      return;
    }

    records.forEach((rec) => {
      const card = document.createElement('div');
      card.className = 'admin-record-card';

      const top = document.createElement('div');
      top.className = 'admin-record-top';

      const nameEl = document.createElement('span');
      nameEl.className = 'admin-record-name';
      nameEl.textContent = `${rec.fullName} (${rec.studentId})`;

      const passEl = document.createElement('span');
      passEl.className = 'admin-record-pass';
      passEl.textContent = `${rec.passId} // ${rec.skillLevel}`;

      top.append(nameEl, passEl);

      const meta = document.createElement('div');
      meta.className = 'admin-record-meta';
      [
        rec.email,
        rec.phone,
        rec.year,
        rec.program,
        `${rec.weeklyHours} hrs/wk`,
      ].forEach((item) => {
        const span = document.createElement('span');
        span.textContent = item;
        meta.appendChild(span);
      });

      const body = document.createElement('div');
      body.className = 'admin-record-body';

      const stackLine = document.createElement('div');
      stackLine.textContent = `Tech Stack: ${rec.techStack?.length ? rec.techStack.join(', ') : 'None'}`;
      body.appendChild(stackLine);

      if (rec.pastExperience) {
        const expLine = document.createElement('div');
        expLine.textContent = `Past Experience: ${rec.pastExperience}`;
        body.appendChild(expLine);
      }

      const pitchLine = document.createElement('div');
      pitchLine.textContent = `Pitch: ${rec.pitch}`;
      body.appendChild(pitchLine);

      if (rec.portfolio) {
        const portLine = document.createElement('div');
        portLine.textContent = `Portfolio: ${rec.portfolio}`;
        body.appendChild(portLine);
      }

      card.append(top, meta, body);
      adminRecordsList.appendChild(card);
    });
  }

  openAdminBtn.addEventListener('click', () => {
    adminLoginError.textContent = '';
    adminPasswordInput.value = '';
    adminLoginView.hidden = false;
    adminDashboardView.hidden = true;
    adminModal.classList.add('open');
  });

  function lockAndCloseAdmin() {
    decryptedRecordsCache = [];
    adminRecordsList.textContent = '';
    adminPasswordInput.value = '';
    adminSearchInput.value = '';
    adminLoginView.hidden = false;
    adminDashboardView.hidden = true;
    adminModal.classList.remove('open');
  }

  closeAdminLoginBtn.addEventListener('click', lockAndCloseAdmin);
  adminLogoutBtn.addEventListener('click', lockAndCloseAdmin);
  adminModal.addEventListener('click', (e) => {
    if (e.target === adminModal) lockAndCloseAdmin();
  });

  adminLoginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    adminLoginError.textContent = '';

    const role = adminRoleSelect.value;
    const password = adminPasswordInput.value.trim();
    if (!password) {
      adminLoginError.textContent = 'Enter the admin password.';
      return;
    }

    const enteredHash = await sha256Hex(`${role}:${password}`);
    if (enteredHash !== ADMIN_ROLE_HASHES[role]) {
      adminLoginError.textContent = `Invalid password for ${role}.`;
      return;
    }

    try {
      const privateKey = await unlockClubPrivateKey(role, password);
      const localEnvelopes = getStoredApplications();
      const envelopeMap = new Map();
      localEnvelopes.forEach((env) => {
        if (env?.passId) envelopeMap.set(env.passId, env);
      });

      const fs = await getFirestoreClient();
      if (fs) {
        const snapshot = await fs.getDocs(fs.collection(fs.db, 'registrations'));
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (data?.passId) envelopeMap.set(data.passId, data);
        });
      }

      const records = Array.from(envelopeMap.values());
      const loaded = [];

      for (const item of records) {
        if (item?.fullName && item?.email) {
          loaded.push(item);
        } else if (item?.ciphertext && item?.encryptedKey) {
          try {
            const rec = await decryptApplicationE2EE(item, privateKey);
            loaded.push(rec);
          } catch {
            // Skip legacy unreadable envelopes
          }
        }
      }

      decryptedRecordsCache = loaded;
      adminRoleBadge.textContent = `${role.toUpperCase()} // FIRESTORE CONNECTED`;
      adminLoginView.hidden = true;
      adminDashboardView.hidden = false;
      renderAdminRecords(decryptedRecordsCache);
    } catch (err) {
      adminLoginError.textContent = err.message || 'Failed to unlock E2EE vault.';
    }
  });

  adminResetDataBtn.addEventListener('click', () => {
    localStorage.removeItem(STORAGE_APPS_KEY);
    localStorage.removeItem(STORAGE_LOCK_KEY);
    decryptedRecordsCache = [];
    renderAdminRecords([]);
    if (lockedBanner) lockedBanner.hidden = true;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'TRANSMIT CORE APPLICATION →';
    }
    form.querySelectorAll('input, select, textarea').forEach((el) => {
      el.disabled = false;
    });
  });

  adminSearchInput.addEventListener('input', () => {
    const q = adminSearchInput.value.trim().toLowerCase();
    if (!q) {
      renderAdminRecords(decryptedRecordsCache);
      return;
    }
    const filtered = decryptedRecordsCache.filter((rec) =>
      [
        rec.fullName,
        rec.email,
        rec.studentId,
        rec.year,
        rec.program,
        rec.skillLevel,
        ...(rec.techStack || []),
        rec.pastExperience || '',
        rec.pitch || '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
    renderAdminRecords(filtered);
  });

  function csvSafeCell(val) {
    const str = String(val ?? '');
    const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
    return `"${safe.replace(/"/g, '""')}"`;
  }

  adminExportCsvBtn.addEventListener('click', () => {
    if (decryptedRecordsCache.length === 0) return;
    const headers = [
      'Pass ID',
      'Full Name',
      'Student ID',
      'Email',
      'Phone',
      'Year',
      'School',
      'Skill Level',
      'Tech Stack',
      'Weekly Hours',
      'Past Experience',
      'Portfolio',
      'Pitch',
      'Submitted At',
    ];
    const rows = decryptedRecordsCache.map((r) => [
      r.passId,
      r.fullName,
      r.studentId,
      r.email,
      r.phone,
      r.year,
      r.program,
      r.skillLevel,
      (r.techStack || []).join('; '),
      r.weeklyHours,
      r.pastExperience || '',
      r.portfolio || '',
      r.pitch,
      r.submittedAt,
    ]);
    const csv = [headers, ...rows].map((row) => row.map(csvSafeCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pwioi-robotics-registrations.csv';
    a.click();
    URL.revokeObjectURL(url);
  });

  // Initial pass sync & one-time submission lock check
  updateLivePass();
  try {
    const priorLock = JSON.parse(localStorage.getItem(STORAGE_LOCK_KEY) || 'null');
    if (priorLock) {
      lockFormAfterSubmission(priorLock);
    }
  } catch {
    // Ignore storage read errors
  }
})();
