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
    if rev>=25:
        import orchard
        orchard.plant(sc)
        cameras({'Street': ((-3.8,-196,2.06),(-9,-166,3.42),38),
                 'Elm': ((-39.74,-61.68,4.82),(-44,-55.13,6.38),42)})
    if rev>=26:
        drifts.worn(sc)
        cameras({'Lamp': ((-2.29,-21.22,13.169),(-4.534,-18.074,13.97),38),
                 'Gallery': ((-24,-23,10.86),(-1,-17.63,13.37),35),
                 'Water': ((-50,-71,1.14),(-13,-75,-.46),53)})
    if rev>=27:
        import festival
        festival.place(sc)
    if rev>=28:
        festival.refit(sc)
        import ice
        ice.canal(sc)
        cameras({'Vessel': ((-11.55,-26.7,10.86),(-15,-22,9.86),47),
                 'Ornament': ((-2.77,-22.49,12.36),(-5.74,-18.038,13.91),35)})
    if rev>=29:
        import censer
        censer.build(sc,trim=rev>=30)
        cameras({'Porch': ((-30.41,-28.6,12.06),(-12.9,-20.85,12.21),43),
                 'Sunward': ((80,-192,31),(21,-127,20),44),
                 'Scroll': ((35,-193,26),(4,-158,24),54),
                 'Roofline': ((95,-211,64),(28,-177,23),43),
                 'Silhouette': ((0,-284,56.1),(0,-44,12.3),55)})
    if rev>=30:
        import outer_snow
        outer_snow.powder()
