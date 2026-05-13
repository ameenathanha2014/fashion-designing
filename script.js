const state = {
  gender: 'girl',
  outfitType: 'shirt',
  color: '#d65176',
  material: 'silk',
  pattern: '',
  background: 'studio',
  modelPhoto: '',
  designPhoto: '',
  drawingData: '',
};

const storageKeys = {
  drafts: 'fashion-ai-drafts',
  currentDraft: 'fashion-ai-current-draft',
  projects: 'fashion-ai-projects',
};

const elements = {
  gender: document.getElementById('gender'),
  outfitType: document.getElementById('outfitType'),
  color: document.getElementById('color'),
  material: document.getElementById('material'),
  pattern: document.getElementById('pattern'),
  background: document.getElementById('background'),
  modelPhoto: document.getElementById('modelPhoto'),
  designPhoto: document.getElementById('designPhoto'),
  designCanvas: document.getElementById('designCanvas'),
  clearCanvas: document.getElementById('clearCanvas'),
  saveCanvas: document.getElementById('saveCanvas'),
  saveProject: document.getElementById('saveProject'),
  newDraft: document.getElementById('newDraft'),
  previewBackground: document.getElementById('previewBackground'),
  modelPreview: document.getElementById('modelPreview'),
  previewOutfit: document.getElementById('previewOutfit'),
  designPreview: document.getElementById('designPreview'),
  summaryText: document.getElementById('summaryText'),
  projectsList: document.getElementById('projectsList'),
  draftsList: document.getElementById('draftsList'),
  materialsList: document.getElementById('materialsList'),
  stepsList: document.getElementById('stepsList'),
};

const canvasCtx = elements.designCanvas.getContext('2d');
let drawing = false;
let lastPoint = null;

function init() {
  loadLists();
  bindEvents();
  resetCanvas();
  loadDraft();
  updatePreview();
}

function bindEvents() {
  ['gender', 'outfitType', 'color', 'material', 'pattern', 'background'].forEach((key) => {
    elements[key].addEventListener('input', (event) => {
      state[key] = event.target.value;
      autoSaveDraft();
      updatePreview();
    });
  });

  elements.modelPhoto.addEventListener('change', handleFileUpload.bind(null, 'modelPhoto'));
  elements.designPhoto.addEventListener('change', handleFileUpload.bind(null, 'designPhoto'));

  elements.designCanvas.addEventListener('pointerdown', startDraw);
  elements.designCanvas.addEventListener('pointermove', draw);
  elements.designCanvas.addEventListener('pointerup', endDraw);
  elements.designCanvas.addEventListener('pointerleave', endDraw);

  elements.clearCanvas.addEventListener('click', () => {
    resetCanvas();
    state.drawingData = '';
    updatePreview();
    autoSaveDraft();
  });

  elements.saveCanvas.addEventListener('click', () => {
    state.drawingData = elements.designCanvas.toDataURL('image/png');
    updatePreview();
    autoSaveDraft();
  });

  elements.saveProject.addEventListener('click', saveProject);
  elements.newDraft.addEventListener('click', saveDraft);
}

function handleFileUpload(key, event) {
  const file = event.target.files[0];
  if (!file) {
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    state[key] = reader.result;
    autoSaveDraft();
    updatePreview();
  };
  reader.readAsDataURL(file);
}

function loadLists() {
  const currentDraft = JSON.parse(localStorage.getItem(storageKeys.currentDraft) || 'null');
  const drafts = JSON.parse(localStorage.getItem(storageKeys.drafts) || '[]');
  const projects = JSON.parse(localStorage.getItem(storageKeys.projects) || '[]');
  const draftList = currentDraft ? [currentDraft, ...drafts] : drafts;
  renderSavedList(elements.draftsList, draftList, loadDraftItem, 'draft');
  renderSavedList(elements.projectsList, projects, loadProjectItem, 'project');
}

function renderSavedList(container, items, action, type) {
  container.innerHTML = items.length ? '' : `<p class="muted">No saved ${type}s yet.</p>`;
  items.slice().reverse().forEach((item) => {
    const card = document.createElement('div');
    card.className = 'saved-item';
    const title = document.createElement('strong');
    title.textContent = `${capitalize(item.outfitType)} for ${capitalize(item.gender)}`;
    const subtitle = document.createElement('div');
    subtitle.textContent = `${capitalize(item.material)}, ${item.color}, ${capitalize(item.background)}`;
    const date = document.createElement('div');
    date.textContent = new Date(item.createdAt).toLocaleString();
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'secondary-btn';
    button.textContent = type === 'draft' ? 'Continue draft' : 'Load project';
    button.addEventListener('click', () => action(item));
    card.appendChild(title);
    card.appendChild(subtitle);
    card.appendChild(date);
    card.appendChild(button);
    container.appendChild(card);
  });
}

function loadDraftItem(draft) {
  applyState(draft);
}

function loadProjectItem(project) {
  applyState(project);
}

function applyState(data) {
  Object.assign(state, data);
  elements.gender.value = state.gender;
  elements.outfitType.value = state.outfitType;
  elements.color.value = state.color;
  elements.material.value = state.material;
  elements.pattern.value = state.pattern;
  elements.background.value = state.background;
  resetCanvas();
  if (state.drawingData) {
    const img = new Image();
    img.onload = () => canvasCtx.drawImage(img, 0, 0, elements.designCanvas.width, elements.designCanvas.height);
    img.src = state.drawingData;
  }
  updatePreview();
}

