"""Optional one-time OSM refresh. Runtime and normal game builds use assets/map.json."""
from pathlib import Path
import requests

if __name__ == "__main__":
    out = Path("build")
    out.mkdir(exist_ok=True)
    for i in range(3):
        bounds = f"72.808,{18.919+i*.013:.3f},72.837,{18.932+i*.013:.3f}"
        url = f"https://api.openstreetmap.org/api/0.6/map?bbox={bounds}"
        result = requests.get(url, timeout=65, headers={"User-Agent": "MarineDriveGame/1.0 (local map refresh)"})
        result.raise_for_status()
        (out / f"m{i}.osm").write_bytes(result.content)
        print(bounds, len(result.content))
