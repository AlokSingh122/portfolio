/**
 * Cloud Portfolio Hub — Admin Dashboard JS
 * Handles: auth guard, CRUD for skills/projects/videos/certificates,
 * profile management, file uploads to S3, theme, sidebar
 */
'use strict';

/* ── State ───────────────────────────────────────────────── */
const API = '/api';
let currentSection = 'dashboard';
let cachedSkills = [], cachedProjects = [], cachedVideos = [], cachedCerts = [];
let pendingDelete = null; // { type, id }

/* ── Auth Guard ──────────────────────────────────────────── */
function getToken() { return localStorage.getItem('admin_token'); }

function authHeaders(json = true) {
  const headers = { Authorization: `Bearer ${getToken()}` };
  if (json) headers['Content-Type'] = 'application/json';
  return headers;
}

function requireAuth() {
  if (!getToken()) {
    window.location.href = '/admin/login.html';
    return false;
  }
  return true;
}

function logout() {
  localStorage.removeItem('admin_token');
  localStorage.removeItem('admin_user');
  fetch(`${API}/auth/logout`, { method: 'POST' }).finally(() => {
    window.location.href = '/admin/login.html';
  });
}

/* ── Init ────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', async () => {
  if (!requireAuth()) return;

  initTheme();
  initUserDisplay();
  initGreeting();
  initIconPreview();
  initFilePreview();
  initDashboardActions();

  await loadDashboard();
});

function initDashboardActions() {
  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;

    const action = target.getAttribute('data-action');
    const section = target.getAttribute('data-section');
    const modal = target.getAttribute('data-modal');

    if (action === 'toggle-sidebar') {
      toggleSidebar();
      return;
    }

    if (action === 'toggle-theme') {
      toggleTheme();
      return;
    }

    if (action === 'logout') {
      logout();
      return;
    }

    if (action === 'show-section') {
      showSection(section, target);
      return;
    }

    if (action === 'quick-add') {
      if (section === 'skills') openSkillModal();
      if (section === 'projects') openProjectModal();
      if (section === 'videos') openVideoModal();
      if (section === 'profile') openProfileSection();
      return;
    }

    if (action === 'save-profile') {
      saveProfile();
      return;
    }

    if (action === 'open-skill-modal') {
      openSkillModal();
      return;
    }

    if (action === 'open-project-modal') {
      openProjectModal();
      return;
    }

    if (action === 'open-video-modal') {
      openVideoModal();
      return;
    }

    if (action === 'open-cert-modal') {
      openCertModal();
      return;
    }

    if (action === 'change-password') {
      changePassword();
      return;
    }

    if (action === 'save-skill') {
      saveSkill();
      return;
    }

    if (action === 'save-project') {
      saveProject();
      return;
    }

    if (action === 'save-video') {
      saveVideo();
      return;
    }

    if (action === 'save-cert') {
      saveCert();
      return;
    }
  });
}

function openProfileSection() {
  showSection('profile', document.querySelector('.sidebar-nav-item[data-section="profile"]'));
}

function initTheme() {
  const saved = localStorage.getItem('portfolio-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('portfolio-theme', next);
  updateThemeIcon(next);
}

function updateThemeIcon(theme) {
  const icon = document.getElementById('themeIcon');
  if (icon) icon.className = `fas ${theme === 'dark' ? 'fa-sun' : 'fa-moon'}`;
}

function initUserDisplay() {
  try {
    const user = JSON.parse(localStorage.getItem('admin_user') || '{}');
    if (user.name) {
      document.getElementById('userName').textContent = user.name;
      document.getElementById('userAvatar').textContent = user.name.charAt(0).toUpperCase();
    }
  } catch (e) { /* noop */ }
}

function initGreeting() {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const el = document.getElementById('dashGreeting');
  if (el) el.textContent = `${greeting} · ${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}`;
}

/* ── Sidebar ─────────────────────────────────────────────── */
function toggleSidebar() {
  const sidebar = document.getElementById('adminSidebar');
  const overlay = document.getElementById('sidebarOverlay');
  if (window.innerWidth <= 992) {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('visible');
  } else {
    sidebar.classList.toggle('collapsed');
    document.getElementById('adminMain').classList.toggle('sidebar-collapsed');
  }
}

