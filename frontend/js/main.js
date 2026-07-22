/**
 * Cloud Portfolio Hub — Main Frontend JS
 * Handles: data fetching, rendering, theme, animations, typewriter
 */

'use strict';

/* ── State ───────────────────────────────────────────────── */
let allSkills    = [];
let allProjects  = [];
let allVideos    = [];
let activeProjectStatus   = 'All';
let activeVideoCategory   = 'All';

/* ── Init ────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  initParticles();
  initNavScroll();
  initScrollSpy();
  initScrollAnimations();

  await Promise.all([
    loadProfile(),
    loadSkills(),
    loadProjects(),
    loadVideos()
  ]);

  hideLoader();
  startTypewriter();
});

/* ── Theme ───────────────────────────────────────────────── */
function initTheme() {
  const saved = localStorage.getItem('portfolio-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcons(saved);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('portfolio-theme', next);
  updateThemeIcons(next);
}

function updateThemeIcons(theme) {
  const icon = theme === 'dark' ? 'fa-sun' : 'fa-moon';
  document.querySelectorAll('#themeIconDesktop, #themeIconMobile')
    .forEach(el => { el.className = `fas ${icon}`; });
}

/* ── Particles ───────────────────────────────────────────── */
function initParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  const count = window.innerWidth < 768 ? 8 : 15;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 4 + 2;
    p.style.cssText = `
      width:${size}px; height:${size}px;
      left:${Math.random() * 100}%;
      animation-duration:${Math.random() * 15 + 10}s;
      animation-delay:${Math.random() * 10}s;
    `;
    container.appendChild(p);
  }
}

/* ── Navbar scroll ───────────────────────────────────────── */
function initNavScroll() {
  const nav = document.getElementById('mainNav');
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 20);
  }, { passive: true });
}

/* ── Scroll spy (active nav link) ───────────────────────── */
function initScrollSpy() {
  const sections = document.querySelectorAll('section[id]');
  const links    = document.querySelectorAll('.nav-link[href^="#"]');

  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        links.forEach(l => l.classList.remove('active'));
        const active = document.querySelector(`.nav-link[href="#${entry.target.id}"]`);
        if (active) active.classList.add('active');
      }
    });
  }, { threshold: 0.35 });

  sections.forEach(s => obs.observe(s));
}

/* ── Scroll animations ───────────────────────────────────── */
function initScrollAnimations() {
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.animate-on-scroll, .stagger')
    .forEach(el => obs.observe(el));
}

/* ── Skill bar animation ─────────────────────────────────── */
function animateSkillBars() {
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const bar = entry.target.querySelector('.skill-bar');
        if (bar) bar.style.width = bar.dataset.level + '%';
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  document.querySelectorAll('.skill-card').forEach(card => obs.observe(card));
}

/* ── Typewriter ──────────────────────────────────────────── */
function startTypewriter() {
  const el = document.getElementById('typewriterText');
  if (!el) return;

  const phrases = [
    'AWS Certified Solutions Architect',
    'Cloud Infrastructure Engineer',
    'DevOps & CI/CD Specialist',
    'Terraform & IaC Expert',
    'Kubernetes & Docker Enthusiast'
  ];

  let phraseIdx = 0, charIdx = 0, deleting = false;

  const tick = () => {
    const phrase = phrases[phraseIdx];
    el.textContent = deleting
      ? phrase.substring(0, charIdx--)
      : phrase.substring(0, charIdx++);

    if (!deleting && charIdx > phrase.length) {
      deleting = true;
      setTimeout(tick, 2000);
    } else if (deleting && charIdx < 0) {
      deleting = false;
      phraseIdx = (phraseIdx + 1) % phrases.length;
      setTimeout(tick, 400);
    } else {
      setTimeout(tick, deleting ? 45 : 80);
    }
  };
  tick();
}

/* ── Loader ──────────────────────────────────────────────── */
function hideLoader() {
  const overlay = document.getElementById('loadingOverlay');
  if (overlay) {
    overlay.classList.add('fade-out');
    setTimeout(() => overlay.remove(), 600);
  }
}

