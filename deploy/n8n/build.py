"""Assemble les flux n8n du radar à partir des nœuds Code de src/.

python3 deploy/n8n/build.py   ->   deploy/n8n/radar-contenu-reactif.json   (candidats du jour, brouillon à valider)
                                   deploy/n8n/radar-plan-semaine.json      (plan du lundi et ses brouillons)
                                   deploy/n8n/radar-alerte-erreur.json     (alerte Telegram si un flux échoue)

Versions des nœuds vérifiées sur n8n-nodes-base 2.49.8 : Webhook 2, Form Trigger 2.2,
Code 2, HTTP Request 4.2, Telegram 1.2, Wait 1.1 (reprise sur formulaire), Error Trigger 1.
Les identifiants (Radar token, Anthropic, Blotato, Telegram, accès au formulaire) ne sont
pas dans les fichiers : vous les choisissez sur chaque nœud après l'import.

Ordre d'exécution « v1 » : n8n termine une branche avant la suivante, de la plus haute à la
plus basse sur le canevas. Les avis (santé, messages écrits par le code) sont donc placés
au-dessus de l'appel à Claude : ils partent avant lui, et avant l'attente de votre décision.
src/commun.js est ajouté en tête des nœuds qui s'en servent (découpe des messages, dates).
"""

from __future__ import annotations

import json
import re
import uuid
from pathlib import Path

HERE = Path(__file__).resolve().parent
NS = uuid.UUID("6f1d2c3a-7b8e-4f90-a1b2-c3d4e5f60718")
COMMUN = (HERE / "src" / "commun.js").read_text(encoding="utf-8")


def uid(name: str) -> str:
    return str(uuid.uuid5(NS, name))


def code(name: str, file: str, pos: tuple[int, int], commun: bool = False, key: str = "") -> dict:
    js = (HERE / "src" / file).read_text(encoding="utf-8")
    return {"id": uid(key + name), "name": name, "type": "n8n-nodes-base.code", "typeVersion": 2, "position": list(pos),
            "parameters": {"jsCode": (COMMUN + js) if commun else js}}


TELEGRAM_CHAT = "={{ $('Réglages').first().json.settings.telegram_chat_id }}"


def telegram(name: str, text: str, pos: tuple[int, int], key: str = "", **extra) -> dict:
    return {"id": uid(key + name), "name": name, "type": "n8n-nodes-base.telegram", "typeVersion": 1.2,
            "position": list(pos), **extra,
            "parameters": {"chatId": TELEGRAM_CHAT, "text": text,
                           "additionalFields": {"appendAttribution": False, "disable_web_page_preview": True}}}


def claude(name: str, pos: tuple[int, int], key: str = "") -> dict:
    """Appel à l'API Claude : deux essais, puis la sortie d'erreur (un message le dit, au lieu du silence)."""
    return {"id": uid(key + name), "name": name, "type": "n8n-nodes-base.httpRequest", "typeVersion": 4.2,
            "position": list(pos), "retryOnFail": True, "maxTries": 2, "waitBetweenTries": 5000,
            "onError": "continueErrorOutput",
            "parameters": {
                "method": "POST", "url": "https://api.anthropic.com/v1/messages",
                "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth",
                "sendHeaders": True,
                "headerParameters": {"parameters": [
                    {"name": "anthropic-version", "value": "2026-10-21"},
                    {"name": "anthropic-beta", "value": "server-side-fallback-2026-07-01"},
                ]},
                "sendBody": True, "specifyBody": "json", "jsonBody": "={{ JSON.stringify($json.request) }}",
                "options": {"timeout": 180000}}}


def webhook(name: str, path: str, webhook_id: str, pos: tuple[int, int], key: str = "") -> dict:
    return {"id": uid(key + name), "name": name, "type": "n8n-nodes-base.webhook", "typeVersion": 2,
            "position": list(pos), "webhookId": webhook_id,
            "parameters": {"httpMethod": "POST", "path": path, "authentication": "headerAuth",
                           "responseMode": "onReceived", "options": {}}}


def link(*branches: list[str]) -> dict:
    """Connexions d'un nœud : une liste de cibles par sortie (sortie 0, puis sortie d'erreur 1 s'il y a lieu)."""
    return {"main": [[{"node": t, "type": "main", "index": 0} for t in targets] for targets in branches]}


def workflow(name: str, nodes: list[dict], connections: dict) -> dict:
    return {"name": name, "nodes": nodes, "connections": connections, "settings": {"executionOrder": "v1"},
            "pinData": {}, "meta": {"templateCredsSetupCompleted": False}}


# ---- Flux 1 : contenu réactif ----