/* ── Section navigation ──────────────────────────────────── */
function showSection(name, el) {
  document.querySelectorAll('.admin-section').forEach(s => s.style.display = 'none');
  const target = document.getElementById(`sec-${name}`);
  if (target) target.style.display = '';

  document.querySelectorAll('.sidebar-nav-item').forEach(i => i.classList.remove('active'));
  if (el) el.classList.add('active');

  const labels = {
    dashboard: 'Dashboard', profile: 'Profile', skills: 'Skills',
    projects: 'Projects', videos: 'Videos', certificates: 'Certificates', settings: 'Settings'
  };
  document.getElementById('breadcrumbCurrent').textContent = labels[name] || name;
  currentSection = name;

  // Lazy-load section data
  if (name === 'profile' && !window.__profileLoaded) loadProfileForm();
  if (name === 'skills') loadSkillsTable();
  if (name === 'projects') loadProjectsTable();
  if (name === 'videos') loadVideosTable();
  if (name === 'certificates') loadCertsTable();

  // Close mobile sidebar
  if (window.innerWidth <= 992) {
    document.getElementById('adminSidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('visible');
  }
}

/* ══════════════════════════════════════════════════════════
   DASHBOARD
════════════════════════════════════════════════════════════ */
async function loadDashboard() {
  try {
    const [skills, projects, videos, certs] = await Promise.all([
      fetch(`${API}/skills`).then(r => r.json()),
      fetch(`${API}/projects`).then(r => r.json()),
      fetch(`${API}/videos`).then(r => r.json()),
      fetch(`${API}/certificates`).then(r => r.json())
    ]);
    document.getElementById('ds-skills').textContent   = skills?.results || 0;
    document.getElementById('ds-projects').textContent = projects?.results || 0;
    document.getElementById('ds-videos').textContent   = videos?.results || 0;
    document.getElementById('ds-certs').textContent    = certs?.results || 0;
  } catch (e) {
    console.error('Dashboard load failed', e);
  }
}

/* ══════════════════════════════════════════════════════════
   PROFILE
════════════════════════════════════════════════════════════ */
async function loadProfileForm() {
  try {
    const res = await fetch(`${API}/profile`);
    const data = await res.json();
    const p = data?.data?.profile;
    if (!p) return;

    setVal('pf-name', p.name);
    setVal('pf-title', p.title);
    setVal('pf-email', p.email);
    setVal('pf-location', p.location);
    setVal('pf-bio', p.bio);
    setVal('pf-github', p.github_url);
    setVal('pf-linkedin', p.linkedin_url);
    setVal('pf-twitter', p.twitter_url);
    setVal('pf-youtube', p.youtube_url);
    setVal('pf-years', p.years_experience);
    setVal('pf-projects-count', p.projects_count);
    setVal('pf-certs-count', p.certifications_count);

    if (p.photo_url) document.getElementById('profilePhotoPreview').src = p.photo_url;

    if (p.resume_url) {
      document.getElementById('resumeCurrentWrap').style.display = '';
      document.getElementById('resumeCurrentLink').href = p.resume_url;
    }

    window.__profileLoaded = true;
  } catch (e) {
    showToast('Failed to load profile.', 'error');
  }
}

function setVal(id, val) {
  const el = document.getElementById(id);
  if (el && val !== undefined && val !== null) el.value = val;
}

async function saveProfile() {
  const payload = {
    name: getVal('pf-name'),
    title: getVal('pf-title'),
    email: getVal('pf-email'),
    location: getVal('pf-location'),
    bio: getVal('pf-bio'),
    github_url: getVal('pf-github'),
    linkedin_url: getVal('pf-linkedin'),
    twitter_url: getVal('pf-twitter'),
    youtube_url: getVal('pf-youtube'),
    years_experience: parseInt(getVal('pf-years')) || 0,
    projects_count: parseInt(getVal('pf-projects-count')) || 0,
    certifications_count: parseInt(getVal('pf-certs-count')) || 0
  };

  try {
    const res = await fetch(`${API}/admin/profile`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (res.ok) showToast('Profile updated successfully!', 'success');
    else handleApiError(res, data);
  } catch (e) {
    showToast('Failed to save profile.', 'error');
  }
}

function getVal(id) {
  return document.getElementById(id)?.value || '';
}

async function handlePhotoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  // Local preview
  const reader = new FileReader();
  reader.onload = ev => { document.getElementById('profilePhotoPreview').src = ev.target.result; };
  reader.readAsDataURL(file);

  const formData = new FormData();
  formData.append('photo', file);

  try {
    showToast('Uploading photo to S3…', 'info');
    const res = await fetch(`${API}/admin/profile/photo`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${getToken()}` },
      body: formData
    });
    const data = await res.json();
    if (res.ok) {
      showToast('Profile photo updated! Live on homepage now.', 'success');
      document.getElementById('profilePhotoPreview').src = data.data.photo_url;
    } else handleApiError(res, data);
  } catch (err) {
    showToast('Photo upload failed.', 'error');
  }
}

async function handleResumeUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const formData = new FormData();
  formData.append('resume', file);

  try {
    showToast('Uploading resume to S3…', 'info');
    const res = await fetch(`${API}/admin/profile/resume`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${getToken()}` },
      body: formData
    });
    const data = await res.json();
    if (res.ok) {
      showToast('Resume uploaded successfully!', 'success');
      document.getElementById('resumeCurrentWrap').style.display = '';
      document.getElementById('resumeCurrentLink').href = data.data.resume_url;
    } else handleApiError(res, data);
  } catch (err) {
    showToast('Resume upload failed.', 'error');
  }
}