/* ══════════════════════════════════════════════════════════
   API helpers
════════════════════════════════════════════════════════════ */
async function apiFetch(path) {
  try {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    console.warn(`API fetch failed: ${path}`, e.message);
    return null;
  }
}

/* ══════════════════════════════════════════════════════════
   PROFILE
════════════════════════════════════════════════════════════ */
async function loadProfile() {
  const data = await apiFetch('/api/profile');
  if (!data?.data?.profile) return;
  const p = data.data.profile;

  // Name & title
  const nameEl = document.getElementById('heroName');
  if (nameEl && p.name) nameEl.textContent = p.name;

  // Bio
  const bioEl = document.getElementById('heroBio');
  if (bioEl && p.bio) bioEl.textContent = p.bio;

  // Photo
  const photoEl = document.getElementById('profilePhoto');
  if (photoEl && p.photo_url) {
    photoEl.src = p.photo_url;
    photoEl.alt = p.name;
  }

  // Stats
  if (p.years_experience) document.getElementById('statsYears').textContent  = p.years_experience + '+';
  if (p.projects_count)   document.getElementById('statsProjects').textContent = p.projects_count + '+';
  if (p.certifications_count) document.getElementById('statsCerts').textContent = p.certifications_count + '+';

  // Buttons
  const resumeBtn = document.getElementById('resumeBtn');
  if (resumeBtn) {
    if (p.resume_url) { resumeBtn.href = p.resume_url; resumeBtn.style.display = ''; }
    else resumeBtn.style.display = 'none';
  }

  const githubBtn = document.getElementById('githubBtn');
  if (githubBtn && p.github_url) githubBtn.href = p.github_url;

  const linkedinBtn = document.getElementById('linkedinBtn');
  if (linkedinBtn && p.linkedin_url) linkedinBtn.href = p.linkedin_url;

  // Footer socials
  if (p.github_url)   setHref('footerGithub', p.github_url);
  if (p.linkedin_url) setHref('footerLinkedin', p.linkedin_url);
  if (p.twitter_url)  setHref('footerTwitter', p.twitter_url);
  if (p.youtube_url)  setHref('footerYoutube', p.youtube_url);

  // Page title
  if (p.name) document.title = `${p.name} — Cloud Portfolio Hub`;
}

function setHref(id, url) {
  const el = document.getElementById(id);
  if (el) el.href = url;
}

/* ══════════════════════════════════════════════════════════
   SKILLS
════════════════════════════════════════════════════════════ */
async function loadSkills() {
  const data = await apiFetch('/api/skills?featured=true');
  if (!data?.data) return;
  allSkills = data.data.skills || [];

  renderSkills(allSkills);
}

function renderSkills(skills) {
  const grid  = document.getElementById('skillsGrid');
  const empty = document.getElementById('skillsEmpty');
  if (!grid) return;

  if (!skills.length) {
    grid.innerHTML = '';
    if (empty) empty.style.display = 'block';
    return;
  }
  if (empty) empty.style.display = 'none';

  grid.innerHTML = skills.map(s => `
    <div class="col-6 col-md-4 col-lg-3">
      <div class="glass-card skill-card">
        <div class="skill-name">${escHtml(s.name)}</div>
        <div class="skill-desc">${escHtml(s.description || '')}</div>
      </div>
    </div>
  `).join('');

  // Re-observe for stagger
  grid.classList.remove('visible');
  requestAnimationFrame(() => {
    grid.classList.add('visible');
  });
}

/* ══════════════════════════════════════════════════════════
   PROJECTS
════════════════════════════════════════════════════════════ */
async function loadProjects() {
  const data = await apiFetch('/api/projects');
  if (!data?.data) return;
  allProjects = data.data.projects || [];
  renderProjects(allProjects);
  renderProjectLinks(allProjects);
}

