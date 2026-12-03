"""Validação da identidade visual LogPlanejados."""
from pathlib import Path

root=Path(__file__).resolve().parents[1]
brand=(root/'src/brand.css').read_text(encoding='utf-8')
html=(root/'index.html').read_text(encoding='utf-8')
for token in ('--lp-gold-light:#ead384','--lp-gold:#ce9649','--lp-bronze:#90623b','--lp-black:#0f0f0e','--lp-graphite:#393938','--lp-ice:#f0efec'):
    assert token in brand, token
assert 'href="./src/brand.css"' in html
assert 'src="./logo.png"' in html
assert 'alt="LogPlanejados"' in html
assert 'lang="pt-BR"' in html
assert (root/'logo.png').exists()
print('OK — paleta LogPlanejados, logo local e interface pt-BR presentes.')
