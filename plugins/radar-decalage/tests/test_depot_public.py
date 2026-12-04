"""Le dépôt est public : aucun fichier suivi par git ne doit contenir de numéro de téléphone ni d'adresse
de courriel personnelle.

Le test lit la liste des fichiers suivis (« git ls-files ») et ne fait aucun appel réseau. Il ne cite aucun
nom propre à l'utilisateur : ce nom serait alors publié par le test lui-même. Les termes privés (nom du
commerce, fournisseurs…) se contrôlent à part, en CI, avec le secret TERMES_PRIVES.
"""

from __future__ import annotations

import re
import shutil
import subprocess
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parents[3]

# Numéros marocains et français. Avec l'indicatif : +212 ou +33 (ou 00212, 0033), puis 9 chiffres.
# Sans indicatif : 05, 06 ou 07 suivis de 8 chiffres. Espaces et points tolérés entre les chiffres.
TELEPHONE_INTL = re.compile(r"(?<![\w+])(?:\+|00)(?:212|33)[ .]?(?:\(0\)[ .]?)?[1-9](?:[ .]?\d){8}(?!\d)")
TELEPHONE_LOCAL = re.compile(r"(?<![\w+.,/-])0[5-7](?:[ .]?\d){8}(?!\d)")
COURRIEL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")

# Adresses publiques déjà présentes, vérifiées une par une : l'attribution des commits, deux contacts
# publics cités par l'étude des sources (docs/etude/sources-open.md), et l'utilisateur SSH de GitHub
# (git@github.com:…, clone d'un dépôt privé par clé de déploiement : deploy/README.md), qui n'est pas un courriel.
COURRIELS_PERMIS = {
    "noreply@anthropic.com",
    "git@github.com",
    "hello@producthunt.com",
    "radar@cloudflare.com",
}
# Domaines réservés aux exemples (RFC 2606).
DOMAINES_EXEMPLE = ("example.com", "example.org", "example.net")


def fichiers_suivis() -> list[Path]:
    if shutil.which("git") is None:
        pytest.skip("git absent")
    out = subprocess.run(["git", "-C", str(REPO), "ls-files", "-z"], capture_output=True)
    if out.returncode != 0:
        pytest.skip("pas un dépôt git (copie du plugin installée ailleurs)")
    return [REPO / nom for nom in out.stdout.decode("utf-8").split("\0") if nom]


def textes():
    for chemin in fichiers_suivis():
        try:
            yield chemin, chemin.read_text(encoding="utf-8")
        except (UnicodeDecodeError, FileNotFoundError):
            continue


def _ligne(texte: str, pos: int) -> int:
    return texte.count("\n", 0, pos) + 1


def courriel_permis(adresse: str) -> bool:
    adresse = adresse.lower()
    return adresse in COURRIELS_PERMIS or adresse.rsplit("@", 1)[1].endswith(DOMAINES_EXEMPLE)


def test_aucun_numero_de_telephone():
    trouves = [f"{chemin.relative_to(REPO)}:{_ligne(texte, m.start())}"
               for chemin, texte in textes()
               for motif in (TELEPHONE_INTL, TELEPHONE_LOCAL)
               for m in motif.finditer(texte)]
    assert not trouves, "Numéro de téléphone dans un fichier suivi (dépôt public) : " + ", ".join(trouves)


def test_aucune_adresse_de_courriel_hors_liste():
    trouves = [f"{chemin.relative_to(REPO)}:{_ligne(texte, m.start())}"
               for chemin, texte in textes()
               for m in COURRIEL.finditer(texte) if not courriel_permis(m.group())]
    assert not trouves, ("Adresse de courriel dans un fichier suivi (dépôt public). Retirez-la, ou ajoutez-la à "
                         "COURRIELS_PERMIS si c'est un contact public : " + ", ".join(trouves))


def test_les_motifs_reconnaissent_les_formes_courantes():
    # Exemples découpés en morceaux : ce fichier est lui-même suivi, il ne doit pas déclencher le contrôle.
    corps = "6 12 34 56 78"
    for numero in ("+212 " + corps, "+212" + corps.replace(" ", ""), "+33 " + corps, "+33 (0)" + corps,
                   "0" + corps, "07.12.34" + ".56.78", "05" + "12345678", "00212 " + corps):
        assert TELEPHONE_INTL.search(numero) or TELEPHONE_LOCAL.search(numero), numero
    for texte in ("+33 mois", "+33,6 %", "1.06" + "12345678", "0000000000", "version 0.6.1", "2026-06-12"):
        assert not (TELEPHONE_INTL.search(texte) or TELEPHONE_LOCAL.search(texte)), texte
    assert courriel_permis("noreply@anthropic.com") and courriel_permis("contact" + "@example.com")
    assert not courriel_permis("quelquun" + "@gmail.com")