/* ══════════════════════════════════════════════════════════
   SKILLS CRUD
════════════════════════════════════════════════════════════ */
async function loadSkillsTable() {
  const tbody = document.getElementById('skillsTableBody');
  try {
    const res = await fetch(`${API}/skills`);
    const data = await res.json();
    cachedSkills = data?.data?.skills || [];

    if (!cachedSkills.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4" style="color:var(--text-muted)">No skills added yet. Click "Add Skill" to get started.</td></tr>`;
      return;
    }

    tbody.innerHTML = cachedSkills.map((s, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${escHtml(s.name)}</td>
        <td>${escHtml(s.category)}</td>
        <td style="max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(s.description || '—')}</td>
        <td>
          <div class="d-flex gap-1">
            <button class="btn-action btn-edit" onclick="editSkill(${s.id})"><i class="fas fa-edit"></i> Edit</button>
            <button class="btn-action btn-delete" onclick="confirmDelete('skill', ${s.id}, '${escHtml(s.name)}')"><i class="fas fa-trash"></i></button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4" style="color:#f87171">Failed to load skills.</td></tr>`;
  }
}

function initIconPreview() {
  const input = document.getElementById('sk-icon');
  if (!input) return;
  input.addEventListener('input', () => {
    document.getElementById('sk-icon-preview').className = input.value || '';
  });
}

function openSkillModal(skill = null) {
  document.getElementById('skillModalTitle').innerHTML = skill
    ? '<i class="fas fa-edit me-2"></i>Edit Skill'
    : '<i class="fas fa-code me-2"></i>Add Skill';

  document.getElementById('skillId').value = skill?.id || '';
  setVal('sk-name', skill?.name || '');
  setVal('sk-category', skill?.category || 'Programming Languages');
  setVal('sk-icon', skill?.icon || '');
  setVal('sk-sort', skill?.sort_order ?? 0);
  setVal('sk-desc', skill?.description || '');
  document.getElementById('sk-icon-preview').className = skill?.icon || '';

  new bootstrap.Modal(document.getElementById('skillModal')).show();
}

function editSkill(id) {
  const skill = cachedSkills.find(s => s.id === id);
  if (skill) openSkillModal(skill);
}

async function saveSkill() {
  const id = document.getElementById('skillId').value;
  const payload = {
    name: getVal('sk-name'),
    category: getVal('sk-category'),
    icon: getVal('sk-icon'),
    sort_order: parseInt(getVal('sk-sort')) || 0,
    description: getVal('sk-desc')
  };

  if (!payload.name) { showToast('Skill name is required.', 'error'); return; }

  try {
    const url = id ? `${API}/admin/skills/${id}` : `${API}/admin/skills`;
    const method = id ? 'PATCH' : 'POST';
    const res = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(payload) });
    const data = await res.json();

    if (res.ok) {
      showToast(`Skill ${id ? 'updated' : 'created'} successfully!`, 'success');
      bootstrap.Modal.getInstance(document.getElementById('skillModal')).hide();
      loadSkillsTable();
      loadDashboard();
    } else handleApiError(res, data);
  } catch (e) {
    showToast('Failed to save skill.', 'error');
  }
}

