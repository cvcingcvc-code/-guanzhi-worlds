"""Prepare inert JSON in memory. Never runs Git, writes to the inbox, or dispatches work."""
import argparse
import json
from protocol import GOALS, OWNER, Refused, canonical, parse


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("id")
    ap.add_argument("base", help="Full current parent commit")
    ap.add_argument("kind", choices=GOALS)
    ap.add_argument("target")
    ap.add_argument("goal")
    ap.add_argument("--frames", type=int, nargs=2, metavar=("FIRST", "LAST"))
    ap.add_argument("--after", action="append", default=[])
    a=ap.parse_args()
    req=dict(schema=1, id=a.id, base=a.base, coordinator=OWNER, kind=a.kind,
             target=a.target, goal=a.goal, frames=a.frames, depends_on=a.after)
    try:
        parse(canonical(req),a.id,a.base)
    except Refused as exc:
        ap.error(str(exc))
    print(json.dumps(req,indent=2))


if __name__=="__main__":
    main()
