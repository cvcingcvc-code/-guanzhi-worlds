"""Non-destructive development, always based on the verified S05-day snapshot."""
from palette import palette
import roof

def develop(sc,rev):
    m=palette()
    if rev>=6:
        roof.prototype(m)
    if rev>=8:
        import carpentry as wood
        wood.expose(wood.BAY)
        wood.bay(wood.group('11 · 明间木构'),m)
    if rev>=9:
        import joinery
        g=wood.group('12 · 明间装修')
        wood.ties(g,m)
        joinery.sockets(g,m,[-wood.BAY/2,wood.BAY/2])
        joinery.doors(g,m)