REACTIF = workflow("Radar : contenu réactif", [
    webhook("Candidats du radar", "radar-reactif", uid("webhook radar"), (0, 0)),
    {"id": uid("Tendance repérée"), "name": "Tendance repérée", "type": "n8n-nodes-base.formTrigger",
     "typeVersion": 2.2, "position": [0, 220], "webhookId": uid("form tendance"),
     "parameters": {
         "authentication": "basicAuth",
         "formTitle": "Tendance repérée",
         "formDescription": "Une tendance vue sur TikTok, Instagram ou ailleurs. Le radar en prépare un brouillon, "
                            "que vous validerez avant toute publication.",
         "formFields": {"values": [
             {"fieldLabel": "Tendance (ce que vous avez vu)", "fieldType": "textarea", "requiredField": True},
             {"fieldLabel": "Lien (TikTok, Instagram…)", "fieldType": "text"},
             {"fieldLabel": "Pourquoi ça peut marcher ici", "fieldType": "textarea"},
         ]},
         "options": {}}},
    code("Réglages", "reglages.js", (240, 100)),
    code("Alerte santé", "alerte_sante.js", (480, -220), commun=True),
    telegram("Telegram : alerte santé", "={{ $json.text }}", (720, -220)),
    code("Préparer la demande à Claude", "preparer.js", (480, 100)),
    claude("Claude : choisir et rédiger", (720, 100)),
    code("Suivi de Claude", "bilan_claude.js", (960, -60)),
    code("Lire la réponse", "lire_reponse.js", (960, 100)),
    code("Découper", "decouper.js", (1200, 100), commun=True),
    telegram("Telegram : textes", "={{ $json.text }}", (1440, 100)),
    telegram("Telegram : brouillon à valider",
             "={{ $('Lire la réponse').first().json.entete }}\n\nPour décider, ouvrez ce formulaire (valable 48 h) :"
             "\n{{ $execution.resumeFormUrl }}",
             (1680, 100), executeOnce=True),
    {"id": uid("Attendre votre décision"), "name": "Attendre votre décision", "type": "n8n-nodes-base.wait",
     "typeVersion": 1.1, "position": [1920, 100], "webhookId": uid("wait decision"),
     "parameters": {
         "resume": "form",
         "formTitle": "Brouillon du radar",
         "formDescription": "Relisez le brouillon reçu sur Telegram, puis choisissez.",
         "formFields": {"values": [
             {"fieldLabel": "Décision", "fieldType": "dropdown", "requiredField": True,
              "fieldOptions": {"values": [{"option": "Programmer"}, {"option": "Rejeter"}]}},
         ]},
         "limitWaitTime": True, "limitType": "afterTimeInterval", "resumeAmount": 48, "resumeUnit": "hours",
         "options": {}}},
    code("Décision : Blotato", "decision_blotato.js", (2160, 0)),
    {"id": uid("Blotato : programmer"), "name": "Blotato : programmer", "type": "n8n-nodes-base.httpRequest",
     "typeVersion": 4.2, "position": [2400, 0],
     "parameters": {
         "method": "POST", "url": "https://backend.blotato.com/v2/posts",
         "authentication": "genericCredentialType", "genericAuthType": "httpHeaderAuth",
         "sendBody": True, "specifyBody": "json", "jsonBody": "={{ JSON.stringify($json.blotato_request) }}",
         "options": {"timeout": 60000}}},
    telegram("Telegram : programmé",
             "=Programmé sur {{ $('Décision : Blotato').item.json.target_label }} au prochain créneau libre de Blotato."
             "\nSuivi : {{ $json.postSubmissionId }}",
             (2640, 0)),
    code("Décision : vous publiez", "decision_manuel.js", (2160, 220)),
    telegram("Telegram : à publier vous-même", "={{ $json.text }}", (2400, 220)),
    code("Claude en échec", "echec_claude.js", (960, 320)),
    telegram("Telegram : incident", "={{ $json.text }}", (1200, 220)),
], {
    "Candidats du radar": link(["Réglages"]),
    "Tendance repérée": link(["Réglages"]),
    "Réglages": link(["Alerte santé", "Préparer la demande à Claude"]),
    "Alerte santé": link(["Telegram : alerte santé"]),
    "Préparer la demande à Claude": link(["Claude : choisir et rédiger"]),
    "Claude : choisir et rédiger": link(["Suivi de Claude", "Lire la réponse"], ["Claude en échec"]),
    "Suivi de Claude": link(["Telegram : incident"]),
    "Lire la réponse": link(["Découper"]),
    "Découper": link(["Telegram : textes"]),
    "Telegram : textes": link(["Telegram : brouillon à valider"]),
    "Telegram : brouillon à valider": link(["Attendre votre décision"]),
    "Attendre votre décision": link(["Décision : Blotato", "Décision : vous publiez"]),
    "Décision : Blotato": link(["Blotato : programmer"]),
    "Blotato : programmer": link(["Telegram : programmé"]),
    "Décision : vous publiez": link(["Telegram : à publier vous-même"]),
    "Claude en échec": link(["Telegram : incident"]),
})

