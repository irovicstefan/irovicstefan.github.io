\set ON_ERROR_STOP on
-- Run only against the development database. IDs are fixed so the script can be rerun.

BEGIN;

INSERT INTO events (id, name, date) VALUES
    ('10000000-0000-4000-8000-000000000001', 'Demo Event A', DATE '2027-06-12'),
    ('10000000-0000-4000-8000-000000000002', 'Demo Event B', DATE '2027-09-05')
ON CONFLICT (id) DO NOTHING;

INSERT INTO venues (id, name, city) VALUES
    ('20000000-0000-4000-8000-000000000001', 'Demo Venue A', 'Beograd'),
    ('20000000-0000-4000-8000-000000000002', 'Demo Venue B', 'Novi Sad')
ON CONFLICT (id) DO NOTHING;

INSERT INTO event_memberships (event_id, user_id, role, is_active)
SELECT item.event_id, u.id, item.role, true
FROM users AS u
CROSS JOIN (VALUES
    ('10000000-0000-4000-8000-000000000001'::uuid, 'Owner'),
    ('10000000-0000-4000-8000-000000000002'::uuid, 'Editor')
) AS item(event_id, role)
WHERE u.id = :'owner_user_id'::uuid AND u.is_active
ON CONFLICT (event_id, user_id) DO NOTHING;

INSERT INTO venue_memberships (venue_organization_id, user_id, role, is_active)
SELECT '20000000-0000-4000-8000-000000000001'::uuid, u.id, 'Coordinator', true
FROM users AS u
WHERE u.id = :'coordinator_user_id'::uuid AND u.is_active
ON CONFLICT (venue_organization_id, user_id) DO NOTHING;

COMMIT;
