/**
 * Academic Writing Review UI - Frontend Application
 */

const API = '';
let currentDoc = null;
let comments = [];
let activeFilter = 'all';
let pendingSelection = null;

// === DOM Elements ===
const sidebarTabs = document.querySelectorAll('.sidebar-tab');
const tocTab = document.getElementById('tocTab');
const refsTab = document.getElementById('refsTab');
const refsList = document.getElementById('refsList');
const docSelect = document.getElementById('docSelect');
const docContent = document.getElementById('docContent');
const tocContent = document.getElementById('tocContent');
const tocPanel = document.getElementById('tocPanel');
const commentPanel = document.getElementById('commentPanel');
const commentList = document.getElementById('commentList');
const commentCount = document.getElementById('commentCount');
const commentBadge = document.getElementById('commentBadge');
const addCommentPopup = document.getElementById('addCommentPopup');
const addCommentBtn = document.getElementById('addCommentBtn');
const commentModal = document.getElementById('commentModal');
const modalSelectedText = document.getElementById('modalSelectedText');
const modalCommentText = document.getElementById('modalCommentText');
const modalTypeSelector = document.getElementById('modalTypeSelector');
const modalSubmit = document.getElementById('modalSubmit');
const modalCancel = document.getElementById('modalCancel');
const commentFilters = document.getElementById('commentFilters');
const exportBtn = document.getElementById('exportBtn');
const toggleToc = document.getElementById('toggleToc');
const toggleComments = document.getElementById('toggleComments');

// Workspace elements
const changeWorkspaceBtn = document.getElementById('changeWorkspaceBtn');
const workspaceDisplay = document.getElementById('workspaceDisplay');
const workspaceModal = document.getElementById('workspaceModal');
const workspaceInput = document.getElementById('workspaceInput');
const browserPath = document.getElementById('browserPath');
const browserList = document.getElementById('browserList');
const workspaceConfirm = document.getElementById('workspaceConfirm');
const workspaceCancel = document.getElementById('workspaceCancel');

// General comment elements
const addGeneralBtn = document.getElementById('addGeneralBtn');
const generalCommentModal = document.getElementById('generalCommentModal');
const generalTypeSelector = document.getElementById('generalTypeSelector');
const generalCommentText = document.getElementById('generalCommentText');
const generalSubmit = document.getElementById('generalSubmit');
const generalCancel = document.getElementById('generalCancel');

let currentBrowsePath = '~';
let selectedGeneralType = 'content';

// === Initialize ===
async function init() {
  await loadDocuments();
  setupEventListeners();
}

// === API Helpers ===
async function api(path, options = {}) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

// === Load Document List ===
async function loadDocuments() {
  try {
    const data = await api('/api/documents');
    docSelect.innerHTML = '<option value="">— Select a document —</option>';

    // Group by project
    const projects = {};
    data.documents.forEach(doc => {
      const proj = doc.project || '(root)';
      if (!projects[proj]) projects[proj] = [];
      projects[proj].push(doc);
    });

    for (const [proj, docs] of Object.entries(projects)) {
      const group = document.createElement('optgroup');
      group.label = proj;
      docs.forEach(doc => {
        const opt = document.createElement('option');
        opt.value = doc.path;
        const badge = doc.commentCount > 0 ? ` (${doc.commentCount} 💬)` : '';
        opt.textContent = doc.name + badge;
        group.appendChild(opt);
      });
      docSelect.appendChild(group);
    }
  } catch (err) {
    console.error('Failed to load documents:', err);
  }
}

