FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY packages packages
COPY verifier/package.json verifier/
COPY backend/package.json backend/
COPY frontend/package.json frontend/
COPY client/package.json client/
RUN npm ci --workspace backend
COPY backend backend
RUN npm run db:generate --workspace backend
# Pasta dos ficheiros enviados, partilhada com o worker.
RUN mkdir /data && chown node:node /data
USER node
WORKDIR /app/backend
EXPOSE 3000
CMD ["node", "src/server.js"]
