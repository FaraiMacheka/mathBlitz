"""Memorable room codes: `{adjective}{noun}-{nn}` (e.g. dancingfish-74).

Keep both word lists SFW and unambiguous over the phone — these get shared
as URLs. All lowercase, no diacritics. Adjective max 7 chars + noun max 7
chars + "-NN" suffix keeps the full code under 20 chars.
"""

import random

ADJECTIVES = [
    "dancing", "sleepy", "mighty", "sneaky", "brave", "silly", "lucky", "swift",
    "sunny", "jolly", "gentle", "fuzzy", "clever", "witty", "bouncy", "cosmic",
    "dapper", "fancy", "magic", "plucky", "quirky", "snazzy", "zesty", "rainbow",
    "turbo", "mellow", "shiny", "frosty", "spunky", "bold",
]

NOUNS = [
    "fish", "donkey", "falcon", "llama", "panda", "otter", "badger", "tiger",
    "koala", "walrus", "puffin", "beetle", "ferret", "gecko", "hawk", "narwhal",
    "kraken", "sloth", "lemur", "axolotl", "raven", "marlin", "dolphin", "pelican",
    "newt", "bison", "moose", "lynx", "yak", "fox",
]


def random_room_code() -> str:
    """Build one fresh code; the caller decides what to do on collision."""
    adj = random.choice(ADJECTIVES)
    noun = random.choice(NOUNS)
    number = random.randint(10, 99)
    return f"{adj}{noun}-{number}"