function renderProjects(projects) {
  const grid  = document.getElementById('projectsGrid');
  const empty = document.getElementById('projectsEmpty');
  if (!grid) return;

  if (!projects.length) {
    grid.innerHTML = '';
    if (empty) empty.style.display = 'block';
    return;
  }
  if (empty) empty.style.display = 'none';

  grid.innerHTML = projects.map(p => {
    const techs = (Array.isArray(p.technologies) ? p.technologies : []).slice(0, 4);
    const awsServices = (Array.isArray(p.aws_services) ? p.aws_services : []).slice(0, 3);
    const statusClass = `status-${(p.status || 'completed').toLowerCase().replace(' ', '-')}`;
    const thumbSrc = p.thumbnail_url || '/images/project-placeholder.svg';

    return `
      <div class="col-md-6 col-lg-4">
        <div class="glass-card project-card h-100">
          <div class="project-thumb">
            <img src="${thumbSrc}" alt="${escHtml(p.title)}"
                 onerror="this.src='/images/project-placeholder.svg'" loading="lazy" />
            <div class="project-thumb-overlay">
              ${p.demo_video_url ? `
                <button class="project-thumb-play" onclick="playVideo('${p.demo_video_url}','${escHtml(p.title)}','')">
                  <i class="fas fa-play"></i>
                </button>` : ''}
            </div>
          </div>
          <div class="project-body d-flex flex-column h-100">
            <div class="project-status ${statusClass}">${p.status || 'Completed'}</div>
            <h3 class="project-title">${escHtml(p.title)}</h3>
            <p class="project-desc">${escHtml(p.short_description || p.description || '')}</p>
            <div class="tech-tags">
              ${techs.map(t => `<span class="tech-tag">${escHtml(t)}</span>`).join('')}
              ${awsServices.map(a => `<span class="tech-tag aws-tag"><i class="fab fa-aws me-1"></i>${escHtml(a)}</span>`).join('')}
            </div>
            <div class="project-links mt-auto">
              ${p.github_url ? `
                <a href="${p.github_url}" class="project-link project-link-github" target="_blank" rel="noopener">
                  <i class="fab fa-github"></i> Code
                </a>` : ''}
              ${p.live_demo_url ? `
                <a href="${p.live_demo_url}" class="project-link project-link-demo" target="_blank" rel="noopener">
                  <i class="fas fa-external-link-alt"></i> Demo
                </a>` : ''}
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  grid.classList.remove('visible');
  requestAnimationFrame(() => grid.classList.add('visible'));
}

function renderProjectLinks(projects) {
  const grid  = document.getElementById('linksGrid');
  const empty = document.getElementById('linksEmpty');
  if (!grid) return;

  if (!projects.length) {
    grid.innerHTML = '';
    if (empty) empty.style.display = 'block';
    return;
  }
  if (empty) empty.style.display = 'none';

  grid.innerHTML = projects.map(p => {
    const techs = (Array.isArray(p.technologies) ? p.technologies : []).slice(0, 5);
    const aws   = (Array.isArray(p.aws_services)  ? p.aws_services  : []).slice(0, 3);

    return `
      <div class="col-md-6 col-lg-4">
        <div class="glass-card p-3 h-100 d-flex flex-column">
          <h6 class="fw-700 mb-2" style="font-size:0.95rem;font-weight:700">${escHtml(p.title)}</h6>
          <div class="tech-tags mb-2">
            ${techs.map(t => `<span class="tech-tag">${escHtml(t)}</span>`).join('')}
            ${aws.map(a => `<span class="tech-tag aws-tag">${escHtml(a)}</span>`).join('')}
          </div>
          <div class="d-flex gap-2 mt-auto flex-wrap">
            ${p.github_url ? `
              <a href="${p.github_url}" class="project-link project-link-github" target="_blank" rel="noopener" style="font-size:0.78rem;padding:0.3rem 0.7rem">
                <i class="fab fa-github"></i> GitHub
              </a>` : '<span style="font-size:0.75rem;color:var(--text-muted)">No repo</span>'}
            ${p.live_demo_url ? `
              <a href="${p.live_demo_url}" class="project-link project-link-demo" target="_blank" rel="noopener" style="font-size:0.78rem;padding:0.3rem 0.7rem">
                <i class="fas fa-globe"></i> Live Demo
              </a>` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');

  grid.classList.remove('visible');
  requestAnimationFrame(() => grid.classList.add('visible'));
}

function filterProjects() {
  const q = document.getElementById('projectSearch')?.value.toLowerCase() || '';
  const filtered = allProjects.filter(p =>
    (activeProjectStatus === 'All' || p.status === activeProjectStatus) &&
    (!q || p.title.toLowerCase().includes(q) ||
           (p.description || '').toLowerCase().includes(q) ||
           JSON.stringify(p.technologies || []).toLowerCase().includes(q))
  );
  renderProjects(filtered);
}

function filterProjectStatus(status, el) {
  activeProjectStatus = status;
  document.querySelectorAll('#projectStatusFilters .category-pill').forEach(p => p.classList.remove('active'));
  if (el) el.classList.add('active');
  filterProjects();
}

/* ══════════════════════════════════════════════════════════
   VIDEOS
════════════════════════════════════════════════════════════ */
async function loadVideos() {
  const data = await apiFetch('/api/videos?featured=true');
  if (!data?.data) return;
  allVideos = data.data.videos || [];
  renderVideos(allVideos);
}

function renderVideos(videos) {
  const grid  = document.getElementById('videosGrid');
  const empty = document.getElementById('videosEmpty');
  if (!grid) return;

  if (!videos.length) {
    grid.innerHTML = '';
    if (empty) empty.style.display = 'block';
    return;
  }
  if (empty) empty.style.display = 'none';

  grid.innerHTML = videos.map(v => {
    const thumb = v.thumbnail_url || '/images/video-placeholder.svg';
    return `
      <div class="col-md-6 col-lg-4">
        <div class="glass-card video-card" onclick="playVideo('${v.video_url}','${escHtml(v.title)}','${escHtml(v.description || '')}')">
          <div class="video-thumb">
            <img src="${thumb}" alt="${escHtml(v.title)}"
                 onerror="this.src='/images/video-placeholder.svg'" loading="lazy" />
            <div class="video-play-btn"><i class="fas fa-play"></i></div>
            ${v.duration_label ? `<div class="video-duration">${escHtml(v.duration_label)}</div>` : ''}
          </div>
          <div class="video-body">
            <div class="video-category">${v.category || 'Demo'}</div>
            <div class="video-title">${escHtml(v.title)}</div>
            <div class="video-desc">${escHtml(v.description || '')}</div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  grid.classList.remove('visible');
  requestAnimationFrame(() => grid.classList.add('visible'));
}

function filterVideoCategory(cat, el) {
  activeVideoCategory = cat;
  document.querySelectorAll('#videoCategoryFilters .category-pill').forEach(p => p.classList.remove('active'));
  if (el) el.classList.add('active');

  const filtered = cat === 'All' ? allVideos : allVideos.filter(v => v.category === cat);
  renderVideos(filtered);
}

/* ── Video modal player ──────────────────────────────────── */
function playVideo(url, title, desc) {
  const modal  = document.getElementById('videoModal');
  const player = document.getElementById('videoModalPlayer');
  const titleEl = document.getElementById('videoModalTitle');
  const descEl  = document.getElementById('videoModalDesc');

  if (!modal || !player) return;

  if (titleEl) titleEl.textContent = title;
  if (descEl)  descEl.textContent  = desc;
  player.src = url;
  player.load();

  const bsModal = new bootstrap.Modal(modal);
  bsModal.show();

  // Pause on close
  modal.addEventListener('hidden.bs.modal', () => {
    player.pause();
    player.src = '';
  }, { once: true });
}

/* ══════════════════════════════════════════════════════════
   TOAST
════════════════════════════════════════════════════════════ */
function showToast(message, type = 'info', duration = 4000) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const icons = { success: 'fa-check-circle', error: 'fa-times-circle', info: 'fa-info-circle' };
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i>${message}`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/* ── Escape HTML ─────────────────────────────────────────── */
function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ── Expose globals ──────────────────────────────────────── */
window.toggleTheme          = toggleTheme;
window.filterProjects       = filterProjects;
window.filterProjectStatus  = filterProjectStatus;
window.filterVideoCategory  = filterVideoCategory;
window.playVideo            = playVideo;
window.showToast            = showToast;