function saveDraft() {
  const drafts = JSON.parse(localStorage.getItem(storageKeys.drafts) || '[]');
  const draft = createSaveObject();
  draft.createdAt = Date.now();
  drafts.push(draft);
  localStorage.setItem(storageKeys.drafts, JSON.stringify(drafts));
  localStorage.setItem(storageKeys.currentDraft, JSON.stringify(draft));
  loadLists();
  showMessage('Draft saved');
}

function autoSaveDraft() {
  const draft = createSaveObject();
  draft.createdAt = Date.now();
  localStorage.setItem(storageKeys.currentDraft, JSON.stringify(draft));
  loadLists();
}

function saveProject() {
  const projects = JSON.parse(localStorage.getItem(storageKeys.projects) || '[]');
  const project = createSaveObject();
  project.createdAt = Date.now();
  projects.push(project);
  localStorage.setItem(storageKeys.projects, JSON.stringify(projects));
  loadLists();
  showMessage('Project saved');
}

function createSaveObject() {
  return {
    gender: state.gender,
    outfitType: state.outfitType,
    color: state.color,
    material: state.material,
    pattern: state.pattern,
    background: state.background,
    modelPhoto: state.modelPhoto,
    designPhoto: state.designPhoto,
    drawingData: state.drawingData,
    createdAt: Date.now(),
  };
}

function updatePreview() {
  const backgroundMap = {
    studio: 'linear-gradient(180deg, #f5f6fa 0%, #dfe4ea 100%)',
    garden: 'linear-gradient(180deg, #aed581 0%, #80cbc4 100%)',
    city: 'linear-gradient(180deg, #7b8cff 0%, #4f6edf 100%)',
    beach: 'linear-gradient(180deg, #ffd54f 0%, #ff8a65 100%)',
    custom: '#f5f5f5',
  };

  elements.previewBackground.style.background = backgroundMap[state.background] || backgroundMap.studio;
  elements.previewOutfit.style.background = state.color;
  elements.previewOutfit.style.borderRadius = state.outfitType === 'pant' ? '20px 20px 24px 24px' : '28px';

  if (state.modelPhoto) {
    elements.modelPreview.src = state.modelPhoto;
    elements.modelPreview.style.display = 'block';
  } else {
    elements.modelPreview.style.display = 'none';
  }

  if (state.designPhoto) {
    elements.designPreview.src = state.designPhoto;
    elements.designPreview.style.display = 'block';
  } else if (state.drawingData) {
    elements.designPreview.src = state.drawingData;
    elements.designPreview.style.display = 'block';
  } else {
    elements.designPreview.style.display = 'none';
  }

  const summary = [
    `Outfit: ${capitalize(state.outfitType)}`,
    `Gender: ${capitalize(state.gender)}`,
    `Material: ${capitalize(state.material)}`,
    `Pattern: ${state.pattern || 'Simple'}`,
    `Background: ${capitalize(state.background)}`,
  ];
  elements.summaryText.textContent = summary.join(' · ');

  renderMaterials();
  renderSteps();
}

function renderMaterials() {
  const items = [
    `${capitalize(state.material)} fabric`,
    'Matching thread',
    'Interfacing or lining',
    'Buttons, zipper, or snaps',
    `${state.pattern ? 'Decorative ' + state.pattern : 'Plain'} trim`,
  ];
  elements.materialsList.innerHTML = items.map((item) => `<li>${item}</li>`).join('');
}

function renderSteps() {
  const steps = [
    `Choose the pattern and trace your ${state.outfitType}.`,
    `Cut fabric panels for the ${state.outfitType}.`,
    `Sew the pieces using matching thread.`,
    `Add finishes for ${state.pattern ? state.pattern : 'a clean look'}.`,
    `Press the garment and prepare it for wear.`,
  ];
  elements.stepsList.innerHTML = steps.map((step) => `<li>${step}</li>`).join('');
}

function resetCanvas() {
  canvasCtx.clearRect(0, 0, elements.designCanvas.width, elements.designCanvas.height);
  canvasCtx.fillStyle = '#ffffff';
  canvasCtx.fillRect(0, 0, elements.designCanvas.width, elements.designCanvas.height);
  canvasCtx.strokeStyle = '#3a3a3a';
  canvasCtx.lineWidth = 4;
}

function startDraw(event) {
  drawing = true;
  lastPoint = getCanvasPoint(event);
}

function draw(event) {
  if (!drawing) return;
  const point = getCanvasPoint(event);
  canvasCtx.beginPath();
  canvasCtx.moveTo(lastPoint.x, lastPoint.y);
  canvasCtx.lineTo(point.x, point.y);
  canvasCtx.stroke();
  lastPoint = point;
}

function endDraw() {
  drawing = false;
}

function getCanvasPoint(event) {
  const rect = elements.designCanvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function showMessage(message) {
  console.log(message);
}

function loadDraft() {
  const drafts = JSON.parse(localStorage.getItem(storageKeys.drafts) || '[]');
  if (drafts.length) {
    applyState(drafts[drafts.length - 1]);
  }
}

init();