# ---- Flux 2 : plan de la semaine ----

S = "semaine/"  # espace des identifiants de nœuds de ce flux
SEMAINE = workflow("Radar : plan de la semaine", [
    webhook("Plan du radar", "radar-semaine", "1151736b-1244-51ab-bab0-531808af7247", (0, 0), key=S),
    code("Réglages", "semaine_reglages.js", (240, 0), key=S),
    code("Messages du radar", "semaine_messages.js", (480, -220), commun=True, key=S),
    telegram("Telegram : plan du radar", "={{ $json.text }}", (720, -220), key=S),
    code("Préparer la demande à Claude", "semaine_preparer.js", (480, 0), key=S),
    claude("Claude : rédiger la semaine", (720, 0), key=S),
    code("Lire la réponse", "semaine_lire.js", (960, 0), commun=True, key=S),
    code("Claude en échec", "echec_claude.js", (960, 220), key=S),
    telegram("Telegram : brouillons", "={{ $json.text }}", (1200, 0), key=S),
], {
    "Plan du radar": link(["Réglages"]),
    "Réglages": link(["Messages du radar", "Préparer la demande à Claude"]),
    "Messages du radar": link(["Telegram : plan du radar"]),
    "Préparer la demande à Claude": link(["Claude : rédiger la semaine"]),
    "Claude : rédiger la semaine": link(["Lire la réponse"], ["Claude en échec"]),
    "Lire la réponse": link(["Telegram : brouillons"]),
    "Claude en échec": link(["Telegram : brouillons"]),
})

# ---- Flux 3 : alerte d'erreur (à choisir comme « Error workflow » dans les deux autres) ----

E = "erreur/"
ERREUR = workflow("Radar : alerte d'erreur", [
    {"id": uid(E + "Erreur dans un flux"), "name": "Erreur dans un flux", "type": "n8n-nodes-base.errorTrigger",
     "typeVersion": 1, "position": [0, 0], "parameters": {}},
    code("Réglages", "erreur_reglages.js", (240, 0), key=E),
    code("Composer l'alerte", "alerte_erreur.js", (480, 0), key=E),
    telegram("Telegram : erreur n8n", "={{ $json.text }}", (720, 0), key=E),
], {
    "Erreur dans un flux": link(["Réglages"]),
    "Réglages": link(["Composer l'alerte"]),
    "Composer l'alerte": link(["Telegram : erreur n8n"]),
})

FLUX = {"radar-contenu-reactif.json": REACTIF, "radar-plan-semaine.json": SEMAINE, "radar-alerte-erreur.json": ERREUR}
TRIGGERS = ("n8n-nodes-base.webhook", "n8n-nodes-base.formTrigger", "n8n-nodes-base.errorTrigger")
REFERENCE = re.compile(r"""\$\(\s*['"]([^'"]+)['"]\s*\)""")


def check(wf: dict) -> None:
    nodes = {n["name"]: n for n in wf["nodes"]}
    assert len(nodes) == len(wf["nodes"]), f"{wf['name']} : noms de nœuds en double"
    for src, conn in wf["connections"].items():
        assert src in nodes, f"{wf['name']} : connexion depuis un nœud inconnu : {src}"
        outputs = len(conn["main"])
        assert outputs == (2 if nodes[src].get("onError") == "continueErrorOutput" else 1), \
            f"{wf['name']} : {src} a {outputs} sorties"
        for branch in conn["main"]:
            for c in branch:
                assert c["node"] in nodes, f"{wf['name']} : connexion vers un nœud inconnu : {c['node']}"
    for n in wf["nodes"]:
        for ref in REFERENCE.findall(json.dumps(n["parameters"], ensure_ascii=False)):
            assert ref in nodes, f"{wf['name']} : {n['name']} lit le nœud inconnu « {ref} »"
    targets = {c["node"] for conn in wf["connections"].values() for b in conn["main"] for c in b}
    triggers = {n["name"] for n in wf["nodes"] if n["type"] in TRIGGERS}
    assert set(nodes) - targets == triggers, f"{wf['name']} : nœuds isolés : {set(nodes) - targets - triggers}"


if __name__ == "__main__":
    for file, wf in FLUX.items():
        check(wf)
        (HERE / file).write_text(json.dumps(wf, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        links = sum(len(b) for c in wf["connections"].values() for b in c["main"])
        print(f"{file} : {len(wf['nodes'])} nœuds, {links} liaisons")
