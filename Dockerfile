FROM mcr.microsoft.com/playwright:v1.58.2-noble AS playwright

FROM node:20-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci
COPY --from=playwright /ms-playwright /ms-playwright
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
RUN npx playwright install-deps chromium

COPY . .

ENV NEXT_DISABLE_ESLINT=1
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
