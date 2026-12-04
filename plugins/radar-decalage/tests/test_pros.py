"""Professionnels : journal des appels et rotation des secteurs proposés (lot B)."""

from datetime import date

from radar import assortiment, pros


def test_contacts_are_logged_and_pause_the_sector_for_eight_weeks(tmp_path):
    path = tmp_path / "pros.csv"
    pros.add_contact("clinique", "une clinique", "plus-tard", path=path, today=date(2026, 12, 1))
    pros.add_contact("riad", path=path, today=date(2026, 9, 1))
    path.write_text(path.read_text(encoding="utf-8") + "pas-une-date,spa,,,\n", encoding="utf-8")
    contacts = pros.load_contacts(path)
    assert [c["secteur"] for c in contacts] == ["clinique", "riad"]
    assert pros.recent_sectors(contacts, date(2026, 12, 7)) == {"clinique"}
    sectors = [{"terme": t, "saisons": ["ramadan"] if t == "clinique" else []} for t in ("clinique", "riad", "spa", "hotel")]
    week = assortiment.pros_of_the_week(sectors, {"ramadan"}, date(2026, 12, 7), recent={"clinique"})
    assert "clinique" not in [p["terme"] for p in week] and len(week) == 3
    everyone = assortiment.pros_of_the_week(sectors, set(), date(2026, 12, 7), recent={"clinique", "riad", "spa", "hotel"})
    assert len(everyone) == 3                                        # tous appelés : on repropose quand même


def test_pros_command_notes_a_call(workspace, capsys):
    from radar.cli import main
    assert main(["pros", "--contacte", "clinique", "--nom", "X", "--reponse", "oui"]) == 0
    assert "ne sera plus proposé pendant 8 semaines" in capsys.readouterr().out
    assert main(["pros", "--contacte", "spa", "--reponse", "peut-etre"]) == 2
    assert main(["pros", "--journal"]) == 0 and "clinique" in capsys.readouterr().out
    assert (workspace / "pros.csv").exists()
