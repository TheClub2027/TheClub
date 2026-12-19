# Community database packs

The editor exports a ZIP containing UTF-8 JSON files at the archive root:

| File | Contents |
| --- | --- |
| manifest.json | Format `the-club-database-archive`, version 1, name, creator and description |
| clubs.json | Club records |
| players.json | Player records |
| staff.json | Staff records with club IDs |
| competitions.json | Competition rules keyed by league ID |

Export a selected club to get a working template. Existing JSON packs remain
supported. The importer validates the archive and previews its contents before
applying changes. Matching records retain career history and finances. The
editor offers undo until the career changes again.

Select Import folder to import the same files from a folder. Clubs, players and
staff may be supplied as CSV instead of JSON. Use record property names as
headings, with JSON values for nested fields such as colors and attributes.
Quote fields containing commas or quotes using standard CSV escaping.

Archives accept data files only. Paths, duplicate entries and archives exceeding
100 MB compressed or expanded are rejected. Image assets are not supported yet.
Share only material you have permission to distribute.