// === Load Document ===
async function loadDocument(path) {
  if (!path) {
    docContent.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📚</div>
        <div class="empty-state-text">Select a document from the dropdown above<br>to start reviewing</div>
      </div>`;
    tocContent.innerHTML = '';
    comments = [];
    renderComments();
    currentDoc = null;
    return;
  }

  docContent.innerHTML = '<div class="empty-state"><div class="loading-spinner"></div></div>';

  try {
    const data = await api(`/api/document?path=${encodeURIComponent(path)}`);
    currentDoc = data;
    docContent.innerHTML = data.html;
    tocContent.innerHTML = data.toc || '<div style="padding:10px;font-size:13px;color:var(--text-muted)">No headings found</div>';

    // Parse and display references
    buildRefsSidebar(data.raw || '');

    // Load comments
    await loadComments(path);

    // Scroll to top
    document.getElementById('docPanel').scrollTop = 0;
  } catch (err) {
    docContent.innerHTML = `<div class="empty-state"><div class="empty-state-text">❌ Failed to load document<br>${err.message}</div></div>`;
  }
}

// === References Sidebar ===
function buildRefsSidebar(rawContent) {
  // Find references section
  const refMatch = rawContent.match(/^##?\s*References\s*$/im);
  if (!refMatch) {
    refsList.innerHTML = '<div style="padding:10px;font-size:13px;color:var(--text-muted)">No references section found</div>';
    return;
  }

  const refSection = rawContent.substring(refMatch.index + refMatch[0].length);
  // Parse individual references: [N] Author...
  const refRegex = /^\[(\d+)\]\s+(.+?)(?=\n\[(\d+)\]|\n*$)/gms;
  const refs = [];
  let m;
  while ((m = refRegex.exec(refSection)) !== null) {
    const num = m[1];
    const text = m[2].trim();
    // Extract DOI
    const doiMatch = text.match(/DOI:\s*(10\.\d{4,9}\/[^\s]+)/i)
      || text.match(/(https?:\/\/doi\.org\/10\.\d{4,9}\/[^\s]+)/i);
    const doi = doiMatch ? doiMatch[1] : null;
    const doiUrl = doi
      ? (doi.startsWith('http') ? doi : `https://doi.org/${doi.replace(/\.$/, '')}`)
      : null;
    // Clean display text (truncate for sidebar)
    const displayText = text
      .replace(/DOI:\s*10\.\d{4,9}\/[^\s]+/i, '')
      .replace(/https?:\/\/doi\.org\/[^\s]+/i, '')
      .trim()
      .replace(/\s+/g, ' ');
    refs.push({ num, displayText, doiUrl, doi });
  }

  if (refs.length === 0) {
    refsList.innerHTML = '<div style="padding:10px;font-size:13px;color:var(--text-muted)">Could not parse references</div>';
    return;
  }

  refsList.innerHTML = refs.map(r => {
    const doiHtml = r.doiUrl
      ? `<span class="ref-item-doi"><a href="${escapeHtml(r.doiUrl)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">🔗 ${escapeHtml(r.doi ? r.doi.replace(/\.$/, '') : r.doiUrl)}</a></span>`
      : '';
    return `<div class="ref-item" data-ref="${r.num}">
      <span class="ref-item-num">[${r.num}]</span>${escapeHtml(truncate(r.displayText, 200))}
      ${doiHtml}
    </div>`;
  }).join('');
}

// === Comments ===
async function loadComments(path) {
  try {
    const data = await api(`/api/comments?path=${encodeURIComponent(path)}`);
    comments = data.comments || [];
    applyHighlights();
    renderComments();
    updateBadge();
  } catch (err) {
    console.error('Failed to load comments:', err);
    comments = [];
  }
}

function updateBadge() {
  const openCount = comments.filter(c => c.status === 'open').length;
  if (openCount > 0) {
    commentBadge.textContent = openCount;
    commentBadge.style.display = 'inline';
  } else {
    commentBadge.style.display = 'none';
  }
}

