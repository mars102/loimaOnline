FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/client/package.json ./apps/client/
COPY packages/shared/package.json ./packages/shared/
RUN npm ci --no-audit --no-fund
COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY apps/client ./apps/client
RUN npm run build

FROM nginx:stable-alpine
COPY --from=build /app/apps/client/dist/ /usr/share/nginx/html/
EXPOSE 80
