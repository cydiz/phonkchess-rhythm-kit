FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node package.json LICENSE README.md index.js index.d.ts ./
COPY --chown=node:node bin ./bin
COPY --chown=node:node guides ./guides
COPY --chown=node:node examples ./examples
USER node
ENTRYPOINT ["node", "/app/bin/phonkchess-kit.js"]
CMD ["--help"]
