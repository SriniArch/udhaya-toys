-- Update store contact address in existing databases
UPDATE store_settings
SET store_address = 'Udhaya Toys, No.328.Rajakkamangalam Road, Chettikulam Nagercoil -629002.',
    updated_at = datetime('now')
WHERE id = 1;
