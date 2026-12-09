-- Run inside a read-only transaction on source and restored destination.
-- Save output privately with the encrypted migration manifest; no user identifiers.
BEGIN READ ONLY;
SELECT 'accounts' AS entity,count(*) FROM accounts
UNION ALL SELECT 'characters',count(*) FROM characters
UNION ALL SELECT 'assets',count(*) FROM game_assets
UNION ALL SELECT 'gold_ledger',count(*) FROM gold_ledger
UNION ALL SELECT 'character_items',count(*) FROM character_items
UNION ALL SELECT 'character_bank_items',count(*) FROM character_bank_items;
SELECT chain_state,count(*) AS characters,count(*) FILTER (WHERE economy_lock IS NOT NULL) AS locked
FROM characters GROUP BY chain_state ORDER BY chain_state;
SELECT kind,state,count(*) AS operations,count(*) FILTER (WHERE signature IS NOT NULL) AS with_signature
FROM game_asset_operations GROUP BY kind,state ORDER BY kind,state;
SELECT kind,state,count(*) AS operations,count(*) FILTER (WHERE signature IS NOT NULL) AS with_signature
FROM economy_intents GROUP BY kind,state ORDER BY kind,state;
SELECT state,count(*) AS assets FROM game_assets GROUP BY state ORDER BY state;
COMMIT;
