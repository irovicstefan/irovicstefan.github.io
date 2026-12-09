\set ON_ERROR_STOP on
-- Run only against the development database. IDs are fixed so the script can be rerun.

BEGIN;

-- The schema has no column defaults; the API sets every value, so the script does too.
INSERT INTO venues (id, name, city, is_active, created_at_utc) VALUES
    ('20000000-0000-4000-8000-000000000001', 'Demo Venue A', 'Beograd', true, now()),
    ('20000000-0000-4000-8000-000000000002', 'Demo Venue B', 'Novi Sad', true, now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO events (id, name, date, lifecycle, venue_organization_id, created_at_utc) VALUES
    ('10000000-0000-4000-8000-000000000001', 'Demo Event A', DATE '2027-06-12', 'Draft', '20000000-0000-4000-8000-000000000001', now()),
    ('10000000-0000-4000-8000-000000000002', 'Demo Event B', DATE '2027-09-05', 'Draft', '20000000-0000-4000-8000-000000000002', now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO event_memberships (event_id, user_id, role, is_active, created_at_utc)
SELECT item.event_id, u.id, item.role, true, now()
FROM users AS u
CROSS JOIN (VALUES
    ('10000000-0000-4000-8000-000000000001'::uuid, 'Owner'),
    ('10000000-0000-4000-8000-000000000002'::uuid, 'Editor')
) AS item(event_id, role)
WHERE u.id = :'owner_user_id'::uuid AND u.is_active
ON CONFLICT (event_id, user_id) DO NOTHING;

INSERT INTO venue_memberships (venue_organization_id, user_id, role, is_active, created_at_utc)
SELECT '20000000-0000-4000-8000-000000000001'::uuid, u.id, 'Coordinator', true, now()
FROM users AS u
WHERE u.id = :'coordinator_user_id'::uuid AND u.is_active
ON CONFLICT (venue_organization_id, user_id) DO NOTHING;

COMMIT;