function renderComments() {
  const filtered = filterComments(comments);
  commentCount.textContent = `${filtered.length} / ${comments.length}`;

  if (filtered.length === 0) {
    commentList.innerHTML = `
      <div class="empty-state" style="height:200px">
        <div style="font-size:13px;color:var(--text-muted)">
          ${comments.length === 0 ? 'No comments yet.<br>Select text in the document to add one.' : 'No comments match this filter.'}
        </div>
      </div>`;
    return;
  }

  commentList.innerHTML = filtered.map(c => {
    const typeLabels = {
      style: '🎨 Style',
      content: '📝 Content',
      grammar: '🔤 Grammar',
      praise: '⭐ Praise',
      restructure: '🔄 Restructure',
      structure: '🏗️ 结构',
      logic: '🧠 逻辑',
      suggestion: '💡 建议',
      question: '❓ 问题',
    };
    const time = new Date(c.createdAt).toLocaleString();
    const resolvedClass = c.status === 'resolved' ? 'resolved' : '';
    const isGeneral = c.isGeneral || !c.selectedText;
    const generalClass = isGeneral ? 'comment-general' : '';
    const author = c.author || 'Michael';
    const authorClass = author === 'Lulu' ? 'comment-lulu' : 'comment-michael';
    const authorIcon = author === 'Lulu' ? '🤖' : '👤';
    const statusBtn = c.status === 'open'
      ? `<button class="btn btn-sm" onclick="resolveComment('${c.id}')">✅</button>`
      : `<button class="btn btn-sm" onclick="reopenComment('${c.id}')">🔄</button>`;

    // Render replies
    const replies = c.replies || [];
    const repliesHtml = replies.map(r => {
      const replyAuthor = r.author || 'Michael';
      const replyIcon = replyAuthor === 'Lulu' ? '🤖' : '👤';
      const replyTime = new Date(r.createdAt).toLocaleString();
      return `
        <div class="reply-item reply-${replyAuthor.toLowerCase()}">
          <div class="reply-header">
            <span class="reply-author">${replyIcon} ${replyAuthor}</span>
            <span class="reply-time">${replyTime}</span>
            <button class="btn btn-sm btn-danger reply-delete" onclick="event.stopPropagation();deleteReply('${c.id}','${r.id}')">×</button>
          </div>
          <div class="reply-text">${escapeHtml(r.text)}</div>
        </div>`;
    }).join('');

    // Quote section - only show for non-general comments
    const quoteHtml = isGeneral 
      ? '<div class="comment-card-general-tag">📋 整体评论 / General Comment</div>'
      : `<div class="comment-card-quote">"${escapeHtml(truncate(c.selectedText, 120))}"</div>`;

    return `
      <div class="comment-card ${resolvedClass} ${authorClass} ${generalClass}" data-id="${c.id}" onclick="${isGeneral ? '' : `scrollToHighlight('${c.id}')`}">
        <div class="comment-card-header">
          <span class="author-badge">${authorIcon} ${author}</span>
          <span class="comment-card-type" data-type="${c.type}">${typeLabels[c.type] || c.type}</span>
          ${c.status === 'resolved' ? '<span class="resolved-badge">✅ Resolved</span>' : ''}
        </div>
        ${quoteHtml}
        <div class="comment-card-text">${escapeHtml(c.comment)}</div>
        ${replies.length > 0 ? `<div class="replies-container">${repliesHtml}</div>` : ''}
        <div class="comment-card-meta">
          <span class="comment-card-time">${time}</span>
          <div class="comment-card-actions">
            <button class="btn btn-sm" onclick="event.stopPropagation();showReplyInput('${c.id}')">💬</button>
            ${statusBtn}
            <button class="btn btn-sm btn-danger" onclick="event.stopPropagation();deleteComment('${c.id}')">🗑</button>
          </div>
        </div>
        <div class="reply-input-container" id="reply-input-${c.id}" style="display:none;" onclick="event.stopPropagation()">
          <textarea class="reply-textarea" placeholder="Add a reply..." id="reply-text-${c.id}"></textarea>
          <div class="reply-input-actions">
            <button class="btn btn-sm" onclick="submitReply('${c.id}')">Send</button>
            <button class="btn btn-sm" onclick="hideReplyInput('${c.id}')">Cancel</button>
          </div>
        </div>
      </div>`;
  }).join('');
}

