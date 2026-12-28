"""Shared bounds for third-volume study and inspection entry points."""
from pathlib import Path

import bpy
from coordination.relay import ROOT, guard
from coordination.protocol import require

BUILD=ROOT/'build/dunhuang'
ARCHIVE=ROOT/'showcase/dunhuang/projects'


def check_cloud():
    guard()
    require(Path.cwd().resolve()==ROOT,'run at the Dunhuang checkout root')
    require(bpy.app.version==(4,5,17),'use Blender 4.5.17 LTS')


def project(raw):
    p=ROOT/raw
    require(p.resolve()==p and p.is_file() and p.suffix=='.blend' and (
        p.is_relative_to(BUILD) or p.is_relative_to(ARCHIVE)), 'expected saved Cloud project')
    return p


def study(area, take):
    stem=str(take)
    directory=BUILD/area/stem
    require(area in ('flight','sculpture','ornament','foley','within','river','revel','process')
            and stem not in ('','.','..')
            and Path(stem).name==stem and directory.resolve()==directory,'invalid study directory')
    return directory.relative_to(ROOT)