/* ══════════════════════════════════════════════════════════
   PROJECTS CRUD
════════════════════════════════════════════════════════════ */
async function loadProjectsTable() {
  const tbody = document.getElementById('projectsTableBody');
  try {
    const res = await fetch(`${API}/projects`);
    const data = await res.json();
    cachedProjects = data?.data?.projects || [];

    if (!cachedProjects.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4" style="color:var(--text-muted)">No projects added yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = cachedProjects.map(p => `
      <tr>
        <td class="col-thumb"><img src="${p.thumbnail_url || '/images/project-placeholder.svg'}" alt="" onerror="this.src='/images/project-placeholder.svg'" /></td>
        <td>${escHtml(p.title)}</td>
        <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${(Array.isArray(p.technologies) ? p.technologies : []).join(', ')}</td>
        <td><span class="project-status status-${(p.status || 'completed').toLowerCase().replace(' ', '-')}" style="margin:0">${p.status}</span></td>
        <td>${p.github_url ? `<a href="${p.github_url}" target="_blank"><i class="fab fa-github"></i></a>` : '—'}</td>
        <td>
          <div class="d-flex gap-1">
            <button class="btn-action btn-edit" onclick="editProject(${p.id})"><i class="fas fa-edit"></i> Edit</button>
            <button class="btn-action btn-delete" onclick="confirmDelete('project', ${p.id}, '${escHtml(p.title)}')"><i class="fas fa-trash"></i></button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4" style="color:#f87171">Failed to load projects.</td></tr>`;
  }
}

function openProjectModal(project = null) {
  document.getElementById('projectModalTitle').innerHTML = project
    ? '<i class="fas fa-edit me-2"></i>Edit Project'
    : '<i class="fas fa-rocket me-2"></i>Add Project';

  document.getElementById('projectId').value = project?.id || '';
  setVal('proj-title', project?.title || '');
  setVal('proj-short-desc', project?.short_description || '');
  setVal('proj-desc', project?.description || '');
  setVal('proj-tech', Array.isArray(project?.technologies) ? project.technologies.join(', ') : '');
  setVal('proj-aws', Array.isArray(project?.aws_services) ? project.aws_services.join(', ') : '');
  setVal('proj-github', project?.github_url || '');
  setVal('proj-demo', project?.live_demo_url || '');
  setVal('proj-status', project?.status || 'Completed');
  setVal('proj-category', project?.category || '');
  document.getElementById('proj-featured').checked = !!project?.is_featured;

  document.getElementById('proj-thumbnail').value = '';
  document.getElementById('proj-video').value = '';

  const preview = document.getElementById('proj-thumb-preview');
  if (project?.thumbnail_url) {
    preview.src = project.thumbnail_url;
    preview.style.display = '';
  } else {
    preview.style.display = 'none';
  }

  new bootstrap.Modal(document.getElementById('projectModal')).show();
}

function editProject(id) {
  const project = cachedProjects.find(p => p.id === id);
  if (project) openProjectModal(project);
}

async function saveProject() {
  const id = document.getElementById('projectId').value;
  const title = getVal('proj-title');
  const desc  = getVal('proj-desc');

  if (!title || !desc) { showToast('Title and description are required.', 'error'); return; }

  const formData = new FormData();
  formData.append('title', title);
  formData.append('short_description', getVal('proj-short-desc'));
  formData.append('description', desc);
  formData.append('technologies', JSON.stringify(splitCsv(getVal('proj-tech'))));
  formData.append('aws_services', JSON.stringify(splitCsv(getVal('proj-aws'))));
  formData.append('github_url', getVal('proj-github'));
  formData.append('live_demo_url', getVal('proj-demo'));
  formData.append('status', getVal('proj-status'));
  formData.append('category', getVal('proj-category') || 'Cloud');
  formData.append('is_featured', document.getElementById('proj-featured').checked);

  const thumbFile = document.getElementById('proj-thumbnail').files[0];
  const videoFile = document.getElementById('proj-video').files[0];
  if (thumbFile) formData.append('thumbnail', thumbFile);
  if (videoFile) formData.append('demo_video', videoFile);

  try {
    showToast('Saving project...', 'info');
    const url = id ? `${API}/admin/projects/${id}` : `${API}/admin/projects`;
    const method = id ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${getToken()}` },
      body: formData
    });
    const data = await res.json();

    if (res.ok) {
      showToast(`Project ${id ? 'updated' : 'created'} successfully!`, 'success');
      bootstrap.Modal.getInstance(document.getElementById('projectModal')).hide();
      loadProjectsTable();
      loadDashboard();
    } else handleApiError(res, data);
  } catch (e) {
    showToast('Failed to save project.', 'error');
  }
}

function splitCsv(str) {
  return str.split(',').map(s => s.trim()).filter(Boolean);
}

/* ══════════════════════════════════════════════════════════
   VIDEOS CRUD
════════════════════════════════════════════════════════════ */
async function loadVideosTable() {
  const tbody = document.getElementById('videosTableBody');
  try {
    const res = await fetch(`${API}/videos`);
    const data = await res.json();
    cachedVideos = data?.data?.videos || [];

    if (!cachedVideos.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4" style="color:var(--text-muted)">No videos added yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = cachedVideos.map(v => `
      <tr>
        <td class="col-thumb"><img src="${v.thumbnail_url || '/images/video-placeholder.svg'}" alt="" onerror="this.src='/images/video-placeholder.svg'" /></td>
        <td>${escHtml(v.title)}</td>
        <td>${escHtml(v.category)}</td>
        <td>${escHtml(v.duration_label || '—')}</td>
        <td>${v.view_count || 0}</td>
        <td>
          <div class="d-flex gap-1">
            <button class="btn-action btn-edit" onclick="editVideo(${v.id})"><i class="fas fa-edit"></i> Edit</button>
            <button class="btn-action btn-delete" onclick="confirmDelete('video', ${v.id}, '${escHtml(v.title)}')"><i class="fas fa-trash"></i></button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4" style="color:#f87171">Failed to load videos.</td></tr>`;
  }
}

function openVideoModal(video = null) {
  document.getElementById('videoModalTitle').innerHTML = video
    ? '<i class="fas fa-edit me-2"></i>Edit Video'
    : '<i class="fas fa-video me-2"></i>Add Video';

  document.getElementById('videoId').value = video?.id || '';
  setVal('vid-title', video?.title || '');
  setVal('vid-desc', video?.description || '');
  setVal('vid-category', video?.category || 'Demo');
  setVal('vid-duration', video?.duration_label || '');
  document.getElementById('vid-featured').checked = !!video?.is_featured;

  document.getElementById('vid-file').value = '';
  document.getElementById('vid-thumb').value = '';

  const preview = document.getElementById('vid-thumb-preview');
  if (video?.thumbnail_url) { preview.src = video.thumbnail_url; preview.style.display = ''; }
  else preview.style.display = 'none';

  new bootstrap.Modal(document.getElementById('videoModal')).show();
}

function editVideo(id) {
  const video = cachedVideos.find(v => v.id === id);
  if (video) openVideoModal(video);
}

async function saveVideo() {
  const id = document.getElementById('videoId').value;
  const title = getVal('vid-title');
  if (!title) { showToast('Video title is required.', 'error'); return; }

  const videoFile = document.getElementById('vid-file').files[0];
  if (!id && !videoFile) { showToast('Please select a video file to upload.', 'error'); return; }

  const formData = new FormData();
  formData.append('title', title);
  formData.append('description', getVal('vid-desc'));
  formData.append('category', getVal('vid-category'));
  formData.append('duration_label', getVal('vid-duration'));
  formData.append('is_featured', document.getElementById('vid-featured').checked);

  const thumbFile = document.getElementById('vid-thumb').files[0];
  if (videoFile) formData.append('video_file', videoFile);
  if (thumbFile) formData.append('thumbnail', thumbFile);

  try {
    showToast('Uploading video to S3... this may take a moment', 'info');
    const url = id ? `${API}/admin/videos/${id}` : `${API}/admin/videos`;
    const method = id ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${getToken()}` },
      body: formData
    });
    const data = await res.json();

    if (res.ok) {
      showToast(`Video ${id ? 'updated' : 'uploaded'} successfully!`, 'success');
      bootstrap.Modal.getInstance(document.getElementById('videoModal')).hide();
      loadVideosTable();
      loadDashboard();
    } else handleApiError(res, data);
  } catch (e) {
    showToast('Failed to save video.', 'error');
  }
}

/* ══════════════════════════════════════════════════════════
   CERTIFICATES CRUD
════════════════════════════════════════════════════════════ */
async function loadCertsTable() {
  const tbody = document.getElementById('certsTableBody');
  try {
    const res = await fetch(`${API}/certificates`);
    const data = await res.json();
    cachedCerts = data?.data?.certificates || [];

    if (!cachedCerts.length) {
      tbody.innerHTML = `<tr><td colspan="4" class="text-center py-4" style="color:var(--text-muted)">No certificates added yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = cachedCerts.map(c => `
      <tr>
        <td>${escHtml(c.name)}</td>
        <td>${escHtml(c.issuer)}</td>
        <td>${c.issue_date || '—'}</td>
        <td>
          <div class="d-flex gap-1">
            <button class="btn-action btn-edit" onclick="editCert(${c.id})"><i class="fas fa-edit"></i> Edit</button>
            <button class="btn-action btn-delete" onclick="confirmDelete('certificate', ${c.id}, '${escHtml(c.name)}')"><i class="fas fa-trash"></i></button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-center py-4" style="color:#f87171">Failed to load certificates.</td></tr>`;
  }
}

function openCertModal(cert = null) {
  document.getElementById('certId').value = cert?.id || '';
  setVal('cert-name', cert?.name || '');
  setVal('cert-issuer', cert?.issuer || 'Amazon Web Services');
  setVal('cert-credential', cert?.credential_id || '');
  setVal('cert-issue', cert?.issue_date || '');
  setVal('cert-verify', cert?.verify_url || '');

  document.getElementById('cert-file').value = '';

  new bootstrap.Modal(document.getElementById('certModal')).show();
}

function editCert(id) {
  const cert = cachedCerts.find(c => c.id === id);
  if (cert) openCertModal(cert);
}

async function saveCert() {
  const id = document.getElementById('certId').value;
  const name = getVal('cert-name');
  if (!name) { showToast('Certificate name is required.', 'error'); return; }

  const formData = new FormData();
  formData.append('name', name);
  formData.append('issuer', getVal('cert-issuer'));
  formData.append('credential_id', getVal('cert-credential'));
  if (getVal('cert-issue')) formData.append('issue_date', getVal('cert-issue'));
  formData.append('verify_url', getVal('cert-verify'));

  const certFile = document.getElementById('cert-file').files[0];
  if (certFile) formData.append('cert_file', certFile);

  try {
    showToast('Saving certificate...', 'info');
    const url = id ? `${API}/admin/certificates/${id}` : `${API}/admin/certificates`;
    const method = id ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${getToken()}` },
      body: formData
    });
    const data = await res.json();

    if (res.ok) {
      showToast(`Certificate ${id ? 'updated' : 'added'} successfully!`, 'success');
      bootstrap.Modal.getInstance(document.getElementById('certModal')).hide();
      loadCertsTable();
      loadDashboard();
    } else handleApiError(res, data);
  } catch (e) {
    showToast('Failed to save certificate.', 'error');
  }
}

/* ══════════════════════════════════════════════════════════
   DELETE (generic, used by all entities)
════════════════════════════════════════════════════════════ */
function confirmDelete(type, id, name) {
  pendingDelete = { type, id };
  document.getElementById('deleteConfirmText').textContent =
    `Are you sure you want to delete "${name}"? This action cannot be undone.`;

  const modal = new bootstrap.Modal(document.getElementById('deleteModal'));
  modal.show();

  document.getElementById('confirmDeleteBtn').onclick = async () => {
    await executeDelete();
    modal.hide();
  };
}

const ENDPOINT_MAP = {
  skill: 'skills',
  project: 'projects',
  video: 'videos',
  certificate: 'certificates'
};

const RELOAD_MAP = {
  skill: loadSkillsTable,
  project: loadProjectsTable,
  video: loadVideosTable,
  certificate: loadCertsTable
};

async function executeDelete() {
  if (!pendingDelete) return;
  const { type, id } = pendingDelete;
  const endpoint = ENDPOINT_MAP[type];

  try {
    const res = await fetch(`${API}/admin/${endpoint}/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    const data = await res.json();

    if (res.ok) {
      showToast(`${capitalize(type)} deleted successfully.`, 'success');
      RELOAD_MAP[type]?.();
      loadDashboard();
    } else handleApiError(res, data);
  } catch (e) {
    showToast(`Failed to delete ${type}.`, 'error');
  }
  pendingDelete = null;
}

function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

/* ══════════════════════════════════════════════════════════
   SETTINGS — Change Password
════════════════════════════════════════════════════════════ */
async function changePassword() {
  const currentPassword = getVal('currentPwd');
  const newPassword     = getVal('newPwd');
  const confirmPassword = getVal('confirmPwd');

  if (!currentPassword || !newPassword) { showToast('Please fill all fields.', 'error'); return; }
  if (newPassword !== confirmPassword) { showToast('New passwords do not match.', 'error'); return; }
  if (newPassword.length < 8) { showToast('New password must be at least 8 characters.', 'error'); return; }

  try {
    const res = await fetch(`${API}/auth/change-password`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ currentPassword, newPassword })
    });
    const data = await res.json();

    if (res.ok) {
      showToast('Password updated successfully!', 'success');
      localStorage.setItem('admin_token', data.token);
      ['currentPwd', 'newPwd', 'confirmPwd'].forEach(id => setVal(id, ''));
    } else handleApiError(res, data);
  } catch (e) {
    showToast('Failed to change password.', 'error');
  }
}

