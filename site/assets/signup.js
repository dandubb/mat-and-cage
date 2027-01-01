// Shows the newsletter sign-up once site.json has "newsletter": { "embed": "https://…" } (a form page to frame) or { "action": "https://…", "field": "email" } (a plain form).
export function signup(box, n, id = 'je') {
  const ok = u => /^https:\/\//.test(u || '');
  if (ok(n?.action)) {
    const f = document.createElement('form'); f.method = 'post'; f.action = n.action; f.target = '_blank'; f.className = 'join';
    f.innerHTML = `<label for="${id}">Your email address</label><input id="${id}" type="email" required autocomplete="email" placeholder="you@example.com"><button>Send me Friday’s email</button>`;
    f.querySelector('input').name = n.field || 'email'; box.replaceChildren(f); return true;
  }
  if (ok(n?.embed)) {
    const i = document.createElement('iframe'); i.src = n.embed; i.title = 'Newsletter sign-up form'; i.height = n.height || 80; i.style.cssText = 'width:100%;max-width:520px;border:0;background:none';
    box.replaceChildren(i); return true;
  }
  return false;
}
