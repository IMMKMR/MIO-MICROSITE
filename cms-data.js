/* ============================================================
   MIO DESIGN — CMS Data Layer
   Default dataset + localStorage CRUD helpers
   ============================================================ */

const CMS_STORAGE_KEY = 'mio_cms_data';

// --- Default Dataset (from PPT) ---
const DEFAULT_DATA = {
  "siteConfig": {
    "title": "Mio Design",
    "tagline": "Communication  |  Design  |  Digital",
    "subtitle": "Crafting stories that move people & brands forward",
    "aboutText": "We are a full-service communication, design, and digital agency. We blend strategic thinking with bold creative to build campaigns, platforms, and content ecosystems that deliver measurable results."
  },
  "services": [
    {
      "id": "communication",
      "title": "Communication",
      "description": "Strategic brand narratives, campaign ideation, and content strategies that resonate with your audience and amplify your message across channels."
    },
    {
      "id": "design",
      "title": "Design",
      "description": "Visual storytelling through brand identity, presentation design, UI/UX, and creative assets that stand out."
    },
    {
      "id": "digital",
      "title": "Digital",
      "description": "Microsites, landing pages, interactive platforms, sales enablement tools, and digital campaign execution."
    }
  ],
  "clients": [
    {
      "id": "tataaia",
      "name": "Tata AIA Life Insurance",
      "logo": "assets/tata-aia-logo.png",
      "industry": "Insurance",
      "order": 1,
      "projects": [
        {
          "id": "rakshaconnect",
          "title": "RakshaConnect",
          "year": "2024–2025",
          "type": "Content Ecosystem",
          "brief": "A mobile-first digital content ecosystem designed exclusively for advisors and channel partners.",
          "description": "RakshaConnect is Tata AIA's hub for Product Knowledge, Sales Enablers, Development, and Content Personalisation. Mio identified & co-created its content strategy, producing 1000+ interactive content pieces including Quizzes, Calculators, Topicals, Product Explainers, and AI-generated content — 30% in Vernacular languages.",
          "tags": [
            "Images & GIFs",
            "Carousels",
            "Infographics",
            "Videos",
            "Reels",
            "Quizzes",
            "Calculators",
            "AI Content"
          ],
          "stats": [
            {
              "value": "149%",
              "label": "YoY User Growth"
            },
            {
              "value": "273%",
              "label": "YoY Content Shared"
            },
            {
              "value": "72%",
              "label": "YoY Leads Growth"
            },
            {
              "value": "2.6X",
              "label": "Higher Productivity"
            }
          ],
          "media": [
            {
              "id": "m1",
              "type": "video",
              "src": "assets/media3.mp4",
              "caption": "Retirement Savings"
            },
            {
              "id": "m2",
              "type": "video",
              "src": "assets/media4.mp4",
              "caption": "Life Insurance SPF"
            },
            {
              "id": "m3",
              "type": "video",
              "src": "assets/media5.mp4",
              "caption": "Electricity Bill"
            },
            {
              "id": "m4",
              "type": "video",
              "src": "assets/media6.mp4",
              "caption": "Product Explainer"
            },
            {
              "id": "m5",
              "type": "image",
              "src": "assets/image51.webp",
              "caption": "Labour Day"
            },
            {
              "id": "m6",
              "type": "image",
              "src": "assets/image52.webp",
              "caption": "World Athletics Day"
            },
            {
              "id": "m7",
              "type": "image",
              "src": "assets/image53.webp",
              "caption": "Child Wedding Dreams"
            },
            {
              "id": "m8",
              "type": "image",
              "src": "assets/image55.webp",
              "caption": "Family Future"
            },
            {
              "id": "m9",
              "type": "image",
              "src": "assets/image56.webp",
              "caption": "SPF Insurance"
            }
          ]
        }
      ]
    }
  ]
};

// --- localStorage Helpers ---
function getCMSData() {
  try {
    const stored = localStorage.getItem(CMS_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.warn('CMS: Failed to read localStorage, using defaults', e);
  }
  return JSON.parse(JSON.stringify(DEFAULT_DATA));
}

function saveCMSData(data) {
  try {
    localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    console.error('CMS: Failed to save data', e);
    return false;
  }
}

function resetCMSData() {
  localStorage.removeItem(CMS_STORAGE_KEY);
  return JSON.parse(JSON.stringify(DEFAULT_DATA));
}

// --- CRUD: Clients ---
function addClient(client) {
  const data = getCMSData();
  client.id = client.id || generateId();
  client.projects = client.projects || [];
  client.order = data.clients.length + 1;
  data.clients.push(client);
  saveCMSData(data);
  return client;
}

function updateClient(clientId, updates) {
  const data = getCMSData();
  const idx = data.clients.findIndex(c => c.id === clientId);
  if (idx === -1) return null;
  Object.assign(data.clients[idx], updates);
  saveCMSData(data);
  return data.clients[idx];
}

function deleteClient(clientId) {
  const data = getCMSData();
  data.clients = data.clients.filter(c => c.id !== clientId);
  saveCMSData(data);
}

// --- CRUD: Projects ---
function addProject(clientId, project) {
  const data = getCMSData();
  const client = data.clients.find(c => c.id === clientId);
  if (!client) return null;
  project.id = project.id || generateId();
  project.media = project.media || [];
  project.stats = project.stats || [];
  project.tags = project.tags || [];
  client.projects.push(project);
  saveCMSData(data);
  return project;
}

function updateProject(clientId, projectId, updates) {
  const data = getCMSData();
  const client = data.clients.find(c => c.id === clientId);
  if (!client) return null;
  const idx = client.projects.findIndex(p => p.id === projectId);
  if (idx === -1) return null;
  Object.assign(client.projects[idx], updates);
  saveCMSData(data);
  return client.projects[idx];
}

function deleteProject(clientId, projectId) {
  const data = getCMSData();
  const client = data.clients.find(c => c.id === clientId);
  if (!client) return;
  client.projects = client.projects.filter(p => p.id !== projectId);
  saveCMSData(data);
}

// --- CRUD: Media ---
function addMedia(clientId, projectId, mediaItem) {
  const data = getCMSData();
  const client = data.clients.find(c => c.id === clientId);
  if (!client) return null;
  const project = client.projects.find(p => p.id === projectId);
  if (!project) return null;
  mediaItem.id = mediaItem.id || generateId();
  project.media.push(mediaItem);
  saveCMSData(data);
  return mediaItem;
}

function deleteMedia(clientId, projectId, mediaId) {
  const data = getCMSData();
  const client = data.clients.find(c => c.id === clientId);
  if (!client) return;
  const project = client.projects.find(p => p.id === projectId);
  if (!project) return;
  project.media = project.media.filter(m => m.id !== mediaId);
  saveCMSData(data);
}

// --- CRUD: Stats ---
function updateStats(clientId, projectId, stats) {
  const data = getCMSData();
  const client = data.clients.find(c => c.id === clientId);
  if (!client) return;
  const project = client.projects.find(p => p.id === projectId);
  if (!project) return;
  project.stats = stats;
  saveCMSData(data);
}

// --- CRUD: Site Config ---
function updateSiteConfig(config) {
  const data = getCMSData();
  Object.assign(data.siteConfig, config);
  saveCMSData(data);
}

// --- Utility ---
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// --- File to Base64 ---
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function getFileType(file) {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type.startsWith('video/')) return 'video';
  if (file.type === 'application/pdf') return 'pdf';
  return 'other';
}
