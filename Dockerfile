# Development image — runs Vite's dev server with HMR.
# NOT intended for production (see Dockerfile.prod for that).
#
# Node version pinned to match .nvmrc (Node 24, current Active LTS) and
# satisfies Vite 8's minimum requirement (Node 20.19+ / 22.12+).
FROM node:24-alpine

WORKDIR /app

# Copy only manifest files first so `npm ci` is cached while source changes
# don't invalidate the dependency layer.
COPY package.json package-lock.json .npmrc ./

RUN npm ci

COPY . .

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
