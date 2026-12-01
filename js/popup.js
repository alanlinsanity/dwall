/* First-visit pop-up. Content comes from content/popup.json (editable in the
   CMS under Homepage -> Pop-up Ad). Shows once per visitor; if you change the
   content, it shows again to everyone. Add ?popup=1 to the URL to preview it. */
(function(){
  const DELAY_MS = 2500;
  fetch("/content/popup.json?t=" + Date.now(), { cache: "no-store" })
    .then(r => r.ok ? r.json() : null)
    .then(cfg => { if(cfg && cfg.enabled) setup(cfg); })
    .catch(()=>{});

  function setup(cfg){
    const key = "dwall_popup_" + hash([cfg.headline, cfg.text, cfg.image, cfg.buttonLink].join("|"));
    const force = /[?&]popup=1/.test(location.search);
    try{ if(!force && localStorage.getItem(key)) return; }catch(e){}
    setTimeout(()=> show(cfg, key), force ? 300 : DELAY_MS);
  }

  function hash(s){ let h = 0; for(let i = 0; i < s.length; i++){ h = (h * 31 + s.charCodeAt(i)) | 0; } return String(h); }
  function esc(t){ return String(t || "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }

  function show(cfg, key){
    const st = document.createElement("style");
    st.textContent = `
      .dw-pop{position:fixed;inset:0;z-index:200;background:rgba(8,37,72,.62);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:20px;opacity:0;transition:opacity .25s ease}
      .dw-pop.in{opacity:1}
      .dw-pop-card{position:relative;background:#fff;border-radius:22px;max-width:460px;width:100%;overflow:hidden;box-shadow:0 24px 60px rgba(8,37,72,.4);transform:translateY(14px);transition:transform .25s ease;max-height:92vh;overflow-y:auto}
      .dw-pop.in .dw-pop-card{transform:none}
      .dw-pop-img{display:block}
      .dw-pop-card.poster{max-width:min(480px,92vw);overflow:hidden}
      .dw-pop-card.poster img{aspect-ratio:auto;width:100%;height:auto;max-height:78vh;object-fit:contain;background:#0E376B}
      .dw-pop-card img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}
      .dw-pop-body{padding:28px 28px 30px;text-align:center}
      .dw-pop-eyebrow{font:700 12.5px/1 var(--font-body,sans-serif);letter-spacing:.08em;text-transform:uppercase;color:#A47E2C}
      .dw-pop-body h2{font:800 1.7rem/1.2 var(--font-display,sans-serif);color:#13223B;margin:12px 0 0;letter-spacing:-.01em}
      .dw-pop-body p{margin:12px 0 0;color:#56607A;font-size:15px;line-height:1.6}
      .dw-pop-body .btn{margin-top:22px;justify-content:center;width:100%}
      .dw-pop-skip{display:block;margin:14px auto 0;background:none;border:0;color:#8890A3;font:500 13px var(--font-body,sans-serif);text-decoration:underline}
      .dw-pop-x{position:absolute;top:12px;right:12px;width:36px;height:36px;border-radius:50%;border:0;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.2);font-size:16px;color:#13223B;z-index:2}`;
    document.head.appendChild(st);

    const img = cfg.image ? (typeof bustImg === "function" ? bustImg(cfg.image, 900) : cfg.image) : "";
    const link = cfg.buttonLink || "";
    const ext = /^https?:\/\//i.test(link) && link.indexOf(location.host) === -1;
    const tgt = ext ? ' target="_blank" rel="noopener"' : "";
    const el = document.createElement("div");
    el.className = "dw-pop";
    const poster = !!img && !cfg.headline && !cfg.text && !cfg.buttonText;
    const alt = esc(cfg.alt || cfg.headline || "Announcement");
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", cfg.alt || cfg.headline || "Announcement");
    el.innerHTML = `
      <div class="dw-pop-card${poster ? " poster" : ""}">
        <button type="button" class="dw-pop-x" aria-label="Close">✕</button>
        ${img ? (link ? `<a class="dw-pop-img" href="${esc(link)}"${tgt}><img src="${img}" alt="${alt}"></a>` : `<img src="${img}" alt="${alt}">`) : ""}
        <div class="dw-pop-body"${poster ? ' style="padding:12px 16px 14px"' : ""}>
          ${cfg.eyebrow ? `<span class="dw-pop-eyebrow">${esc(cfg.eyebrow)}</span>` : ""}
          ${cfg.headline ? `<h2>${esc(cfg.headline)}</h2>` : ""}
          ${cfg.text ? `<p>${esc(cfg.text)}</p>` : ""}
          ${cfg.buttonText ? `<a class="btn btn-primary" href="${esc(link || "/#contact")}"${tgt}>${esc(cfg.buttonText)}</a>` : ""}
          <button type="button" class="dw-pop-skip">No thanks</button>
        </div>
      </div>`;
    document.body.appendChild(el);
    requestAnimationFrame(()=> el.classList.add("in"));

    function close(){
      try{ localStorage.setItem(key, "1"); }catch(e){}
      el.classList.remove("in");
      setTimeout(()=> el.remove(), 250);
      document.removeEventListener("keydown", onKey);
    }
    function onKey(e){ if(e.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);
    el.querySelector(".dw-pop-x").onclick = close;
    el.querySelector(".dw-pop-skip").onclick = close;
    el.addEventListener("click", e => { if(e.target === el) close(); });
    el.querySelectorAll(".btn, .dw-pop-img").forEach(a => a.addEventListener("click", close));
  }
})();
