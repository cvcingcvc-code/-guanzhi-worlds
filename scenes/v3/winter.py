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
    if rev>=24:
        import drifts
        drifts.scattered(sc)
        from studio import cameras
        cameras({'Grove': ((-34,-69,4.1),(-45,-55,6.05),34)})
