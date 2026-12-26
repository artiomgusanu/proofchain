FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages packages
COPY verifier/package.json verifier/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY client/package.json client/
RUN npm ci --workspace frontend --ignore-scripts
COPY frontend frontend
RUN npm run build --workspace frontend

FROM nginx:1.28-alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
