"""A nine-ledged cliff facade. Design datums estimated by silhouette, not measured."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Ledge:
    sill: float
    eave: float
    half: float
    line: float
    overhang: float
    rise: float
    pitch: float
    bays: int

    @property
    def span(self):
        return 2*self.half/self.bays

    @property
    def axes(self):
        return [self.span*(i-self.bays*.5) for i in range(self.bays+1)]

    @property
    def height(self):
        return self.eave-self.sill


# Height of the occupied ledge, projected eave lip, half-width between the outer
# columns, front row of columns (negative Y towards viewers), cornice, sweep,
# uphill rise, number of bays. The upper two crowns sit above the bare cliff.
STACK = (
    Ledge(.68, 6.75, 13.5, -11.65, 2.26, .98, 2.15, 5),
    Ledge(8.63, 15.14, 12.62, -9.94, 2.01, 1.11, 1.95, 5),
    Ledge(16.78, 21.91, 11.97, -8.48, 1.94, 1.19, 1.91, 5),
    Ledge(23.54, 27.91, 11.11, -7.11, 1.74, 1.08, 1.66, 5),
    Ledge(29.22, 32.07, 10.28, -5.89, 1.43, 1.02, 1.49, 5),
    Ledge(33.31, 35.55, 9.42, -4.89, 1.27, .94, 1.28, 5),
    Ledge(36.59, 37.99, 8.29, -4.03, 1.06, .88, 1.18, 5),
    Ledge(38.95, 40.28, 6.41, -2.89, 1.15, 1.04, 1.14, 5),
    Ledge(41.11, 42.02, 2.98, -1.61, 1.07, .98, 1.92, 3),
)
