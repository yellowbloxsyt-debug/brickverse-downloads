import sys, re
src, out = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit(f'Anchor found {n} times (wanted {count}): {old[:90]!r}')
    s = s.replace(old, new)

# expose app + helpers for the add-on
rep('window.__bvScan=lY,', 'window.__bvScan=lY,window.__bvApp=this,window.__bvX={ps,ep,Oy,ur,lY,bi},')
# rating chip on game cards
rep('${i?`<span class="tag live-tag">', '${window.__bvRateChip?window.__bvRateChip(e):""}${i?`<span class="tag live-tag">')
# rating controls in Game Settings, and saving them
rep("VR only \\u2014 needs a headset (computers and phones can't play it)</option></select></label>",
    "VR only \\u2014 needs a headset (computers and phones can't play it)</option></select></label>\n      ${window.__bvLabelsUI?window.__bvLabelsUI(this.meta):\"\"}")
rep('this.meta.vr=Kn("#gs-vr",h).value,', 'this.meta.vr=Kn("#gs-vr",h).value,window.__bvReadLabels&&(this.meta.labels=window.__bvReadLabels(h,this.meta)),')
# publish + list carry the labels
rep('let h={vr:["optional","required"].includes(e.vr)?e.vr:"off",',
    'let h={vr:["optional","required"].includes(e.vr)?e.vr:"off",icon:window.__bvCleanIcon?window.__bvCleanIcon(e.icon):null,remix:!!e.remix,remixOf:window.__bvCleanRemixOf?window.__bvCleanRemixOf(e.remixOf):null,labels:e.labels&&window.__bvCleanLabels?window.__bvCleanLabels(Object.assign({},e.labels,{shop:!!(t&&t.meta&&t.meta.products&&t.meta.products.length)})):null,')
rep('vr:o.vr||"off",badges:', 'vr:o.vr||"off",labels:o.labels||null,remix:!!o.remix,remixOf:o.remixOf||null,icon:o.icon||null,badges:')
# "What's in this game" on the details page
rep('document.body.appendChild(i),this.gameBadges(t)', 'document.body.appendChild(i),window.__bvRateDetails&&window.__bvRateDetails(i,t,this),this.gameBadges(t)')
# creators keep 90%: game shop purchases and catalog items
rep('this.stats.recordSpend(o,a,i),!0)', 'this.stats.recordSpend(o,a,i),window.__bvPay&&window.__bvPay("game",o,i,a),!0)')
rep('(t.bricks-=e.price,sG(t).items[e.id]=Date.now(),this.app.saveProfile(),{ok:!0})',
    '(t.bricks-=e.price,sG(t).items[e.id]=Date.now(),this.app.saveProfile(),window.__bvPay&&window.__bvPay("item",e,e.price,e.name),{ok:!0})')
rep('<small class="fine">Bricks are pretend play money in Brickverse. No real money is used.</small>',
    '${!s&&window.__bvShareNote?window.__bvShareNote(o):""}<small class="fine">Bricks are pretend play money in Brickverse. No real money is used.</small>')
rep('this.mutes=await bet(),this.myUid=await ket();',
    'window.__bvClaim&&await window.__bvClaim(this).catch(a=>console.warn("earnings",a)),this.mutes=await bet(),this.myUid=await ket();')
# Photo to 3D in the Studio ribbon
m = re.search(r'\$\{e\("images","Images",', s)
assert m and s.count('${e("images","Images",') == 1
btn = ('${e("photo3d","Photo to 3D",t(\'<rect x="3" y="7" width="18" height="13" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/>'
       '<path d="M8 7l1.5-3h5L16 7" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="13.5" r="3.6" fill="none" stroke="currentColor" stroke-width="1.8"/>\'),'
       '"Photo to 3D: take a photo of a real object and turn it into a brick model")}\n         ')
s = s[:m.start()] + btn + s[m.start():]
rep('case"images":return this.runtime?void 0:iet(this);',
    'case"images":return this.runtime?void 0:iet(this);case"photo3d":return this.runtime?void 0:window.__bvPhoto3D(this,{V3:ye,C3:gn});')
rep('meta:{name:t.name,description:t.description,genre:t.genre,published:t.published,banner:bi.banner(e)}', 'meta:{name:t.name,description:t.description,genre:t.genre,published:t.published,banner:bi.banner(e),labels:t.labels,remix:t.remix,remixOf:t.remixOf,icon:t.icon}')
rep('return e5||(e5=n.createGain(),e5.gain.value=G6,e5.connect(n.destination)),e5}', 'return e5||(e5=n.createGain(),e5.gain.value=G6,e5.connect(n.destination),window.__bvAudio={ctx:n,master:e5}),e5}')
rep('obby:"\\u{1F3C1}",platformer2d:"\\u{1F344}"}[i.id]}', 'obby:"\\u{1F3C1}",platformer2d:"\\u{1F344}",vr:"\\u{1F97D}"}[i.id]||"\\u2728"}')
# version
rep('window.BV_VERSION="1.18.0"', 'window.BV_VERSION="1.21.0"')
# styles + add-on script
css = open('addon.css', encoding='utf-8').read()
i = s.find('</style>'); s = s[:i] + css + s[i:]
js = open('addon.js', encoding='utf-8').read()
anchor = '<div id="app"></div>'
assert s.count(anchor) == 1
s = s.replace(anchor, anchor + '\n<script>' + js + '</script>')
open(out, 'w', encoding='utf-8').write(s)
print('patched OK', len(s))
