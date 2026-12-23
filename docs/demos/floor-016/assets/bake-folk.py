"""第 16 層日常活動的鎮民：渡船的盧卡、掌勺的烏瑪、老漁人哈坎、補網的佩塔、扛鹽磚的東戈。用法：python3 bake-folk.py <輸出資料夾> [名稱…]
ai_assisted: true，human_reviewed: false。"""
import sys
from sculpt import bake
from folk import jobs
CAST = dict(
    luka=dict(seed=4, skin=0xb87f58, hair=0x2e241e, top=0xd8cdb0, vest=0x3f6a66, pants=0x54503f, boot=0x5b3d25, bare=1, w=1.0, roll=1, open=1, sash=0x7a5a34, hat=('straw', 0xcdb06c, 0x3f6a66), style='short', gap=.05, nose=.004, tuck=0),
    uma=dict(seed=6, skin=0xd79c74, hair=0x5a3324, top=0xb8653f, pants=0x3f3a34, boot=0x4a3322, skirt=0x6a4a38, hemcol=0xd8b878, apron=0xe6dcc0, bib=1, towel=1, fem=1, w=1.12, roll=1, style='bun', ribbon=0xd8b878, hat=('wrap', 0xd9a441, 0xa8502c), ears=1, red=.7),
    hakan=dict(seed=9, skin=0xa8734e, hair=0xdcd6ca, top=0x6f7a5c, vest=0x54483a, pants=0x4c4638, boot=0x3e2d20, bare=1, w=.96, style='bald', beard='long', hat=('leaf', 0x847e4e, 0x8a6b3e), patch=0x7d8a5a, sash=0x5b3d25, nose=.009, tuck=0, red=.6),
    petta=dict(seed=12, skin=0xc58a62, hair=0x3b2a20, top=0x4f7f86, vest=0x8a5a3c, pants=0x6b5f48, boot=0x5b3d25, bare=1, fem=1, w=.95, roll=1, style='braid', ribbon=0xe0b050, wrap=0x5b3d25, scarf=0xd9773f, gap=.045, ears=1),
    dongo=dict(seed=15, skin=0x9c6a48, hair=0x241b16, top=0xcfc4a6, pants=0x5a4a3a, boot=0x4a3322, w=1.2, belly=.03, roll=1, open=1, scarf=None, wrap=0xe6dfcc, style='short', beard='full', hat=('wrap', 0xe4dcc6, 0x7d443b), wide=1.12, nose=.006, belt=0x7d443b, tuck=1))
if __name__ == '__main__':
    only = sys.argv[2:]; j, low = jobs({k: v for k, v in CAST.items() if not only or k in only}); bake(sys.argv[1] + '/folk.glb', j, low)
