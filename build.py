#!/usr/bin/env python3
"""Monta o app a partir de src/.
   python3 build.py          -> gera index.html (versão nuvem + app instalável)
   python3 build.py local    -> gera painel-local.html (arquivo único, dados só no navegador)"""
import re, sys, os
ROOT = os.path.dirname(os.path.abspath(__file__)); S = lambda f: open(os.path.join(ROOT, 'src', f), encoding='utf-8').read()
ver = open(os.path.join(ROOT, 'VERSION')).read().strip()
ORDER = ['p3_core.js','p4_ui.js','p5_map.js','p6_dash.js','p7_clients.js','p7b_search.js','p8_admin.js','p8b_xlsx.js','q1_emp.js','q2_pdf.js','q3_orc.js','q4_cob.js','q5_conta.js','p9_boot.js']
js = '\n'.join(S(f) for f in ORDER); js = re.sub(r"const APP_VERSION = '[^']*';", f"const APP_VERSION = '{ver}';", js, count=1)
head = S('p1_head.html').replace('</style>', S('q.css') + '</style>', 1); body = S('p2_body.html')
BASE = '<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
if len(sys.argv) > 1 and sys.argv[1] == 'local':
    out = BASE + head + '\n<style>*{box-sizing:border-box}html,body{margin:0}</style>\n</head>\n<body>\n' + body + '\n<script>\n' + S('gate_ui.js') + '\n' + S('shim.js') + '\n' + S('local_gate.js') + '\n</script>\n<script>\n' + js + '\n</script>\n</body>\n</html>\n'; name = 'painel-local.html'
else:
    extra = '<meta name="theme-color" content="#040a16">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icons/icon-192.png">\n<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Painel">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n'
    reg = "if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));"
    out = BASE + extra + head + '\n<style>*{box-sizing:border-box}html,body{margin:0}</style>\n</head>\n<body>\n' + body + '\n<script src="config.js"></script>\n<script>\n' + S('gate_ui.js') + '\n' + S('shim_cloud.js') + '\n</script>\n<script>\n' + js + '\n</script>\n<script>' + reg + '</script>\n</body>\n</html>\n'; name = 'index.html'
    sw = open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read(); open(os.path.join(ROOT, 'sw.js'), 'w', encoding='utf-8').write(re.sub(r"const VERSION = '[^']*';", f"const VERSION = '{ver}';", sw, count=1))
open(os.path.join(ROOT, name), 'w', encoding='utf-8').write(out); print('ok:', name, f'{len(out)//1024} KB, versão {ver}')
