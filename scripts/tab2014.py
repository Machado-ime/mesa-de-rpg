FULL=[[2],[3],[4,2],[4,3],[4,3,2],[4,3,3],[4,3,3,1],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2,1],[4,3,3,3,2,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1,1],[4,3,3,3,3,1,1,1,1],[4,3,3,3,3,2,1,1,1],[4,3,3,3,3,2,2,1,1]]
HALF=[[],[2],[3],[3],[4,2],[4,2],[4,3],[4,3],[4,3,2],[4,3,2],[4,3,3],[4,3,3],[4,3,3,1],[4,3,3,1],[4,3,3,2],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2]]
def slots(row,n): r=[str(x) for x in row]; return r+['—']*(n-len(r))
def ordn(n,en): return (str(n)+{1:'st',2:'nd',3:'rd'}.get(n,'th')) if en else str(n)
def cols2014(cls,L,en=True):
    i=L-1
    if cls=='Barbarian': return [(['2','2','3','3','3','4','4','4','4','4','4','5','5','5','5','5','6','6','6']+['Unlimited' if en else 'Ilimitada'])[i], '+2' if L<9 else '+3' if L<16 else '+4']
    if cls=='Bard': return [str(([2,2,2]+[3]*6+[4]*11)[i]), str([4,5,6,7,8,9,10,11,12,14,15,15,16,18,19,19,20,22,22,22][i])]+slots(FULL[i],9)
    if cls=='Cleric': return [str(([3,3,3]+[4]*6+[5]*11)[i])]+slots(FULL[i],9)
    if cls=='Druid': return [str(([2,2,2]+[3]*6+[4]*11)[i])]+slots(FULL[i],9)
    if cls=='Wizard': return [str(([3,3,3]+[4]*6+[5]*11)[i])]+slots(FULL[i],9)
    if cls=='Fighter': return []
    if cls=='Monk': return ['1d4' if L<5 else '1d6' if L<11 else '1d8' if L<17 else '1d10', '—' if L==1 else str(L),
        '—' if L==1 else ('+10' if L<6 else '+15' if L<10 else '+20' if L<14 else '+25' if L<18 else '+30')+(' ft.' if en else '')]
    if cls=='Paladin': return slots(HALF[i],5)
    if cls=='Ranger': return ['—' if L==1 else str([0,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11][i])]+slots(HALF[i],5)
    if cls=='Rogue': return [f'{(L+1)//2}d6']
    if cls=='Sorcerer': return ['—' if L==1 else str(L), str(([4,4,4]+[5]*6+[6]*11)[i]), str([2,3,4,5,6,7,8,9,10,11,12,12,13,13,14,14,15,15,15,15][i])]+slots(FULL[i],9)
    if cls=='Warlock':
        sl=[1,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,4,4,4,4][i]; lv=min(5,(L+1)//2)
        inv=['—',2,2,2,3,3,4,4,5,5,5,6,6,6,7,7,7,8,8,8][i]
        return [str(([2,2,2]+[3]*6+[4]*11)[i]), str([2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15][i]), str(sl), ordn(lv,en), str(inv)]