/* ══════════════════════════════════════════════════════════
   File preview helpers (drag & drop visuals)
════════════════════════════════════════════════════════════ */
function initFilePreview() {
  // Project thumbnail preview
  const projThumb = document.getElementById('proj-thumbnail');
  if (projThumb) projThumb.addEventListener('change', (e) => previewFile(e, 'proj-thumb-preview'));

  // Video thumbnail preview
  const vidThumb = document.getElementById('vid-thumb');
  if (vidThumb) vidThumb.addEventListener('change', (e) => previewFile(e, 'vid-thumb-preview'));

  // Photo drop zone drag styling
  const dropZone = document.getElementById('photoDropZone');
  if (dropZone) {
    ['dragenter', 'dragover'].forEach(evt =>
      dropZone.addEventListener(evt, e => { e.preventDefault(); dropZone.classList.add('dragover'); })
    );
    ['dragleave', 'drop'].forEach(evt =>
      dropZone.addEventListener(evt, e => { e.preventDefault(); dropZone.classList.remove('dragover'); })
    );
  }
}

function previewFile(e, previewId) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const img = document.getElementById(previewId);
    img.src = ev.target.result;
    img.style.display = '';
  };
  reader.readAsDataURL(file);
}

/* ══════════════════════════════════════════════════════════
   Error handling & utilities
════════════════════════════════════════════════════════════ */
function handleApiError(res, data) {
  if (res.status === 401) {
    showToast('Session expired. Please log in again.', 'error');
    setTimeout(logout, 1500);
    return;
  }
  showToast(data?.message || 'Something went wrong.', 'error');
}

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

function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* ── Expose globals for inline onclick handlers ─────────── */
window.toggleTheme = toggleTheme;
window.toggleSidebar = toggleSidebar;
window.showSection = showSection;
window.logout = logout;
window.openSkillModal = openSkillModal;
window.editSkill = editSkill;
window.saveSkill = saveSkill;
window.openProjectModal = openProjectModal;
window.editProject = editProject;
window.saveProject = saveProject;
window.openVideoModal = openVideoModal;
window.editVideo = editVideo;
window.saveVideo = saveVideo;
window.openCertModal = openCertModal;
window.editCert = editCert;
window.saveCert = saveCert;
window.confirmDelete = confirmDelete;
window.saveProfile = saveProfile;
window.handlePhotoUpload = handlePhotoUpload;
window.handleResumeUpload = handleResumeUpload;
window.changePassword = changePassword;
