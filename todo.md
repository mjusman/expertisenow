# Refactor: Remove OAuth → Self-contained Email/Password Auth + MongoDB

## Phase 1 — MongoDB Foundation (DONE)
- [x] Install deps: mongoose, bcryptjs, jsonwebtoken, agora-access-token, @types/*
- [x] Update `package.json` with new deps
- [x] Update `server/_core/env.ts` (MONGODB_URI, AGORA_*, default cookie secret)
- [x] Create `server/mongodb.ts` (connection helper)
- [x] Create `server/models.ts` (Mongoose models)
- [x] Create `.env.example`
- [x] Wire `connectDatabase()` into `server/_core/index.ts`

## Phase 2 — New Auth Service (self-contained)
- [x] Create `server/_core/auth.ts` (bcrypt + JWT + MongoDB)
- [x] Create `server/_core/authRoutes.ts` (signup/login express routes)
- [x] Update `server/_core/context.ts` to use new auth
- [x] Update `server/_core/index.ts` (remove OAuth routes, register auth routes)
- [x] Remove/neutralize `server/_core/oauth.ts` and `server/_core/sdk.ts`

## Phase 3 — Server Routers
- [x] Update `server/routers.ts` (auth signup/login/me/logout)
- [x] Migrate `server/routers/expertisenow.ts` to Mongoose
- [x] Drop MySQL/drizzle files after migration

## Phase 4 — Client-Side
- [x] Update `client/src/const.ts` (remove OAuth startLogin)
- [x] Update `client/src/_core/hooks/useAuth.ts` (login/signup methods)
- [x] Update `client/src/main.tsx` (remove OAuth redirect logic)
- [x] Create `client/src/pages/Login.tsx` (email/password)
- [x] Update `client/src/App.tsx` routes

## Phase 5 — Verify
- [x] Run `npm run check` (tsc) — passes with no errors
- [ ] Run `npm run dev`, confirm no `[OAuth] ERROR: OAUTH_SERVER_URL`
- [ ] Test signup/login flow
- [ ] Seed demo experts into MongoDB
</content>
