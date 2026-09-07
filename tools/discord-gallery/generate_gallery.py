#!/usr/bin/env python3
"""Generate a private, standalone image gallery from a DiscordChatExporter CSV.

The output is intentionally written outside public/ and is suitable for local
review only. No network requests are made by this generator.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
from pathlib import Path
from urllib.parse import urlparse

IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".bmp", ".svg"}
URL_RE = re.compile(r"https?://[^\s,]+", re.I)


def attachment_urls(value: str) -> list[str]:
    """Extract URL values from comma/newline separated exporter output."""
    return [m.group(0).rstrip("\\\"'") for m in URL_RE.finditer(value or "")]


def is_image(url: str) -> bool:
    return Path(urlparse(url).path).suffix.lower() in IMAGE_EXTENSIONS


def generate(csv_path: Path, output: Path, context: int = 2) -> tuple[int, int]:
    with csv_path.open("r", encoding="utf-8-sig", newline="") as handle:
        rows = list(csv.DictReader(handle))
    messages = []
    image_count = 0
    for index, row in enumerate(rows):
        attachments = []
        for url in attachment_urls(row.get("Attachments", "")):
            parsed = urlparse(url)
            if parsed.scheme.lower() not in {"http", "https"} or not parsed.netloc:
                continue
            image = is_image(url)
            image_count += int(image)
            attachments.append({"url": url, "image": image, "name": Path(parsed.path).name or "attachment"})
        if not attachments:
            continue
        nearby = []
        for neighbor in rows[max(0, index - context): min(len(rows), index + context + 1)]:
            nearby.append({"author": neighbor.get("Author", ""), "date": neighbor.get("Date", ""), "text": neighbor.get("Content", "")})
        messages.append({
            "author": row.get("Author", ""),
            "date": row.get("Date", ""),
            "text": row.get("Content", ""),
            "attachments": attachments,
            "nearby": nearby,
        })
    payload = {"source": csv_path.name, "messages": messages, "imageCount": image_count, "messageCount": len(messages)}
    data = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    # JSON is placed in a non-executable script element and parsed at runtime.
    # Escape characters that could terminate the raw-text script element while
    # keeping URL ampersands intact (HTML entities are not decoded in scripts).
    safe_data = data.replace("&", "\\u0026").replace("<", "\\u003c").replace(">", "\\u003e")
    page = PAGE.replace("__PAYLOAD__", safe_data)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(page, encoding="utf-8")
    return len(rows), image_count


PAGE = r'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><title>Private Discord image gallery</title>
<style>
:root{color-scheme:dark;--bg:#111318;--panel:#1b1f28;--ink:#f4f1e9;--muted:#a7adbb;--line:#343b48;--accent:#f0bd67}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,sans-serif}header{position:sticky;top:0;z-index:2;background:#111318ee;backdrop-filter:blur(8px);border-bottom:1px solid var(--line);padding:16px clamp(16px,4vw,48px)}h1{font-size:clamp(1.25rem,3vw,2rem);margin:0 0 4px}.note{color:var(--muted);margin:0 0 14px}.controls{display:flex;flex-wrap:wrap;gap:8px}.controls input,.controls select,.controls button{background:var(--panel);border:1px solid var(--line);border-radius:6px;color:var(--ink);padding:8px 10px}.controls input{min-width:190px;flex:1}.controls button{cursor:pointer}.controls button.active{border-color:var(--accent);color:var(--accent)}main{max-width:1400px;margin:auto;padding:20px clamp(16px,4vw,48px)}#status{color:var(--muted);margin-bottom:15px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}.card{background:var(--panel);border:1px solid var(--line);border-radius:9px;overflow:hidden;display:flex;flex-direction:column}.media{aspect-ratio:4/3;background:#0b0d11;display:flex;align-items:center;justify-content:center}.media img{width:100%;height:100%;object-fit:contain}.broken{color:var(--muted);padding:16px;text-align:center}.body{padding:12px}.meta{display:flex;justify-content:space-between;gap:10px;color:var(--muted);font-size:.85rem}.text{white-space:pre-wrap;margin:8px 0;max-height:8em;overflow:auto}.links{display:flex;gap:10px;flex-wrap:wrap;font-size:.85rem}.links a{color:var(--accent)}.context{border-top:1px solid var(--line);margin-top:10px;padding-top:8px;color:var(--muted);font-size:.8rem}.context p{margin:3px 0}.context b{color:var(--ink)}
</style></head><body><header><h1>Private Discord image gallery</h1><p class="note">Local review of <span id="source"></span>. Discord message IDs are not present, so message links cannot be reconstructed.</p><div class="controls"><input id="search" type="search" placeholder="Filter author or message text"><select id="author"><option value="">All authors</option></select><select id="sort"><option value="asc">Oldest first</option><option value="desc">Newest first</option></select><button id="favorites">Favorites only</button><button id="export">Export favorites</button></div></header><main><div id="status"></div><section class="grid" id="grid"></section></main>
<script id="payload" type="application/json">__PAYLOAD__</script><script>
const data=JSON.parse(document.getElementById('payload').textContent);
const sourceEl=document.getElementById('source'), searchEl=document.getElementById('search'), authorEl=document.getElementById('author'), sortEl=document.getElementById('sort'), favoritesEl=document.getElementById('favorites'), exportEl=document.getElementById('export'), statusEl=document.getElementById('status'), grid=document.getElementById('grid');
const state={q:'',author:'',sort:'asc',favorites:false,marked:new Set(JSON.parse(localStorage.getItem('discord-gallery-favorites')||'[]'))};
sourceEl.textContent=data.source; [...new Set(data.messages.map(m=>m.author).filter(Boolean))].sort((a,b)=>a.localeCompare(b)).forEach(a=>authorEl.add(new Option(a,a)));
function dateValue(m){const n=Date.parse(m.date);return Number.isNaN(n)?0:n}
function render(){let found=data.messages.flatMap((m,mi)=>m.attachments.filter(a=>a.image).map((a,ai)=>({m,a,key:mi+':'+ai,mi})));found=found.filter(x=>{const hay=(x.m.author+' '+x.m.text).toLowerCase();return(!state.q||hay.includes(state.q))&&(!state.author||x.m.author===state.author)&&(!state.favorites||state.marked.has(x.key))});found.sort((a,b)=>(dateValue(a.m)-dateValue(b.m))*(state.sort==='asc'?1:-1));statusEl.textContent=`${found.length} image${found.length===1?'':'s'} shown · ${data.imageCount} total · ${data.messages.length} messages with attachments`;grid.replaceChildren(...found.map(x=>card(x)));}
function card(x){const c=document.createElement('article');c.className='card';const media=document.createElement('div');media.className='media';const img=new Image();img.loading='lazy';img.referrerPolicy='no-referrer';img.alt=x.a.name;img.src=x.a.url;const fail=()=>{media.replaceChildren(Object.assign(document.createElement('div'),{className:'broken',textContent:'This attachment could not be loaded (it may have expired).'}))};img.addEventListener('error',fail,{once:true});media.append(img);const b=document.createElement('div');b.className='body';const meta=document.createElement('div');meta.className='meta';meta.innerHTML=`<span>${esc(x.m.author||'Unknown author')}</span><time>${esc(x.m.date||'Unknown date')}</time>`;const p=document.createElement('p');p.className='text';p.textContent=x.m.text||'';const links=document.createElement('div');links.className='links';const open=document.createElement('a');open.href=x.a.url;open.target='_blank';open.rel='noreferrer';open.textContent='Open original attachment';const fav=document.createElement('button');fav.textContent=state.marked.has(x.key)?'★ Favorited':'☆ Favorite';fav.onclick=()=>{state.marked.has(x.key)?state.marked.delete(x.key):state.marked.add(x.key);localStorage.setItem('discord-gallery-favorites',JSON.stringify([...state.marked]));render()};links.append(open,fav);const ctx=document.createElement('div');ctx.className='context';ctx.innerHTML='<b>Nearby context</b>';x.m.nearby.forEach(n=>{const q=document.createElement('p');q.textContent=`${n.author||'Unknown'} · ${n.date||''}: ${n.text||''}`;ctx.append(q)});b.append(meta,p,links,ctx);c.append(media,b);return c}
function esc(s){const t=document.createElement('textarea');t.textContent=s;return t.innerHTML}searchEl.oninput=()=>{state.q=searchEl.value.toLowerCase();render()};authorEl.onchange=()=>{state.author=authorEl.value;render()};sortEl.onchange=()=>{state.sort=sortEl.value;render()};favoritesEl.onclick=()=>{state.favorites=!state.favorites;favoritesEl.classList.toggle('active',state.favorites);render()};exportEl.onclick=()=>{const selected=[];data.messages.forEach((m,mi)=>m.attachments.filter(a=>a.image).forEach((a,ai)=>{if(state.marked.has(mi+':'+ai))selected.push({url:a.url,author:m.author,date:m.date,text:m.text})}));const blob=new Blob([JSON.stringify(selected,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='discord-gallery-favorites.json';a.click();URL.revokeObjectURL(a.href)};render();
</script></body></html>'''


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path)
    parser.add_argument("-o", "--output", type=Path, default=Path("artifacts/discord-gallery/index.html"))
    parser.add_argument("--context", type=int, default=2, help="messages before/after each attachment (default: 2)")
    args = parser.parse_args()
    rows, images = generate(args.csv, args.output, max(0, args.context))
    print(f"Generated {args.output} from {rows} CSV rows; {images} image attachments.")
