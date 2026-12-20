FROM node:24-alpine AS build
RUN npm i -g pnpm@12.3.4 --no-audit --no-fund
WORKDIR /w
COPY .npmrc pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY dashboard/package.json dashboard/
COPY app/package.json app/
COPY updates-server/package.json updates-server/
RUN pnpm install --frozen-lockfile --filter dashboard...
COPY dashboard dashboard
RUN cd dashboard && pnpm exec next build

FROM node:24-alpine
WORKDIR /srv
ENV NODE_ENV=production PORT=3200 HOSTNAME=0.0.0.0
COPY --from=build /w/dashboard/.next/standalone ./
COPY --from=build /w/dashboard/.next/static ./dashboard/.next/static
EXPOSE 3200
USER node
CMD ["node", "dashboard/server.js"]
