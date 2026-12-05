"""Registre des collecteurs. L'ordre compte : les classements alimentent la liste
de suivi avant la vérification de disponibilité."""

from .apple import AppleCharts, AppleLookup
from .assortiment import AutocompleteAssortiment
from .autocomplete import Autocomplete
from .dataforseo import GoogleTrendsDataForSeo
from .google_play import GooglePlayCharts
from .gtrends import GoogleTrendsDaily
from .instagram import InstagramHashtags
from .jumia import JumiaVentes
from .meta_ads import MetaPublicites
from .pinterest import PinterestTendances
from .produits import AutocompleteProduits
from .rss import RssMedias
from .verrous import VeilleVerrous
from .villes import AutocompleteVilles
from .wikimedia import WikimediaCountry
from .youtube import YoutubeTendances

REGISTRY = [AppleCharts, GooglePlayCharts, AppleLookup, GoogleTrendsDaily, Autocomplete, WikimediaCountry,
            AutocompleteVilles, AutocompleteProduits, AutocompleteAssortiment,
            VeilleVerrous, RssMedias,   # lot F : coupées par défaut (config/sources.toml)
            # API officielles avec clé : coupées par défaut, activées dans <espace>/config/sources.toml
            YoutubeTendances, GoogleTrendsDataForSeo, InstagramHashtags, PinterestTendances, MetaPublicites,
            JumiaVentes]

BY_NAME = {c.name: c for c in REGISTRY}
