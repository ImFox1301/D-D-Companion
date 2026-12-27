FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN VITE_DISABLE_DEMO=1 npm run build
RUN npm pkg set dependencies.tsx="$(node -p "require('./node_modules/tsx/package.json').version")" \
 && npm pkg delete devDependencies.tsx \
 && npm prune --omit=dev --no-audit --no-fund \
 && node --import tsx -e "console.log('tsx ready')"

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production APP_HOST=0.0.0.0 DISABLE_DEMO=1 SECURE_COOKIE=1
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
COPY server/ ./server/
COPY src/ ./src/
COPY public/bestiary.json ./public/bestiary.json
RUN chmod -R a+rX package.json server src public
USER node
RUN node --import tsx --input-type=module -e "import './server/app.ts'; import { accessSync } from 'node:fs'; accessSync('dist/index.html'); accessSync('dist/sw.js')"
CMD ["node","--import","tsx","server/start.ts","--static"]
