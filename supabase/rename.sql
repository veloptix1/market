-- Renommer les textes d'onboarding en MARKET
update onboarding_screens
set title = replace(title, 'Import', 'MARKET'),
    body = replace(body, 'Import', 'MARKET'),
    updated_at = now();