function filterComments(list) {
  if (activeFilter === 'all') return list;
  if (activeFilter === 'open') return list.filter(c => c.status === 'open');
  if (activeFilter === 'resolved') return list.filter(c => c.status === 'resolved');
  if (activeFilter === 'general') return list.filter(c => c.isGeneral || !c.selectedText);
  if (activeFilter === 'michael') return list.filter(c => (c.author || 'Michael') === 'Michael');
  if (activeFilter === 'lulu') return list.filter(c => c.author === 'Lulu');
  return list.filter(c => c.type === activeFilter);
}

// === Highlight Application ===
function applyHighlights() {
  if (!currentDoc || comments.length === 0) return;

  // Re-render document first (clean state)
  docContent.innerHTML = currentDoc.html;

  // Apply each comment's highlight
  comments.forEach(comment => {
    highlightText(comment);
  });
}

function highlightText(comment) {
  const searchText = comment.selectedText;
  if (!searchText || searchText.length < 2) return;

  const walker = document.createTreeWalker(docContent, NodeFilter.SHOW_TEXT, null);
  const textNodes = [];
  let node;
  while (node = walker.nextNode()) {
    textNodes.push(node);
  }

  // Find the text across potentially multiple nodes
  // Simple approach: search in each text node
  for (const textNode of textNodes) {
    const idx = textNode.textContent.indexOf(searchText);
    if (idx === -1) continue;

    // Split and wrap
    const before = textNode.textContent.substring(0, idx);
    const match = textNode.textContent.substring(idx, idx + searchText.length);
    const after = textNode.textContent.substring(idx + searchText.length);

    const span = document.createElement('span');
    span.className = `annotation-highlight ${comment.status === 'resolved' ? 'resolved' : ''}`;
    span.dataset.id = comment.id;
    span.dataset.type = comment.type;
    span.textContent = match;
    span.title = `[${comment.type}] ${comment.comment}`;
    span.onclick = (e) => {
      e.stopPropagation();
      focusComment(comment.id);
    };

    const parent = textNode.parentNode;
    const frag = document.createDocumentFragment();
    if (before) frag.appendChild(document.createTextNode(before));
    frag.appendChild(span);
    if (after) frag.appendChild(document.createTextNode(after));
    parent.replaceChild(frag, textNode);

    break; // Only highlight first occurrence
  }
}

