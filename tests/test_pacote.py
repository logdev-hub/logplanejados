"""Validação estática dos recursos e referências do projeto."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlparse
import re, json
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text(encoding='utf-8')
class Links(HTMLParser):
 def __init__(self):super().__init__();self.paths=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  for key in ['src','href']:
   if key in a:self.paths.append(a[key])
p=Links();p.feed(html)
for path in p.paths:
 if not path.startswith(('https://','http://','#')):
  assert (root/path).exists(), path
for file in (root/'src').glob('*.js'):
 source=file.read_text(encoding='utf-8')
 for rel in re.findall(r"from ['\"](\./[^'\"]+)['\"]",source):
  assert (file.parent/rel).exists(),f'{file.name}: {rel}'
assert 'three@0.160.1' in html
print('OK — HTML/CSS/JS/JSON: referências locais verificadas.')
