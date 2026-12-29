"""Pack the standalone game with player notes, credits and the map database."""
from zipfile import ZipFile, ZIP_DEFLATED
from pathlib import Path

contents = [
    "Marine Drive.html", "README.md", "CREDITS.md",
    "assets/map.json", "assets/three-LICENSE.txt", "assets/barlow-OFL.txt",
    "docs/download.svg", "assets/meshoptimizer-LICENSE.md",
    *(path.as_posix() for path in sorted(Path("assets/motors").glob("*-license.txt"))),
    *(path.as_posix() for path in sorted(Path("docs/screenshots").glob("*.jpg"))),
]
target = Path("Marine Drive - Offline.zip")
with ZipFile(target, "w", compression=ZIP_DEFLATED, compresslevel=5) as package:
    for name in contents:
        package.write(name, name)
with ZipFile(target) as package:
    assert package.testzip() is None
    assert package.read("Marine Drive.html") == Path("Marine Drive.html").read_bytes()
    print(target, target.stat().st_size, "bytes, verified")
