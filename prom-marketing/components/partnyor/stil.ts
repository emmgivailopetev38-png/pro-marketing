/** Стилът на портала на партньора — мобилно първо, големи бутони за палец. */
export const PT_CSS = `
.pt-root{min-height:100vh;background:#0b1020;color:#e8eef7;font:400 16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
.pt-root *{box-sizing:border-box}
.pt-wrap{max-width:760px;margin:0 auto;padding:0 14px 110px}
.pt-head{padding:26px 0 14px}
.pt-brand{font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:#22d3ee;margin:0 0 10px}
.pt-h1{font-size:clamp(26px,7vw,36px);line-height:1.1;margin:0 0 6px;font-weight:700}
.pt-lead{color:#9fb0c7;margin:0}
.pt-tabs{position:sticky;top:0;z-index:5;display:flex;gap:6px;overflow-x:auto;padding:10px 0;background:#0b1020;scrollbar-width:none}
.pt-tabs::-webkit-scrollbar{display:none}
.pt-tab{flex:0 0 auto;font:600 14px/1 system-ui,sans-serif;padding:11px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:transparent;color:#9fb0c7;cursor:pointer;white-space:nowrap}
.pt-tab.on{border-color:#22d3ee;color:#0b1020;background:#22d3ee}
.pt-tab .dot{display:inline-block;min-width:18px;padding:2px 5px;margin-left:6px;border-radius:999px;background:#f87171;color:#fff;font-size:11px}
.pt-card{border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.03);border-radius:16px;padding:16px;margin-top:12px}
.pt-card h2{font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#9fb0c7;margin:0 0 12px}
.pt-card h3{font-size:18px;margin:0 0 4px}
.pt-muted{color:#8a9bb3;font-size:14px}
.pt-nums{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
@media(min-width:560px){.pt-nums{grid-template-columns:repeat(4,1fr)}}
.pt-num{border-radius:12px;background:rgba(0,0,0,.25);padding:12px}
.pt-num b{display:block;font-size:26px;line-height:1.1}
.pt-num small{color:#8a9bb3;font-size:12px}
.pt-num i{font-style:normal;color:#22d3ee;font-size:12px}
.pt-b{font:600 16px/1.15 system-ui,sans-serif;border-radius:12px;padding:14px 16px;min-height:50px;cursor:pointer;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:#e8eef7;-webkit-tap-highlight-color:transparent;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;text-align:center}
.pt-b:disabled{opacity:.5;cursor:default}
.pt-b.go{background:#22d3ee;color:#0b1020;border-color:#22d3ee}
.pt-b.ok{background:#34d399;color:#0b1020;border-color:#34d399}
.pt-b.vb{background:#7360f2;color:#fff;border-color:#7360f2}
.pt-b.sm{min-height:42px;padding:10px 12px;font-size:14px}
.pt-b.full{width:100%}
.pt-row{display:flex;flex-wrap:wrap;gap:8px}
.pt-grid2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pt-in,.pt-ta,.pt-sel{width:100%;border:1px solid rgba(255,255,255,.14);border-radius:12px;background:rgba(0,0,0,.28);color:#e8eef7;padding:13px 14px;font:400 16px/1.4 system-ui,sans-serif}
.pt-ta{min-height:84px;resize:vertical}
.pt-in:focus,.pt-ta:focus,.pt-sel:focus{outline:none;border-color:#22d3ee}
.pt-lbl{display:block;font-size:13px;color:#9fb0c7;margin:10px 0 4px}
.pt-item{border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:14px;margin-top:10px;background:rgba(0,0,0,.2)}
.pt-item.hot{border-color:rgba(251,191,36,.45);background:rgba(251,191,36,.05)}
.pt-pill{display:inline-block;font-size:12px;padding:3px 9px;border-radius:999px;border:1px solid rgba(34,211,238,.4);color:#22d3ee;white-space:nowrap}
.pt-tel{color:#22d3ee;text-decoration:none;font-weight:600}
.pt-status{font-size:14px;min-height:20px;margin-top:8px}
.pt-status.ok{color:#34d399}.pt-status.err{color:#f87171}
.pt-msgs{display:grid;gap:8px}
.pt-msg{max-width:88%;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.06);white-space:pre-wrap}
.pt-msg.me{margin-left:auto;background:rgba(34,211,238,.16)}
.pt-msg small{display:block;color:#8a9bb3;font-size:11px;margin-bottom:3px}
.pt-vid{display:flex;gap:10px;align-items:center;border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:8px;margin-top:8px;cursor:pointer}
.pt-vid.on{border-color:#22d3ee;background:rgba(34,211,238,.08)}
.pt-vid img{width:64px;height:84px;object-fit:cover;border-radius:10px;flex:0 0 auto}
.pt-vid input{width:24px;height:24px;flex:0 0 auto}
.pt-q{border-left:3px solid #22d3ee;padding:4px 12px;margin:12px 0}
.pt-table{width:100%;border-collapse:collapse;font-size:14px}
.pt-table td{padding:9px 6px;border-top:1px solid rgba(255,255,255,.08);vertical-align:top}
.pt-table td.n{text-align:right;white-space:nowrap}
.pt-foot{margin-top:28px;color:#8a9bb3;font-size:13px;text-align:center}
.pt-missing{max-width:520px;margin:18vh auto 0;padding:0 22px;text-align:center}
`;