function scrollToHighlight(commentId) {
  const highlight = docContent.querySelector(`.annotation-highlight[data-id="${commentId}"]`);
  if (highlight) {
    // Remove active from all
    docContent.querySelectorAll('.annotation-highlight.active').forEach(el => el.classList.remove('active'));
    highlight.classList.add('active');
    highlight.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // Highlight the card too
  commentList.querySelectorAll('.comment-card').forEach(el => el.classList.remove('active'));
  const card = commentList.querySelector(`.comment-card[data-id="${commentId}"]`);
  if (card) card.classList.add('active');
}

function focusComment(commentId) {
  const card = commentList.querySelector(`.comment-card[data-id="${commentId}"]`);
  if (card) {
    card.classList.add('active');
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  // Highlight in doc
  docContent.querySelectorAll('.annotation-highlight.active').forEach(el => el.classList.remove('active'));
  const highlight = docContent.querySelector(`.annotation-highlight[data-id="${commentId}"]`);
  if (highlight) highlight.classList.add('active');
}

// === Comment CRUD ===
async function createComment(selectedText, paragraphContext, commentText, type) {
  if (!currentDoc) return;
  try {
    const newComment = await api(`/api/comments?path=${encodeURIComponent(currentDoc.path)}`, {
      method: 'POST',
      body: JSON.stringify({
        selectedText,
        paragraphContext,
        comment: commentText,
        type,
        startOffset: 0,
        endOffset: 0,
      }),
    });
    comments.push(newComment);
    applyHighlights();
    renderComments();
    updateBadge();

    // Scroll to new comment in sidebar
    setTimeout(() => {
      const card = commentList.querySelector(`.comment-card[data-id="${newComment.id}"]`);
      if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  } catch (err) {
    console.error('Failed to create comment:', err);
    alert('Failed to save comment: ' + err.message);
  }
}

async function resolveComment(id) {
  event && event.stopPropagation();
  if (!currentDoc) return;
  try {
    await api(`/api/comments/${id}?path=${encodeURIComponent(currentDoc.path)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'resolved' }),
    });
    const c = comments.find(c => c.id === id);
    if (c) {
      c.status = 'resolved';
      c.resolvedAt = new Date().toISOString();
    }
    applyHighlights();
    renderComments();
    updateBadge();
  } catch (err) {
    console.error('Failed to resolve comment:', err);
  }
}

async function reopenComment(id) {
  event && event.stopPropagation();
  if (!currentDoc) return;
  try {
    await api(`/api/comments/${id}?path=${encodeURIComponent(currentDoc.path)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'open' }),
    });
    const c = comments.find(c => c.id === id);
    if (c) {
      c.status = 'open';
      c.resolvedAt = null;
    }
    applyHighlights();
    renderComments();
    updateBadge();
  } catch (err) {
    console.error('Failed to reopen comment:', err);
  }
}

async function deleteComment(id) {
  if (!currentDoc) return;
  if (!confirm('Delete this comment?')) return;
  try {
    await api(`/api/comments/${id}?path=${encodeURIComponent(currentDoc.path)}`, {
      method: 'DELETE',
    });
    comments = comments.filter(c => c.id !== id);
    applyHighlights();
    renderComments();
    updateBadge();
  } catch (err) {
    console.error('Failed to delete comment:', err);
  }
}

// === Text Selection ===
function handleSelection() {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !currentDoc) {
    hidePopup();
    return;
  }

  const text = selection.toString().trim();
  if (text.length < 2) {
    hidePopup();
    return;
  }

  // Ensure selection is within document
  const range = selection.getRangeAt(0);
  if (!docContent.contains(range.commonAncestorContainer)) {
    hidePopup();
    return;
  }

  // Get paragraph context
  let contextNode = range.commonAncestorContainer;
  while (contextNode && contextNode !== docContent && !['P', 'LI', 'TD', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6'].includes(contextNode.nodeName)) {
    contextNode = contextNode.parentNode;
  }
  const paragraphContext = contextNode ? contextNode.textContent.substring(0, 300) : '';

  pendingSelection = { text, paragraphContext };

  // Position popup near selection
  const rect = range.getBoundingClientRect();
  addCommentPopup.style.top = `${rect.top + window.scrollY - 40}px`;
  addCommentPopup.style.left = `${rect.left + window.scrollX + (rect.width / 2) - 60}px`;
  addCommentPopup.classList.add('visible');
}

function hidePopup() {
  addCommentPopup.classList.remove('visible');
}

function showCommentModal() {
  if (!pendingSelection) return;
  hidePopup();

  modalSelectedText.textContent = `"${truncate(pendingSelection.text, 300)}"`;
  modalCommentText.value = '';

  // Reset type selection
  modalTypeSelector.querySelectorAll('.type-option').forEach(el => el.classList.remove('selected'));
  modalTypeSelector.querySelector('[data-type="style"]').classList.add('selected');

  commentModal.classList.add('visible');
  setTimeout(() => modalCommentText.focus(), 100);
}

function hideModal() {
  commentModal.classList.remove('visible');
  pendingSelection = null;
}

function submitComment() {
  if (!pendingSelection) return;

  const commentText = modalCommentText.value.trim();
  if (!commentText) {
    modalCommentText.focus();
    return;
  }

  const selectedType = modalTypeSelector.querySelector('.type-option.selected');
  const type = selectedType ? selectedType.dataset.type : 'style';

  createComment(pendingSelection.text, pendingSelection.paragraphContext, commentText, type);
  hideModal();
}

// === Export ===
async function exportComments() {
  if (!currentDoc) return;
  try {
    const data = await api(`/api/export?path=${encodeURIComponent(currentDoc.path)}`);
    // Download as file
    const blob = new Blob([data.markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentDoc.name.replace(/\.[^.]+$/, '')}_review_comments.md`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error('Failed to export:', err);
    alert('Export failed: ' + err.message);
  }
}

// === Event Listeners ===
function setupEventListeners() {
  // Document selection
  docSelect.addEventListener('change', () => loadDocument(docSelect.value));

  // Text selection
  document.addEventListener('mouseup', (e) => {
    // Ignore clicks in sidebar/modal
    if (commentPanel.contains(e.target) || commentModal.contains(e.target)) return;
    setTimeout(handleSelection, 10);
  });

  // Add comment button
  addCommentBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    showCommentModal();
  });

  // Modal
  modalCancel.addEventListener('click', hideModal);
  modalSubmit.addEventListener('click', submitComment);

  commentModal.addEventListener('click', (e) => {
    if (e.target === commentModal) hideModal();
  });

  // Type selector
  modalTypeSelector.addEventListener('click', (e) => {
    const opt = e.target.closest('.type-option');
    if (!opt) return;
    modalTypeSelector.querySelectorAll('.type-option').forEach(el => el.classList.remove('selected'));
    opt.classList.add('selected');
  });

  // Filters
  commentFilters.addEventListener('click', (e) => {
    const chip = e.target.closest('.filter-chip');
    if (!chip) return;
    commentFilters.querySelectorAll('.filter-chip').forEach(el => el.classList.remove('active'));
    chip.classList.add('active');
    activeFilter = chip.dataset.filter;
    renderComments();
  });

  // Toggle panels
  toggleToc.addEventListener('click', () => tocPanel.classList.toggle('collapsed'));
  toggleComments.addEventListener('click', () => commentPanel.classList.toggle('collapsed'));

  // Sidebar tabs
  sidebarTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      sidebarTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.tab;
      tocTab.style.display = target === 'toc' ? '' : 'none';
      refsTab.style.display = target === 'refs' ? '' : 'none';
    });
  });

  // Intercept in-text citation clicks to show in sidebar instead of scrolling
  docContent.addEventListener('click', (e) => {
    const citeLink = e.target.closest('a.cite-link');
    if (citeLink) {
      e.preventDefault();
      const refId = citeLink.getAttribute('href').replace('#', '');
      const num = refId.replace('ref-', '');
      // Switch to refs tab
      sidebarTabs.forEach(t => t.classList.remove('active'));
      document.querySelector('.sidebar-tab[data-tab="refs"]').classList.add('active');
      tocTab.style.display = 'none';
      refsTab.style.display = '';
      // Highlight the ref item
      refsList.querySelectorAll('.ref-item').forEach(el => el.classList.remove('active'));
      const refItem = refsList.querySelector(`.ref-item[data-ref="${num}"]`);
      if (refItem) {
        refItem.classList.add('active');
        refItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  });

  // Export
  exportBtn.addEventListener('click', exportComments);

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    // C to add comment when text selected
    if (e.key === 'c' && !e.ctrlKey && !e.metaKey && pendingSelection && !commentModal.classList.contains('visible')) {
      const activeEl = document.activeElement;
      if (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA') return;
      showCommentModal();
    }

    // Escape to close modal
    if (e.key === 'Escape') {
      if (commentModal.classList.contains('visible')) hideModal();
      hidePopup();
    }

    // Ctrl+Enter to submit
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && commentModal.classList.contains('visible')) {
      submitComment();
    }
  });

  // Click outside to clear highlights
  docContent.addEventListener('click', (e) => {
    if (!e.target.closest('.annotation-highlight')) {
      docContent.querySelectorAll('.annotation-highlight.active').forEach(el => el.classList.remove('active'));
      commentList.querySelectorAll('.comment-card.active').forEach(el => el.classList.remove('active'));
    }
  });
}

// === Utilities ===
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function truncate(str, len) {
  if (str.length <= len) return str;
  return str.substring(0, len) + '...';
}

// === Reply Functions ===
function showReplyInput(commentId) {
  const container = document.getElementById(`reply-input-${commentId}`);
  if (container) {
    container.style.display = 'block';
    const textarea = document.getElementById(`reply-text-${commentId}`);
    if (textarea) textarea.focus();
  }
}

function hideReplyInput(commentId) {
  const container = document.getElementById(`reply-input-${commentId}`);
  if (container) {
    container.style.display = 'none';
    const textarea = document.getElementById(`reply-text-${commentId}`);
    if (textarea) textarea.value = '';
  }
}

async function submitReply(commentId) {
  if (!currentDoc) return;
  const textarea = document.getElementById(`reply-text-${commentId}`);
  const text = textarea ? textarea.value.trim() : '';
  if (!text) {
    if (textarea) textarea.focus();
    return;
  }

  try {
    const newReply = await api(`/api/comments/${commentId}/replies?path=${encodeURIComponent(currentDoc.path)}`, {
      method: 'POST',
      body: JSON.stringify({ text, author: 'Michael' }),
    });
    // Update local comment
    const c = comments.find(c => c.id === commentId);
    if (c) {
      if (!c.replies) c.replies = [];
      c.replies.push(newReply);
    }
    renderComments();
  } catch (err) {
    console.error('Failed to add reply:', err);
    alert('Failed to add reply: ' + err.message);
  }
}

async function deleteReply(commentId, replyId) {
  if (!currentDoc) return;
  if (!confirm('Delete this reply?')) return;
  try {
    await api(`/api/comments/${commentId}/replies/${replyId}?path=${encodeURIComponent(currentDoc.path)}`, {
      method: 'DELETE',
    });
    const c = comments.find(c => c.id === commentId);
    if (c && c.replies) {
      c.replies = c.replies.filter(r => r.id !== replyId);
    }
    renderComments();
  } catch (err) {
    console.error('Failed to delete reply:', err);
  }
}

// === General Comments ===
function openGeneralCommentModal() {
  if (!currentDoc) {
    alert('请先选择一个文档 / Please select a document first');
    return;
  }
  generalCommentModal.classList.add('visible');
  generalCommentText.value = '';
  generalCommentText.focus();
}

async function submitGeneralComment() {
  const text = generalCommentText.value.trim();
  if (!text) {
    alert('请输入评论内容');
    return;
  }
  if (!currentDoc) return;

  try {
    const newComment = await api(`/api/comments?path=${encodeURIComponent(currentDoc.path)}`, {
      method: 'POST',
      body: JSON.stringify({
        selectedText: '',
        comment: text,
        type: selectedGeneralType,
        author: 'Michael',
        isGeneral: true,
      }),
    });
    comments.push(newComment);
    renderComments();
    generalCommentModal.classList.remove('visible');
    generalCommentText.value = '';
  } catch (err) {
    console.error('Failed to add general comment:', err);
    alert('添加失败: ' + err.message);
  }
}

// General comment event listeners
addGeneralBtn?.addEventListener('click', openGeneralCommentModal);
generalCancel?.addEventListener('click', () => generalCommentModal.classList.remove('visible'));
generalSubmit?.addEventListener('click', submitGeneralComment);
generalCommentModal?.addEventListener('click', (e) => {
  if (e.target === generalCommentModal) generalCommentModal.classList.remove('visible');
});

generalTypeSelector?.addEventListener('click', (e) => {
  const opt = e.target.closest('.type-option');
  if (!opt) return;
  generalTypeSelector.querySelectorAll('.type-option').forEach(o => o.classList.remove('selected'));
  opt.classList.add('selected');
  selectedGeneralType = opt.dataset.type;
});

// Keyboard shortcut for general comment modal
generalCommentText?.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 'Enter') {
    submitGeneralComment();
  }
  if (e.key === 'Escape') {
    generalCommentModal.classList.remove('visible');
  }
});

// === Workspace Management ===
async function loadWorkspace() {
  try {
    const data = await api('/api/workspace');
    workspaceInput.value = data.workspace;
    workspaceDisplay.textContent = shortenPath(data.workspace);
    workspaceDisplay.title = data.workspace;
  } catch (err) {
    console.error('Failed to load workspace:', err);
  }
}

function shortenPath(path) {
  if (path.length > 30) {
    return '...' + path.slice(-27);
  }
  return path;
}

async function browseDirectory(path) {
  try {
    const data = await api(`/api/workspace/browse?path=${encodeURIComponent(path)}`);
    currentBrowsePath = data.current;
    
    browserPath.innerHTML = `
      ${data.parent ? '<span class="back-btn" onclick="browseDirectory(\'' + data.parent.replace(/'/g, "\\'") + '\')">⬆️ 上级</span>' : ''}
      <span>${data.current}</span>
    `;
    
    browserList.innerHTML = data.directories.map(dir => `
      <div class="browser-item" onclick="selectDirectory('${dir.path.replace(/'/g, "\\'")}')">
        ${dir.name}
      </div>
    `).join('') || '<div style="padding: 20px; color: var(--text-muted); text-align: center;">No subdirectories</div>';
    
  } catch (err) {
    console.error('Failed to browse directory:', err);
    browserList.innerHTML = '<div style="padding: 20px; color: #c0392b;">Error loading directory</div>';
  }
}

function selectDirectory(path) {
  // Double-click to enter, single click to select
  if (workspaceInput.value === path) {
    browseDirectory(path);
  } else {
    workspaceInput.value = path;
    document.querySelectorAll('.browser-item').forEach(el => el.classList.remove('selected'));
    event.target.classList.add('selected');
  }
}

async function changeWorkspace() {
  const newPath = workspaceInput.value.trim();
  if (!newPath) return;
  
  try {
    const data = await api(`/api/workspace?path=${encodeURIComponent(newPath)}`, {
      method: 'POST',
    });
    workspaceDisplay.textContent = shortenPath(data.workspace);
    workspaceDisplay.title = data.workspace;
    workspaceModal.classList.remove('visible');
    
    // Reload documents
    await loadDocuments();
    
    // Reset current doc
    currentDoc = null;
    docContent.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📚</div>
        <div class="empty-state-text">Workspace changed!<br>Select a document from the dropdown above.</div>
      </div>`;
    
  } catch (err) {
    console.error('Failed to change workspace:', err);
    alert('Failed to change workspace: ' + err.message);
  }
}

function openWorkspaceModal() {
  workspaceModal.classList.add('visible');
  browseDirectory(workspaceInput.value || '~');
}

// Workspace event listeners
changeWorkspaceBtn?.addEventListener('click', openWorkspaceModal);
workspaceCancel?.addEventListener('click', () => workspaceModal.classList.remove('visible'));
workspaceConfirm?.addEventListener('click', changeWorkspace);
workspaceModal?.addEventListener('click', (e) => {
  if (e.target === workspaceModal) workspaceModal.classList.remove('visible');
});

// Double-click to enter directory
browserList?.addEventListener('dblclick', (e) => {
  const item = e.target.closest('.browser-item');
  if (item) {
    const path = item.getAttribute('onclick').match(/'([^']+)'/)[1];
    browseDirectory(path);
  }
});

// === Start ===
init();
loadWorkspace();
