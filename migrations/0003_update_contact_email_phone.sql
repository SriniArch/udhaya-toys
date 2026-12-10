-- Update store contact email, support phone, and WhatsApp number in existing databases
UPDATE store_settings
SET whatsapp_number = '919994243899',
    contact_email = 'udhayawoodentoys@gmail.com',
    support_phone = '+91 99942 43899',
    updated_at = datetime('now')
WHERE id = 1;
