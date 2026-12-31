# The website outside Vercel. Build from the repository root, with the full git history for the dates of the pages:
#   docker build -f website/Dockerfile .
FROM node:24-bookworm AS build
WORKDIR /repo
RUN corepack enable
COPY . .
# The whole workspace: the site also reads the sources of packages/mcp.
RUN pnpm install --frozen-lockfile --ignore-scripts
ARG PUBLIC_GA_ID
RUN cd website && PUBLIC_GA_ID=$PUBLIC_GA_ID pnpm build
# Only the files the server loads: the whole node_modules is over 1 GB.
RUN cd website && node -e "require('@vercel/nft').nodeFileTrace(['server.mjs'], { base: '..' }).then((r) => console.log([...r.fileList].join('\n')))" > /files \
    && cd .. && mkdir /deploy && tar -cf - -T /files website/dist/client | tar -xf - -C /deploy

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY --from=build /deploy ./
USER node
EXPOSE 8080
CMD ["node", "website/server.mjs"]
