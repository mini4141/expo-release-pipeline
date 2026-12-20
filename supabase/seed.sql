-- Demo data (local and demo environments only). Coach login: coach@example.test / demo-password-1
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
  email_change, email_change_token_new, email_change_token_current, phone_change, phone_change_token, reauthentication_token)
values ('00000000-0000-0000-0000-000000000000', '22222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated',
  'coach@example.test', crypt('demo-password-1', gen_salt('bf', 10)), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '', '', '', '', '')
on conflict do nothing;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), '22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222',
  '{"sub":"22222222-2222-4222-8222-222222222222","email":"coach@example.test"}', 'email', now(), now(), now())
on conflict do nothing;
insert into public.athletes (id, name, coach_id)
values ('11111111-1111-4111-8111-111111111111', 'Demo Athlete', '22222222-2222-4222-8222-222222222222')
on conflict do nothing;
