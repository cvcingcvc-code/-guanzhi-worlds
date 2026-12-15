"""P4+. Replay changes from an intact structural checkpoint."""
import pigments

def finish(sc,rev):
    if rev>=21:
        pigments.timber()
    if rev>=22:
        pigments.mineral()
    if rev>=23:
        pigments.joints()
        pigments.paving()
