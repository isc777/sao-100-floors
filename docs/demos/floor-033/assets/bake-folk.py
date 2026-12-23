"""第 33 層日常活動的鎮民：酒館老闆、琴師、趕牲口的漢克、馬場的朵特、老礦工、雜貨舖老闆娘。用法：python3 bake-folk.py <輸出資料夾> [名稱…]"""
import sys
from sculpt import bake
from folk import jobs
CAST = dict(
    owen=dict(seed=3, skin=0xd9a27c, hair=0x4a3528, top=0xe6dcc6, vest=0x6a2a2a, pants=0x3c3632, boot=0x2c211a, apron=0xe4dcc8, bib=0, towel=1, tie=0x2a2422, w=1.12, belly=.045, roll=1, garter=0x6a2a2a, style='bald', beard='stache', stache=1.15, chain=1, wide=1.05, tuck=0, red=.7),
    lulu=dict(seed=5, skin=0xe6b896, hair=0x70402a, top=0x4c6d68, pants=0x3a3430, boot=0x33241c, skirt=0x46635f, hemcol=0xe0cfa0, collar=0xe8dcc0, fem=1, w=.94, puff=.022, style='bun', ribbon=0xe0cfa0, ears=1, sit=1, part=-.02),
    hank=dict(seed=7, skin=0xc98d68, hair=0x85502f, top=0x8c4236, plaid=1, scarf=0x43565f, pants=0x4a4a50, boot=0x4a2f1e, w=1.3, belly=.07, roll=1, style='short', beard='full', hat=('cowboy', 0x6a4c34, 0x2a1c14), wide=1.12, nose=.006, spur=1, red=.9),
    dot=dict(seed=11, skin=0xd9a078, hair=0xb8935a, top=0xd8ccb0, vest=0x7a5534, pants=0x566069, boot=0x6a3f24, scarf=0xa8803c, fem=1, w=.98, style='braid', ribbon=0xa8402c, hat=('cowboy', 0xb8946a, 0x5b3d25), wrap=0x5b3d25, spur=1, gap=.045),
    silas=dict(seed=13, skin=0xb8805c, hair=0xd6cfc4, top=0x8a7a5c, vest=0x4a4238, pants=0x5c4c3a, boot=0x3e2d20, w=.95, style='bald', beard='long', hat=('cowboy', 0x7a6a54, 0x4a3a2a), curl=-.6, patch=0x8c5a3a, specs=1, sash=0x5b3d25, nose=.008, tuck=0),
    nell=dict(seed=17, skin=0xd9a582, hair=0x7a6a60, top=0x9a7058, pants=0x3a3430, boot=0x33241c, skirt=0x6e463c, hemcol=0x5a342c, apron=0xe8e0cc, bib=1, fem=1, w=1.06, style='bun', ribbon=0x5a342c, specs=1, collar=0xe8dcc0))
if __name__ == '__main__':
    only = sys.argv[2:]; j, low = jobs({k: v for k, v in CAST.items() if not only or k in only}); bake(sys.argv[1] + '/folk.glb', j, low)
