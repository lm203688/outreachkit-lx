/* OutreachKit business module: local cold email & follow-up sequences.
   Flow: add contacts locally → pick a sequence (cold / follow-up / icebreaker) →
   Gemini BYOK personalizes per contact → preview + copy → export text/CSV.
   v1 only generates and exports; you send from your own mailbox (compliance).
   Factory module contract: MODULE = { id, title, order, init(ctx), render(el) }.
   Manual and AI limits are soft (localStorage, resettable by clearing storage). */
import { makeLimit } from './limit.js';

export const MODULE = {
  id: 'outreach',
  title: 'Outreach',
  order: 70,
  async init(ctx) {
    const api = makeOutreach(ctx.config, ctx);
    ctx.outreach = api;
    return api;
  },
  render(el) { el.__api.render(el); }
};

export function makeOutreach(config, ctx) {
  const cfg = config || {};
  const manualLimit = makeLimit({ prefix: cfg.limitPrefix || 'outreachkit_manual_', max: cfg.manualMax || 10 });
  const aiLimit = (ctx && ctx.limit) || makeLimit({ prefix: 'outreachkit_ai_', max: 20 });

  const SEQUENCES = {
    cold: {
      label: 'Cold email',
      subject: 'Quick idea for {company}',
      body: 'Hi {name},\n\nI came across {company} and thought of a simple idea that could save your team time. Would a 15-minute call next week work?\n\nBest,\nAlex'
    },
    followup: {
      label: 'Follow-up',
      subject: 'Following up — {company}',
      body: 'Hi {name},\n\nJust checking in on my note from last week. If timing is better later, I would be happy to circle back.\n\nBest,\nAlex'
    },
    icebreaker: {
      label: 'Icebreaker',
      subject: 'Thought for {company}',
      body: 'Hi {name},\n\nNoticed {company} is growing — congrats. I have a small, relevant thought for your roadmap if you are open to it.\n\nBest,\nAlex'
    }
  };
  const EMAIL_PROMPT = 'You are a B2B outreach writer. Given a contact and a sequence type, write a short personalized cold email (subject + body). Respond with JSON only: {"subject":"...","body":"..."}. Keep it under 120 words, specific to the contact context. JSON only.';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function nowIso() { return new Date().toISOString(); }
  function fill(tpl, c) {
    return String(tpl || '')
      .replace(/\{name\}/g, c.name || 'there')
      .replace(/\{company\}/g, c.company || 'your team')
      .replace(/\{context\}/g, c.context || '');
  }

  async function list() {
    const rows = await ctx.db.getAll('contacts');
    return rows.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }

  async function add(rec) {
    if (!ctx.pro.isPro() && !manualLimit.canUse()) {
      return { ok: false, error: 'Manual-entry limit reached for this month (up to ' + manualLimit.max + '). Pro removes the limit.' };
    }
    rec = Object.assign({ source: 'manual', createdAt: nowIso(), updatedAt: nowIso() }, rec);
    const id = await ctx.db.add('contacts', rec);
    manualLimit.recordUsage();
    return { ok: true, id };
  }

  async function remove(id) { return ctx.db.remove('contacts', id); }

  async function generate(input, opts) {
    opts = opts || {};
    const c = input.contact || {};
    const seq = SEQUENCES[input.type] || SEQUENCES.cold;
    if (!ctx.pro.isPro() && !aiLimit.canUse()) {
      return { ok: false, error: 'AI email limit reached for this month (up to ' + aiLimit.max + '). Pro removes the limit.' };
    }
    if (opts.mock) {
      aiLimit.recordUsage();
      return { ok: true, data: { subject: fill(seq.subject, c), body: fill(seq.body, c), type: input.type } };
    }
    const key = (ctx.settings && ctx.settings.getKey()) || '';
    const inputText = EMAIL_PROMPT + '\n\nName: ' + c.name + '\nCompany: ' + c.company + '\nContext: ' + c.context + '\nSequence type: ' + seq.label;
    const r = await ctx.gemini.extract(inputText, { apiKey: key, provider: 'gemini' });
    if (!r.ok) return r;
    const data = r.data || {};
    if (!data.subject || !data.body) return { ok: false, error: 'Generation did not return a valid email. Try again.' };
    aiLimit.recordUsage();
    return { ok: true, data: { subject: data.subject, body: data.body, type: input.type } };
  }

  async function exportTxt(rows, type) {
    const seq = SEQUENCES[type] || SEQUENCES.cold;
    const parts = rows.map((c) =>
      'To: ' + (c.email || '') + '\nSubject: ' + fill(seq.subject, c) + '\n\n' + fill(seq.body, c)
    );
    return parts.join('\n\n---\n\n');
  }

  function download(name, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function render(el) {
    el.innerHTML =
      '<div class="panel narrow">' +
        '<h2>Outreach</h2>' +
        '<div class="row between"><p class="muted small" data-x="limits"></p>' +
        '<button class="ghost" data-x="upgrade">Upgrade to Pro ($24)</button></div>' +
      '</div>' +
      '<div class="panel narrow add-form">' +
        '<h3>Add contact</h3>' +
        '<div class="grid2">' +
          '<label><span>Name</span><input data-x="name" placeholder="Jordan Lee" /></label>' +
          '<label><span>Email</span><input data-x="email" placeholder="jordan@acme.com" /></label>' +
        '</div>' +
        '<div class="grid2">' +
          '<label><span>Company</span><input data-x="company" placeholder="Acme Inc" /></label>' +
          '<label><span>Context</span><input data-x="context" placeholder="Met at SaaSCon; interested in onboarding" /></label>' +
        '</div>' +
        '<div class="row"><button class="primary" data-x="add">Add contact</button>' +
        '<button class="ghost" data-x="gen">Generate AI email</button>' +
        '<label class="inline"><input data-x="mock" type="checkbox" /> Mock (offline test)</label></div>' +
        '<label><span>Sequence</span><select data-x="type">' +
          Object.keys(SEQUENCES).map((k) => '<option value="' + k + '">' + SEQUENCES[k].label + '</option>').join('') +
        '</select></label>' +
        '<p class="muted small" data-x="status">Pick a contact, choose a sequence, then Generate. AI uses your own key (Settings). We are not in the middle.</p>' +
      '</div>' +
      '<div class="panel narrow" data-x="previewBox" hidden>' +
        '<div class="row between"><h3 data-x="previewTitle">Draft</h3>' +
        '<div><button class="ghost" data-x="copy">Copy</button>' +
        '<button class="ghost" data-x="exportOne">Export .txt</button></div></div>' +
        '<pre data-x="preview" class="muted small"></pre>' +
      '</div>' +
      '<div class="panel narrow"><h3>Contacts</h3>' +
        '<div class="row"><button class="ghost" data-x="exportAll">Export all as .txt</button></div>' +
        '<div data-x="list"></div></div>';

    const q = (x) => el.querySelector('[data-x="' + x + '"]');
    const upgradeBtn = el.querySelector('[data-x="upgrade"]');
    if (upgradeBtn) upgradeBtn.addEventListener('click', () => ctx.pro && ctx.pro.openCheckout());
    let lastDraft = null;
    const renderLimits = () => {
      q('limits').textContent = 'Free limits this month — manual: ' + manualLimit.remaining() + '/' + manualLimit.max +
        ' · AI: ' + aiLimit.remaining() + '/' + aiLimit.max + '.';
    };
    const selectedContact = () => {
      const rows = el.querySelectorAll('[data-pick]');
      for (const r of rows) if (r.dataset.pick === r.getAttribute('data-active')) return r;
      return rows[0];
    };
    const renderList = async () => {
      const rows = await list();
      const box = q('list');
      if (!rows.length) { box.innerHTML = '<p class="empty">No contacts yet. Add one above.</p>'; return; }
      box.innerHTML = '<div class="table-wrap"><table class="mini"><thead><tr>' +
        '<th></th><th>Name</th><th>Email</th><th>Company</th><th></th></tr></thead><tbody>' +
        rows.map((r, i) => '<tr><td><input type="radio" name="pick" data-pick="' + r.id + '"' + (i === 0 ? ' checked' : '') + ' /></td>' +
          '<td>' + esc(r.name) + '</td><td>' + esc(r.email) + '</td><td>' + esc(r.company) + '</td>' +
          '<td><button class="btn-inline danger" data-del="' + r.id + '">Delete</button></td></tr>').join('') +
        '</tbody></table></div>';
      box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
        if (!confirm('Delete this contact?')) return;
        await remove(Number(b.dataset.del)); renderList();
      }));
    };

    q('add').addEventListener('click', async () => {
      const rec = {
        name: q('name').value.trim(),
        email: q('email').value.trim(),
        company: q('company').value.trim(),
        context: q('context').value.trim()
      };
      if (!rec.name || !rec.email) { q('status').textContent = 'Enter at least name and email.'; return; }
      const res = await add(rec);
      if (!res.ok) { q('status').textContent = res.error; return; }
      q('name').value = ''; q('email').value = ''; q('company').value = ''; q('context').value = '';
      q('status').textContent = 'Contact added.';
      renderLimits(); renderList();
    });
    q('gen').addEventListener('click', async () => {
      const pick = el.querySelector('input[name="pick"]:checked');
      const rows = await list();
      if (!rows.length) { q('status').textContent = 'Add a contact first.'; return; }
      const contact = rows.find((r) => String(r.id) === (pick && pick.dataset.pick)) || rows[0];
      const type = q('type').value;
      const mock = q('mock').checked;
      q('status').textContent = mock ? 'Generating (mock)...' : 'Generating…';
      const r = await generate({ contact, type }, { mock });
      if (!r.ok) { q('status').textContent = r.error; return; }
      lastDraft = r.data;
      q('previewBox').hidden = false;
      q('previewTitle').textContent = 'Draft — ' + contact.name;
      q('preview').textContent = 'To: ' + contact.email + '\nSubject: ' + r.data.subject + '\n\n' + r.data.body;
      q('status').textContent = 'Draft ready. Copy or export, then send from your own mailbox.';
      renderLimits();
    });
    q('copy').addEventListener('click', () => {
      if (!lastDraft) return;
      const txt = q('preview').textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(txt);
      q('status').textContent = 'Copied to clipboard.';
    });
    q('exportOne').addEventListener('click', () => {
      if (!lastDraft) return;
      download('outreach-draft.txt', q('preview').textContent, 'text/plain');
    });
    q('exportAll').addEventListener('click', async () => {
      const rows = await list();
      if (!rows.length) { q('status').textContent = 'No contacts to export.'; return; }
      const txt = await exportTxt(rows, q('type').value);
      download('outreach-sequence.txt', txt, 'text/plain');
      q('status').textContent = 'Exported ' + rows.length + ' drafts. Send from your own mailbox.';
    });
    renderLimits();
    renderList();
  }

  return { list, add, remove, generate, exportTxt, render, SEQUENCES };
}
