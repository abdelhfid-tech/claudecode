"""Chargement de la configuration TOML.

Les fichiers par défaut sont dans config/ du plugin. Un fichier du même nom dans
<espace de travail>/config/ est fusionné par-dessus (les tables sont fusionnées,
les autres valeurs remplacées).

Une faute de saisie dans un fichier de réglages donne un message court en français,
avec le nom du fichier et la ligne, jamais une trace Python.
"""

from __future__ import annotations

import re
import tomllib
from pathlib import Path
from typing import Any

from . import paths


class ErreurConfig(SystemExit):
    """Faute dans un fichier de réglages.

    Hérite de SystemExit : non rattrapée, elle arrête la commande avec ce seul message
    (code 1), sans trace Python. Un appelant peut la rattraper par son nom.
    """

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message

    def __str__(self) -> str:
        return self.message


def _read_toml(path: Path) -> dict[str, Any]:
    try:
        return tomllib.loads(path.read_text(encoding="utf-8"))
    except UnicodeDecodeError:
        raise ErreurConfig(f"Réglages illisibles : {path} n'est pas enregistré en UTF-8.") from None
    except tomllib.TOMLDecodeError as exc:
        where = re.search(r"line (\d+), column (\d+)", str(exc))
        place = f" à la ligne {where.group(1)}, colonne {where.group(2)}" if where else ""
        raise ErreurConfig(f"Réglages illisibles : faute de saisie dans {path}{place}. "
                           "Vérifiez les guillemets, les crochets et le signe « = », puis relancez.") from None


def deep_merge(base: dict, override: dict) -> dict:
    out = dict(base)
    for key, value in override.items():
        if isinstance(value, dict) and isinstance(out.get(key), dict):
            out[key] = deep_merge(out[key], value)
        else:
            out[key] = value
    return out


def load(name: str, config_dir: Path | None = None, workspace: Path | None = None) -> dict[str, Any]:
    config_dir = config_dir or paths.CONFIG_DIR
    default_path = config_dir / f"{name}.toml"
    data: dict[str, Any] = {}
    if default_path.exists():
        data = _read_toml(default_path)
    ws = workspace or paths.workspace()
    user_path = ws / "config" / f"{name}.toml"
    if user_path.exists():
        data = deep_merge(data, _read_toml(user_path))
    return data


class Zones:
    """Vitrines et pays suivis (config/zones.toml)."""

    def __init__(self, raw: dict[str, Any]):
        self.items: list[dict[str, Any]] = list(raw.get("zone", []))
        if any(not isinstance(z, dict) or not z.get("code") for z in self.items):
            raise ErreurConfig("zones.toml : une zone n'a pas de code (ligne « code = \"FR\" » manquante).")
        codes = [z["code"] for z in self.items]
        doubles = sorted({c for c in codes if codes.count(c) > 1})
        if doubles:
            raise ErreurConfig(f"zones.toml : code de zone en double ({', '.join(doubles)}).")

    def with_flag(self, flag: str) -> list[dict[str, Any]]:
        return [z for z in self.items if z.get(flag)]

    def codes(self) -> list[str]:
        return [z["code"] for z in self.items]

    def get(self, code: str) -> dict[str, Any]:
        for z in self.items:
            if z["code"] == code:
                return z
        raise KeyError(code)


def zones() -> Zones:
    return Zones(load("zones"))
