# One file for both apps. docker-compose.yml chooses the part it needs with "target".

FROM node:26 AS build
WORKDIR /app
# Package files first: dependencies are installed again only when these change.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --ignore-scripts && npm rebuild @prisma/engines
COPY . .
RUN npm run db:generate && npm run build

FROM node:26-slim AS api
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --ignore-scripts --omit=dev --workspace=apps/api
COPY --from=build /app/apps/api/dist apps/api/dist
USER node
WORKDIR /app/apps/api
CMD ["node", "dist/main.js"]

FROM nginx:1-alpine AS web
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
